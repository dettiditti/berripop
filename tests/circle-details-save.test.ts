import { beforeEach, describe, expect, it, vi } from "vitest";

/* What reaches the database when a member says what the circle is. The database is a stand-in. */
let row: Record<string, unknown> | null = null;
const tracked: unknown[][] = [];
vi.mock("server-only", () => ({}));
vi.mock("../lib/db", () => ({
  getDb: () => ({
    select: () => ({ from: () => ({ where: () => ({ limit: async () => (row ? [row] : []) }) }) }),
    insert: () => ({ values: (v: Record<string, unknown>) => ({ onConflictDoUpdate: async ({ set }: { set: object }) => { row = row ? { ...row, ...set } : { kind: null, label: null, dates: [], ...v }; } }) }),
  }),
}));
vi.mock("../lib/server/analytics", () => ({ track: async (...a: unknown[]) => void tracked.push(a) }));
vi.mock("../lib/server/membership", () => ({ roleIn: async (u: string) => (u === "stranger" ? null : "member") }));
vi.mock("../lib/server/entitlements", () => ({ getUserEntitlements: async (u: string) => ({ tier: u === "paid" ? "premium" : "free" }) }));
const { loadCircleDetails, loadOwnCounters, saveCircleDetails, saveOwnCounter } = await import("../lib/server/circleDetails");

beforeEach(() => { row = null; tracked.length = 0; });

describe("saving what a circle is", () => {
  it("keeps their own words with 'other', tidied and never tracked", async () => {
    expect(await saveCircleDetails("u", "c", { kind: "other", label: "  Nagymama   és unoka " })).toBeNull();
    expect(await loadCircleDetails("c")).toMatchObject({ kind: "other", label: "Nagymama és unoka" });
    expect(JSON.stringify(tracked)).not.toContain("Nagymama");
    await saveCircleDetails("u", "c", { kind: "other", label: "x".repeat(99) });
    expect((await loadCircleDetails("c"))?.label).toHaveLength(30);
  });
  it("drops the words when another kind is picked, and keeps them when a counter is added", async () => {
    await saveCircleDetails("u", "c", { kind: "other", label: "Szomszédok" });
    await saveCircleDetails("u", "c", { addDate: { title: "Grillezés", date: "2030-06-01" } });
    expect(await loadCircleDetails("c")).toMatchObject({ label: "Szomszédok", dates: [{ title: "Grillezés", date: "2030-06-01" }] });
    await saveCircleDetails("u", "c", { kind: "friends", label: "Szomszédok" });
    expect(await loadCircleDetails("c")).toMatchObject({ kind: "friends", label: null });
  });
  it("only members may change it; the first counter is free, more are Premium, up to five", async () => {
    expect(await saveCircleDetails("stranger", "c", { kind: "friends" })).toBe("not_member");
    expect(await saveCircleDetails("u", "c", { kind: "boss" })).toBe("invalid");
    const addDate = { title: "Első utazás", date: "2025-06-14" };
    expect(await saveCircleDetails("u", "c", { addDate })).toBeNull();
    expect(await saveCircleDetails("u", "c", { addDate })).toBe("premium");
    for (let i = 0; i < 4; i++) expect(await saveCircleDetails("paid", "c", { addDate })).toBeNull();
    expect(await saveCircleDetails("paid", "c", { addDate })).toBe("invalid");
    expect(tracked.filter(x => x[1] === "counter_added")).toHaveLength(5);
    expect(JSON.stringify(tracked)).not.toContain("utazás");
  });
  it("a member without a circle has their own, by the same rules", async () => {
    expect(await saveOwnCounter("u", { addDate: { title: "Vizsga", date: "2027-01-20" } })).toBeNull();
    expect(await saveOwnCounter("u", { addDate: { title: " ", date: "2027-01-20" } })).toBe("invalid");
    expect(await saveOwnCounter("u", { addDate: { title: "Nyaralás", date: "2027-07-01" } })).toBe("premium");
    const [mine] = (await loadOwnCounters("u"))!;
    expect(mine).toMatchObject({ title: "Vizsga", date: "2027-01-20" });
    expect(await saveOwnCounter("u", { removeDate: mine.id })).toBeNull();
    expect(await loadOwnCounters("u")).toEqual([]);
    expect(await saveOwnCounter("u", {})).toBe("invalid");
  });
  it("a counter's look is Premium, only known ones, and stays with the counter", async () => {
    await saveCircleDetails("u", "c", { addDate: { title: "Találkozás", date: "2027-01-20" } });
    const { id } = (await loadCircleDetails("c"))!.dates[0];
    expect(await saveCircleDetails("u", "c", { look: { id, bg: "night", berri: "pair" } })).toBe("premium");
    expect(await saveCircleDetails("paid", "c", { look: { id, bg: "url(x)", berri: "pair" } })).toBe("invalid");
    expect(await saveCircleDetails("paid", "c", { look: { id: "other", bg: "night", berri: "pair" } })).toBe("invalid");
    expect(await saveCircleDetails("stranger", "c", { look: { id, bg: "night", berri: "pair" } })).toBe("not_member");
    expect(await saveCircleDetails("paid", "c", { look: { id, bg: "night", berri: "pair" } })).toBeNull();
    expect((await loadCircleDetails("c"))!.dates).toEqual([{ id, title: "Találkozás", date: "2027-01-20", look: { bg: "night", berri: "pair" } }]);
  });
});
