import { describe, expect, it } from "vitest";
import { MESSAGE_COUNT, SHOWER_EVERY, SHOWER_STARS, surpriseActive, surpriseOf, surpriseStars, todaySurprise } from "../lib/surprise";
import { dictionaries } from "../lib/i18n/dictionaries";
import { PRICES, STARTER_STARS, starterStars, wardrobeOf } from "../lib/wardrobe";

const days = (n: number, from = 1) => Array.from({ length: n }, (_, i) => `2027-01-${String(from + i).padStart(2, "0")}`);

describe("Berri's daily surprise", () => {
  it("runs from 2027 outside December (the advent calendar is December's surprise)", () => {
    expect(surpriseActive("2026-12-06")).toBe(false);
    expect(surpriseActive("2027-01-01")).toBe(true);
    expect(surpriseActive("2027-12-05")).toBe(false);
    expect(todaySurprise(["2026-12-06"], "2026-12-06")).toBeNull();
  });

  it("stays locked until Berri has eaten today, then gives today's surprise", () => {
    expect(todaySurprise(["2027-01-01"], "2027-01-02")).toEqual({ fed: false, n: 2, kind: "star", stars: 1, message: null });
    expect(todaySurprise(["2027-01-01", "2027-01-02"], "2027-01-02")).toMatchObject({ fed: true, n: 2 });
  });

  it("counts one surprise per fed day, with a star shower every seventh", () => {
    expect(surpriseOf(SHOWER_EVERY)).toEqual({ kind: "shower", stars: SHOWER_STARS, message: null });
    // A day fed twice (a question and a check-in) is still one surprise.
    expect(surpriseStars([...days(6), "2027-01-06"], "2027-01-31")).toBe(6);
    expect(surpriseStars(days(7), "2027-01-31")).toBe(6 + SHOWER_STARS);
    // Missed days take nothing away; December days never count; future dates are ignored.
    expect(surpriseStars(["2027-01-01", "2027-01-09", "2026-12-24"], "2027-01-31")).toBe(2);
    expect(surpriseStars(["2027-01-01", "2027-01-09"], "2027-01-05")).toBe(1);
  });

  it("sometimes carries a message Berri has in every language", () => {
    const withMessage = Array.from({ length: 60 }, (_, i) => surpriseOf(i + 1).message).filter(m => m !== null);
    expect(withMessage.length).toBeGreaterThan(10);
    for (const m of withMessage) expect(m).toBeLessThan(MESSAGE_COUNT);
    for (const d of Object.values(dictionaries)) expect(d.berriHome.surprise.messages).toHaveLength(MESSAGE_COUNT);
  });
});

describe("Berri's starter gift", () => {
  it("is given once, at the first feeding, and is enough for the first thing", () => {
    expect(starterStars(false)).toBe(0);
    expect(starterStars(true)).toBe(STARTER_STARS);
    expect(Math.min(...Object.values(PRICES))).toBeLessThanOrEqual(STARTER_STARS);
    expect(wardrobeOf(STARTER_STARS + 1, [], [], { starter: true }).starter).toBe(true);
  });
});
