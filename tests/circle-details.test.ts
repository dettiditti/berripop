import { describe, expect, it } from "vitest";
import { dayDiff, isCounterDay, isPastDay, nextRounds, roundDay, sharedSince } from "../lib/circle/details";
import { claimRounds, roundsToday } from "../lib/circle/roundSeen";
import { counterWidgetState, counterWords, countersOf, readChoice } from "../lib/device/counterWidget";
import { openPlace } from "../lib/device/open";
import { roundAlert } from "../lib/push/partner";
import { hu } from "../lib/i18n/dictionaries/hu";
import { en } from "../lib/i18n/dictionaries/en";
import type { CircleDTO } from "../lib/domain/types";

const c = hu.counters;
const today = "2026-12-23";
type D = { id: string; title: string; date: string };
const circle = (dates: D[] = [], joined = ["2026-09-01T10:00:00Z", "2026-09-10T10:00:00Z"]) =>
  ({ details: { kind: "parent", label: null, dates }, members: joined.map(joinedAt => ({ joinedAt })) }) as unknown as Pick<CircleDTO, "details" | "members">;
const trip = { id: "t", title: "Közös utazás", date: "2027-01-04" };
const moved = { id: "m", title: "Összeköltöztünk", date: "2026-05-23" };
const smoke = { id: "s", title: "Nem dohányzom", date: "2026-09-14" };

describe("days", () => {
  it("counts whole days, back and ahead", () => {
    expect(dayDiff(today, today)).toBe(0);
    expect(dayDiff("2026-03-28", "2026-03-30")).toBe(2); // over the clock change
    expect(dayDiff("2027-01-04", today)).toBe(-12);
  });
  it("accepts only real days; the journal's may not be in the future", () => {
    for (const ok of ["2024-02-29", "2030-01-01"]) expect(isCounterDay(ok), ok).toBe(true);
    for (const bad of ["2026-02-30", "1800-01-01", "2500-01-01", "tegnap", null]) expect(isCounterDay(bad), String(bad)).toBe(false);
    expect(isPastDay("2026-12-24", today)).toBe(false);
    expect(isPastDay(today, today)).toBe(true);
  });
  it("celebrates the day itself, 100, 200, 300, 500, thousands and anniversaries, never a day still ahead", () => {
    const at = (n: number) => new Date(Date.UTC(2026, 0, 1 + n)).toISOString().slice(0, 10);
    expect([100, 200, 300, 500, 1000, 2000].map(n => roundDay("2026-01-01", at(n))?.n)).toEqual([100, 200, 300, 500, 1000, 2000]);
    expect(roundDay("2026-01-01", at(400))).toBeNull();
    expect(roundDay("2026-01-01", "2026-01-01")).toEqual({ unit: "today", n: 0 });
    expect(roundDay("2027-04-02", today)).toBeNull(); // 100 days ahead
    expect(roundDay("2020-05-04", "2026-05-04")).toEqual({ unit: "years", n: 6 });
    expect(roundDay("2024-02-29", "2026-02-28")).toEqual({ unit: "years", n: 2 });
    expect(roundDay("2024-02-29", "2028-02-28")).toBeNull();
  });
  it("lists the coming round days; for a day ahead, from that day", () => {
    expect(nextRounds("2026-01-01", "2026-04-11", 2)).toEqual(["2026-04-11", "2026-07-20"]);
    expect(nextRounds("2027-01-04", today, 2)).toEqual(["2027-01-04", "2027-04-14"]);
  });
  it("a circle is shared from the second member on", () => {
    expect(sharedSince(["2026-09-10"])).toBeNull();
    expect(sharedSince(["2026-09-10", "2026-09-01", "2026-10-01"])).toBe("2026-09-10");
  });
});

describe("what is celebrated today", () => {
  it("the circle's, the member's own (also without a circle), and the circle itself", () => {
    expect(roundsToday(null, [smoke, trip], today)).toEqual([{ id: "s", title: "Nem dohányzom", round: { unit: "days", n: 100 } }]);
    expect(roundsToday(circle([trip]), [], "2027-01-04").map(r => r.round.unit)).toEqual(["today"]);
    expect(roundsToday(circle(), [], "2026-12-19")).toEqual([{ id: "circle", title: null, round: { unit: "days", n: 100 } }]);
    expect(roundsToday(circle(), [], "2026-09-10")).toEqual([]); // the day somebody joined
  });
  it("shows nothing when the device cannot remember it", () => {
    expect(claimRounds(roundsToday(null, [smoke], today), today)).toEqual([]);
  });
  it("the notification never has the counter's name, and fits what it is about", () => {
    expect(roundAlert("hu", { unit: "days", n: 100 }, "own").title).toBe("Ma 100 napja: kerek nap a számlálódon 🎉");
    expect(roundAlert("hu", { unit: "today", n: 0 }, "circle").title).toBe("Eljött a nagy nap 🎉");
    expect(roundAlert("en", { unit: "years", n: 1 }, "shared").title).toContain("1 year of Berripop");
  });
});

describe("counter widget", () => {
  it("has words for before, on and after the day", () => {
    const w = (date: string) => counterWords({ id: "x", title: "x", date }, today, c);
    expect(w("2027-01-04")).toEqual({ n: 12, unit: "nap múlva" });
    expect(w("2026-05-23")).toEqual({ n: 214, unit: "napja" });
    expect(w(today)).toEqual({ n: null, unit: "" });
    expect(counterWords({ id: "x", title: "x", date: "2026-12-24" }, today, en.counters)).toEqual({ n: 1, unit: "day until" });
  });
  it("offers the circle's, the own and the shared counter, and none is made up", () => {
    expect(countersOf(circle([trip]), [smoke]).map(x => x.id)).toEqual(["t", "s", "circle"]);
    expect(countersOf(null, [smoke]).map(x => x.id)).toEqual(["s"]);
    expect(countersOf(circle([], ["2026-09-01T10:00:00Z"]), [])).toEqual([]);
  });
  it("free: the picked one in the free colour; Premium: all, the picked one first", () => {
    const list = countersOf(circle([trip, moved]), []);
    const choice = readChoice(JSON.stringify({ pick: "m", tones: { m: "night", t: "neon" } }));
    expect(counterWidgetState(list, choice, false, today, c).counters.map(x => [x.id, x.tone])).toEqual([["m", "lavender"]]);
    expect(counterWidgetState(list, choice, true, today, c).counters.map(x => [x.id, x.tone])).toEqual([["m", "night"], ["t", "lavender"], ["circle", "lavender"]]);
  });
  it("survives a broken saved choice", () => {
    for (const raw of [null, "", "{", "3", '{"pick":5,"tones":"a"}']) expect(readChoice(raw).pick).toBeUndefined();
  });
  it("a tap opens the counters", () => {
    expect(openPlace({ place: "circle", at: 1000 } as Parameters<typeof openPlace>[0], 2000)).toBe("circle");
  });
  it("has the same words in both languages", () => {
    const keys = (o: object): string[] => Object.entries(o).flatMap(([k, v]) => (Array.isArray(v) ? [`${k}:${v.length}`] : v && typeof v === "object" ? keys(v).map(x => `${k}.${x}`) : [k]));
    for (const ns of ["counters", "together", "offlineJournal"] as const) expect(keys(en[ns])).toEqual(keys(hu[ns]));
  });
});
