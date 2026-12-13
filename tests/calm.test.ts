import { describe, expect, it } from "vitest";
import { BREATH_PATTERNS, breathAt, CALM_COPY, cycleSeconds, FREE_PATTERN, FREE_SOUND, patternById, patternOpen, sessionCycles, soundOpen, SOUNDS } from "../lib/calm";

describe("Nyugodj meg Berrivel", () => {
  it("runs whole breaths for about the chosen length; the quick one is always a minute", () => {
    const calm = patternById("calm");
    expect(cycleSeconds(calm)).toBe(10);
    expect(sessionCycles(calm, 2)).toBe(12);
    expect(sessionCycles(patternById("sleep"), 1)).toBe(3);
    expect(sessionCycles(patternById("quick"), 5) * cycleSeconds(patternById("quick"))).toBeLessThanOrEqual(64);
  });

  it("walks through the steps and ends after the last breath", () => {
    const box = patternById("box");
    expect(breathAt(box, 2, 0)).toMatchObject({ done: false, phase: "in", left: 4, cycle: 0 });
    expect(breathAt(box, 2, 5)).toMatchObject({ phase: "hold", left: 3 });
    expect(breathAt(box, 2, 9)).toMatchObject({ phase: "out" });
    expect(breathAt(box, 2, 13)).toMatchObject({ phase: "rest" });
    expect(breathAt(box, 2, 16)).toMatchObject({ phase: "in", cycle: 1 });
    expect(breathAt(box, 2, 32)).toEqual({ done: true });
  });

  it("opens one pattern and one sound on Free, everything on Premium", () => {
    for (const p of BREATH_PATTERNS) expect(patternOpen(p.id, false)).toBe(p.id === FREE_PATTERN);
    for (const s of SOUNDS) expect(soundOpen(s, false)).toBe(s === FREE_SOUND);
    expect(BREATH_PATTERNS.every(p => patternOpen(p.id, true)) && SOUNDS.every(s => soundOpen(s, true))).toBe(true);
  });

  it("has every text in both languages", () => {
    for (const c of Object.values(CALM_COPY)) {
      for (const p of BREATH_PATTERNS) expect(c.patterns[p.id].name).toBeTruthy();
      for (const s of SOUNDS) expect(c.sounds[s]).toBeTruthy();
    }
  });
});
