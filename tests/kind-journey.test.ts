import { describe, expect, it } from "vitest";
import { isKindQuestion, journeyNodes, kindLevels } from "@/lib/content";
import { resolveQuestion } from "@/lib/domain/rules";
import type { CircleDTO, ProgressDTO } from "@/lib/domain/types";
import { en } from "@/lib/i18n/dictionaries/en";
import { hu } from "@/lib/i18n/dictionaries/hu";
import { KIND_JOURNEY_DAYS, circleJourneyRef, dailyKindLevels, kindJourney } from "@/lib/questions/kindJourney";

const kinds = ["partner", "parent", "siblings", "friends", "family"] as const;
const circle = (kind: string | null, journeyRefs: Record<number, string> = {}, mine: Record<number, string> = {}) =>
  ({ details: { kind }, participation: { journey: { a: mine }, journeyRefs, daily: {} } }) as unknown as CircleDTO;
const progress = (refs: Record<number, string> = {}) =>
  ({ journey: Object.fromEntries(Object.keys(refs).map(d => [d, "2027-01-01"])), journeyRefs: refs }) as unknown as ProgressDTO;
const ref = (day: number, c: CircleDTO, p = progress()) => circleJourneyRef(day, c, "a", p, []);

describe("a circle's journey by what the members are to each other", () => {
  it("has 21 different stops per kind, seven a chapter, never a challenge, with a name in both languages", () => {
    expect(KIND_JOURNEY_DAYS).toHaveLength(21);
    for (const day of KIND_JOURNEY_DAYS) expect(journeyNodes[day - 1].kind).toBe("quest");
    for (const chapter of [1, 2, 3]) expect(KIND_JOURNEY_DAYS.filter(d => journeyNodes[d - 1].chapter === chapter)).toHaveLength(7);
    for (const kind of kinds) {
      const own = new Set(kindLevels[kind]!.flat().map(q => q.id));
      expect(new Set(kindJourney[kind]).size, kind).toBe(21);
      for (const id of kindJourney[kind]!) {
        expect(own.has(id) && !!resolveQuestion(id, null), id).toBe(true);
        for (const d of [hu, en]) expect((d.journey.kindTitles as Record<string, string>)[id], id).toBeTruthy();
      }
    }
  });
  it("differs from kind to kind on those days only", () => {
    expect(new Set(kinds.map(k => ref(3, circle(k)))).size).toBe(5);
    expect(new Set([...kinds, "other", null].map(k => ref(1, circle(k)))).size).toBe(1);
    for (const k of ["other", null]) expect(isKindQuestion(ref(3, circle(k)))).toBe(false);
  });
  it("keeps the question the day was first done with in the circle", () => {
    expect(ref(3, circle("partner", { 3: "B1.1" }))).toBe("B1.1");
    expect(ref(3, circle("family", { 3: "p17" }))).toBe("p17");
  });
  it("never brings another circle's question along", () => {
    expect(ref(3, circle("family"), progress({ 3: "p17" }))).toBe(kindJourney.family![0]);
    expect(isKindQuestion(ref(3, circle(null), progress({ 3: "p17" })))).toBe(false);
  });
  it("keeps the earlier answer of a day that counts as done without a row", () => {
    expect(ref(3, circle("partner", {}, { 9: "2027-01-02" }), progress({ 3: "B1.1" }))).toBe("B1.1");
  });
  it("leaves the waiting stops out of the daily question once the circle walks", () => {
    for (const kind of kinds) {
      const all = kindLevels[kind]!.flat().length;
      expect(dailyKindLevels(kind, false, [])!.flat()).toHaveLength(all);
      expect(dailyKindLevels(kind, true, [])!.flat()).toHaveLength(all - 21);
      expect(dailyKindLevels(kind, true, [kindJourney[kind]![0]])!.flat()).toHaveLength(all - 20);
    }
    expect(dailyKindLevels(null, true, [])).toBeUndefined();
  });
});
