import { describe, expect, it, vi } from "vitest";
import { dayOneProgress, doneToday, FIRST_DAYS, inFirstDays, isFirstDay } from "../lib/domain/dayOne";

/*
 * Day-1 hook: once a new member has done something, the reminder is offered and
 * Today teases tomorrow's question, which is reserved now so it is the same tomorrow.
 */

const v = (dates: string[], extra: Partial<{ daily: boolean; journey: boolean; goal: boolean }> = {}) => ({
  today: "2026-12-08",
  dailyDoneByMe: !!extra.daily,
  facts: { myActiveDates: new Set(dates) },
  journey: { doneToday: !!extra.journey },
  goalState: extra.goal === undefined ? null : { doneToday: extra.goal },
});

describe("day one", () => {
  it("counts any activity today: an XP day, the daily, a journey or goal step", () => {
    expect(doneToday(v([]))).toBe(false);
    expect(doneToday(v(["2026-12-07"]))).toBe(false);
    expect(doneToday(v(["2026-12-08"]))).toBe(true);
    expect(doneToday(v([], { daily: true }))).toBe(true);
    expect(doneToday(v([], { journey: true }))).toBe(true);
    expect(doneToday(v([], { goal: true }))).toBe(true);
  });

  it(`teases tomorrow only in the first ${FIRST_DAYS} days`, () => {
    expect(inFirstDays(v(["2026-12-08"]))).toBe(true);
    expect(inFirstDays(v(["2026-12-06", "2026-12-08"]))).toBe(true);
    expect(inFirstDays(v(["2026-12-05", "2026-12-08"]))).toBe(false);
  });
});

/* ---------- Tomorrow's question is reserved for tomorrow's date ---------- */

const inserted: { date: string; questionRef: string }[] = [];
vi.mock("server-only", () => ({}));
vi.mock("../lib/questions/pickNext", () => ({ pickPersonalQuestion: () => "q:tomorrow", pickCircleQuestion: () => "q:circle" }));
vi.mock("../lib/db", () => ({
  getDb: () => {
    const chain = (rows: () => unknown[]) => {
      const c: Record<string, unknown> = {};
      c.where = () => c;
      c.limit = async () => rows();
      c.then = (res: (x: unknown) => unknown) => Promise.resolve(rows()).then(res);
      return c;
    };
    return {
      select: () => ({ from: () => chain(() => inserted.map(r => ({ ...r, questionRef: r.questionRef })).slice(-1)) }),
      insert: () => ({ values: (row: { date: string; questionRef: string }) => ({ onConflictDoNothing: async () => { inserted.push(row); } }) }),
    };
  },
}));

describe("tomorrow's question", () => {
  it("is picked for the next local day and then kept", async () => {
    const { tomorrowPersonalDaily } = await import("../lib/server/dailyQuestion");
    const ref = await tomorrowPersonalDaily("u", "2026-12-31");
    expect(ref).toBe("q:tomorrow");
    expect(inserted.at(-1)?.date).toBe("2027-01-01");
  });
});

describe("first-day list", () => {
  it("shows only on the member's first active day", () => {
    const at = (...days: string[]) => ({ today: "2026-12-17", facts: { myActiveDates: new Set(days) } });
    expect(isFirstDay(at())).toBe(true);
    expect(isFirstDay(at("2026-12-17"))).toBe(true);
    expect(isFirstDay(at("2026-12-16", "2026-12-17"))).toBe(false);
  });

  it("counts the reminder step only where it can be offered", () => {
    expect(dayOneProgress({ path: true, journal: false, reminder: "ask" })).toEqual({ done: 1, total: 3 });
    expect(dayOneProgress({ path: true, journal: true, reminder: "done" })).toEqual({ done: 3, total: 3 });
    expect(dayOneProgress({ path: true, journal: true, reminder: "na" })).toEqual({ done: 2, total: 2 });
    expect(dayOneProgress({ path: false, journal: false, reminder: "unknown" })).toEqual({ done: 0, total: 3 });
  });
});
