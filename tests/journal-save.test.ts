import { beforeEach, describe, expect, it, vi } from "vitest";
import { journalEntries, journalMoods } from "../lib/db/schema";

/*
 * Server side of saving a journal entry: XP and the "finished" event only for
 * a saved entry, named by the entry so the database grants XP once, and the
 * save-flow events never carry the text. The database is an in-memory stand-in.
 */

type Row = { id: string; userId: string; body: string; status: "draft" | "saved"; entryDate: string; createdAt: Date; updatedAt: Date };
let rows: Row[] = [];
const xp: unknown[][] = [];
const tracked: unknown[][] = [];

vi.mock("server-only", () => ({}));
vi.mock("../lib/db", () => ({
  getDb: () => ({
    select: (fields?: unknown) => ({
      from: (table: unknown) => ({
        where: () => {
          const own = table === journalEntries ? rows : [];
          // select({ id }) is the "any saved entry yet?" check; select() reads the entry itself.
          const hit = fields ? own.filter(r => r.status === "saved") : own;
          const q = { limit: async () => hit.slice(0, 1), orderBy: async () => own };
          // The feeling-sticker read awaits the query itself.
          return table === journalMoods ? Object.assign(Promise.resolve([]), q) : q;
        },
      }),
    }),
    update: () => ({ set: (v: Partial<Row>) => ({ where: async () => void Object.assign(rows[0], v) }) }),
    insert: () => ({
      values: (v: Omit<Row, "id" | "createdAt" | "updatedAt"> & { id?: string }) => {
        const returning = async () => {
          const r = { ...v, id: v.id ?? `entry_${rows.length + 1}`, createdAt: new Date(), updatedAt: new Date() };
          rows.push(r);
          return [{ id: r.id }];
        };
        return { returning, onConflictDoNothing: () => ({ returning }) };
      },
    }),
  }),
}));
vi.mock("../lib/server/progress", () => ({ grantGrowthXp: async (...a: unknown[]) => (xp.push(a), 10) }));
vi.mock("../lib/server/analytics", () => ({ track: async (...a: unknown[]) => void tracked.push(a) }));
vi.mock("../lib/server/entitlements", () => ({
  getAiUsage: async () => ({ used: 0, limit: 3, remaining: 3, reached: false, resets: new Date().toISOString() }),
  getUserEntitlements: async () => ({ limits: { weeklyJournal: false, insightContext: false } }),
  canAccessWeeklyJournal: async () => false,
}));
vi.mock("../lib/server/ai", () => ({ aiConfigured: () => true, runMeteredAi: async () => ({ ok: false, error: "ai_unavailable" }) }));

const { entrySaveEvents, saveEntry, syncPhoneEntry } = await import("../lib/server/journal");
const events = () => tracked.map(t => t[1]);

beforeEach(() => {
  rows = [];
  xp.length = tracked.length = 0;
});

describe("entrySaveEvents", () => {
  it("a new draft starts the flow; an entry is finished once", () => {
    expect(entrySaveEvents(null, "draft")).toEqual(["journal_draft_started"]);
    expect(entrySaveEvents(null, "saved")).toEqual(["journal_final_save_succeeded"]);
    expect(entrySaveEvents("draft", "draft")).toEqual([]);
    expect(entrySaveEvents("draft", "saved")).toEqual(["journal_final_save_succeeded"]);
    expect(entrySaveEvents("saved", "saved")).toEqual([]);
  });
});

describe("saveEntry", () => {
  it("draft, then final save: XP and the finished event only at the final save", async () => {
    const draft = await saveEntry("user_a", { body: "Ma sokat gondolkodtam.", status: "draft" });
    expect(draft.ok).toBe(true);
    expect(xp).toEqual([]);
    expect(events()).toEqual(["journal_draft_started"]);

    const id = draft.ok ? draft.data! : "";
    await saveEntry("user_a", { id, body: "Ma sokat gondolkodtam, és lezártam.", status: "saved" });
    expect(rows).toHaveLength(1);
    expect(rows[0].status).toBe("saved");
    expect(xp).toEqual([["user_a", "journal", id]]);
    expect(events()).toEqual(["journal_draft_started", "first_entry_saved", "journal_final_save_succeeded"]);
  });

  it("saving the same entry again names the same entry for XP (the database grants it once) and is not finished twice", async () => {
    const r = await saveEntry("user_a", { body: "Első mentett bejegyzés", status: "saved" });
    const id = r.ok ? r.data! : "";
    await saveEntry("user_a", { id, body: "Első mentett bejegyzés, javítva", status: "saved" });
    expect(xp).toEqual([["user_a", "journal", id], ["user_a", "journal", id]]);
    expect(events().filter(e => e === "journal_final_save_succeeded")).toHaveLength(1);
    expect(events().filter(e => e === "first_entry_saved")).toHaveLength(1);
  });

  it("autosaving a draft again adds no events and no XP", async () => {
    const r = await saveEntry("user_a", { body: "Piszkozat", status: "draft" });
    await saveEntry("user_a", { id: r.ok ? r.data : null, body: "Piszkozat, hosszabban", status: "draft" });
    expect(events()).toEqual(["journal_draft_started"]);
    expect(xp).toEqual([]);
  });

  it("a final save that is too short is refused: nothing stored, no XP, no event", async () => {
    expect(await saveEntry("user_a", { body: "ok", status: "saved" })).toEqual({ ok: false, error: "invalid" });
    expect(rows).toEqual([]);
    expect(xp).toEqual([]);
    expect(events()).toEqual([]);
  });

  it("events carry the member and the event name only, never the text", async () => {
    const r = await saveEntry("user_a", { body: "Nagyon személyes gondolat", status: "draft" });
    await saveEntry("user_a", { id: r.ok ? r.data : null, body: "Nagyon személyes gondolat, kész", status: "saved" });
    for (const t of tracked) {
      expect(t).toHaveLength(2);
      expect(JSON.stringify(t)).not.toMatch(/személyes/);
    }
  });
});

describe("a text written on the phone without internet", () => {
  const id = "7b0f4b7e-2f0a-4c55-9b57-0d6c1a2b3c4d";
  const phone = { id, text: "A vonaton írtam", date: "2020-05-04", done: true, at: Date.now() };
  it("becomes one entry on the day it was written, however many times it is sent", async () => {
    expect(await syncPhoneEntry("user_a", phone)).toMatchObject({ ok: true, data: id });
    expect(await syncPhoneEntry("user_a", phone)).toMatchObject({ ok: true, data: id });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ id, entryDate: "2020-05-04", status: "saved" });
    expect(events().filter(e => e === "offline_entry_saved")).toHaveLength(1);
    expect(JSON.stringify(tracked)).not.toContain("vonaton");
  });
  it("continues an older draft, and never turns a saved entry back into a draft", async () => {
    rows = [{ id, userId: "user_a", body: "A vonaton", status: "saved", entryDate: "2020-05-04", createdAt: new Date(0), updatedAt: new Date(0) }];
    await syncPhoneEntry("user_a", { ...phone, done: false });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ body: "A vonaton írtam", status: "saved" });
  });
  it("refuses a made-up id, and a future day becomes today", async () => {
    expect(await syncPhoneEntry("user_a", { ...phone, id: "1" })).toEqual({ ok: false, error: "invalid" });
    await syncPhoneEntry("user_a", { ...phone, date: "2999-01-01" });
    expect(rows[0].entryDate < "2999").toBe(true);
  });
});
