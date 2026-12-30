import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { captureSource, clearSource, readSource, sourceFromParam } from "../lib/attribution";
import { allAnswered, clearMini, firstOpen, prefillFromMini, readMini, saveMini } from "../lib/relationship/miniTest";
import { isIphone, isNativeApp } from "../lib/native";
import { ATTACHMENT_ITEMS, MINI_ATTACHMENT_ITEMS, scoreAttachment, scoreMiniAttachment } from "../lib/relationship/scoring";
import type { Likert } from "../lib/relationship/types";

/*
 * TikTok → app: the website mini test (/teszt), carrying its answers into the
 * full test, and where members come from (link tag and "Honnan hallottál rólunk?").
 */

function fakeStorage() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
}
beforeEach(() => { (globalThis as unknown as { window: unknown }).window = { localStorage: fakeStorage() }; });
afterEach(() => { delete (globalThis as unknown as { window?: unknown }).window; });

describe("mini attachment test", () => {
  it("asks one statement per area, three per axis, one reversed on each axis", () => {
    const items = MINI_ATTACHMENT_ITEMS.map(i => ATTACHMENT_ITEMS[i]);
    expect(new Set(items.map(i => i.area)).size).toBe(6);
    expect(items.filter(i => i.axis === "anxiety")).toHaveLength(3);
    expect(items.filter(i => i.axis === "avoidance")).toHaveLength(3);
    expect(items.filter(i => i.reverse).map(i => i.axis).sort()).toEqual(["anxiety", "avoidance"]);
  });

  it("points the same way as the full test for clear answers", () => {
    // Worried about the relationship, not distancing: anxious.
    const full: Likert[] = ATTACHMENT_ITEMS.map(it => ((it.axis === "anxiety") !== !!it.reverse ? 5 : 1));
    const mini = MINI_ATTACHMENT_ITEMS.map(i => full[i]);
    expect(scoreAttachment(full).main).toBe("anxious");
    expect(scoreMiniAttachment(mini).main).toBe("anxious");
  });

  it("keeps the six answers for a week and prefills them in their places", () => {
    const mini: Likert[] = [5, 4, 3, 2, 1, 5];
    saveMini(mini, 1000);
    expect(readMini(1000 + 6 * 86_400_000)).toEqual(mini);
    const full = prefillFromMini(mini, ATTACHMENT_ITEMS.length);
    expect(MINI_ATTACHMENT_ITEMS.map(i => full[i])).toEqual(mini);
    expect(allAnswered(full, ATTACHMENT_ITEMS.length)).toBe(false);
    expect(firstOpen(full, ATTACHMENT_ITEMS.length)).toBe(4);
    expect(readMini(1000 + 8 * 86_400_000)).toBeNull();
  });

  it("is complete only when every one of the 18 is answered", () => {
    const answers = prefillFromMini([3, 3, 3, 3, 3, 3], 18);
    for (let i = 0; i < 18; i++) if (!answers[i]) answers[i] = 2;
    expect(allAnswered(answers, 18)).toBe(true);
    clearMini();
    expect(readMini()).toBeNull();
  });

  it("ignores broken stored answers", () => {
    window.localStorage.setItem("berripop.miniAttach.v1", JSON.stringify({ answers: [1, 2, 9], at: Date.now() }));
    expect(readMini()).toBeNull();
  });
});

describe("who is offered the iPhone app first", () => {
  const safari = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1";
  it("knows an iPhone in Safari and inside TikTok, and nothing else", () => {
    expect(isIphone(safari)).toBe(true);
    expect(isIphone("Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 musical_ly_40.1.0 BytedanceWebview/d8a21c6")).toBe(true);
    expect(isIphone("Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36")).toBe(false);
    expect(isIphone("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15")).toBe(false);
    expect(isIphone(null)).toBe(false);
    expect(isNativeApp(`${safari} BerripopApp/1.4`)).toBe(true);
  });
});

describe("link tag", () => {
  it("accepts known sources and short aliases only", () => {
    expect(sourceFromParam("TikTok")).toBe("tiktok");
    expect(sourceFromParam("tt")).toBe("tiktok");
    expect(sourceFromParam("ig")).toBe("instagram");
    expect(sourceFromParam("someone@example.com")).toBeNull();
    expect(sourceFromParam("")).toBeNull();
  });

  it("keeps the first tag (first touch wins), reads utm_source too, and expires after 30 days", () => {
    captureSource("?utm_source=instagram", 0);
    captureSource("?src=tiktok", 10);
    expect(readSource(20)).toBe("instagram");
    expect(readSource(31 * 86_400_000)).toBeNull();
    captureSource("?src=tiktok", 0);
    expect(readSource(5)).toBe("tiktok");
    clearSource();
    expect(readSource()).toBeNull();
  });
});

/* ---------- Server: once per member, only in the first days ---------- */

const events: { userId: string; event: string; context?: string }[] = [];
let createdAt = new Date();
vi.mock("server-only", () => ({}));
vi.mock("../lib/server/analytics", () => ({ track: vi.fn(async (userId: string, event: string, p: { context?: string }) => { events.push({ userId, event, context: p.context }); }) }));
// Conditions become plain values, so the stand-in can tell which event is asked for.
vi.mock("drizzle-orm", async orig => ({
  ...(await orig<typeof import("drizzle-orm")>()),
  eq: (_col: unknown, v: unknown) => v,
  and: (...xs: unknown[]) => xs,
}));
vi.mock("../lib/db", () => ({
  getDb: () => ({
    select: () => ({
      from: (t: unknown) => {
        let asked: unknown[] = [];
        const c: Record<string, unknown> = {
          where: (cond: unknown) => { asked = Array.isArray(cond) ? cond : [cond]; return c; },
          limit: async () => (t === users ? [{ createdAt }] : events.filter(e => asked.includes(e.event)).map(() => ({ id: "x" }))),
        };
        return c;
      },
    }),
  }),
}));
const { users } = await import("../lib/db/schema");
const attribution = await import("../lib/server/attribution");

describe("attribution on the server", () => {
  beforeEach(() => { events.length = 0; createdAt = new Date(); });

  it("credits the link tag once and ignores unknown values", async () => {
    await attribution.recordSignupRef("u", "not-a-source");
    expect(events).toHaveLength(0);
    await attribution.recordSignupRef("u", "tiktok");
    expect(events).toEqual([{ userId: "u", event: "signup_ref", context: "tiktok" }]);
  });

  it("asks 'Honnan hallottál rólunk?' in the first 14 days only, until answered", async () => {
    expect(await attribution.shouldAskHeardFrom("u")).toBe(true);
    createdAt = new Date(Date.now() - 15 * 86_400_000);
    expect(await attribution.shouldAskHeardFrom("u")).toBe(false);
    createdAt = new Date();
    expect(await attribution.recordHeardFrom("u", "friend")).toBe(true);
    expect(events.at(-1)).toMatchObject({ event: "heard_from", context: "friend" });
  });

  it("refuses an answer that is not on the list", async () => {
    expect(await attribution.recordHeardFrom("u", "spam" as never)).toBe(false);
    expect(events).toHaveLength(0);
  });
});
