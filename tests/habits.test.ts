import { describe, expect, it } from "vitest";
import { cleanHabitPicks, cleanHabitTitle, FREE_HABITS, HABIT_ICONS, HABIT_KEYS, HABITS_COPY, habitLimit, MAX_HABITS, popupDue } from "../lib/habits";
import { todayCount } from "../lib/homeLayout";

describe("daily habits", () => {
  it("Free keeps three, Premium more", () => {
    expect(habitLimit(false)).toBe(FREE_HABITS);
    expect(habitLimit(true)).toBe(MAX_HABITS);
    const many = Array.from({ length: 30 }, (_, i) => ({ title: `Szokás ${i}` }));
    expect(cleanHabitPicks(many, true)).toHaveLength(MAX_HABITS);
    expect(cleanHabitPicks(many, true, true)).toHaveLength(30);
    const all = HABIT_KEYS.map(key => ({ key }));
    expect(cleanHabitPicks(all, false)).toHaveLength(3);
    expect(cleanHabitPicks(all, true)).toHaveLength(MAX_HABITS);
  });

  it("own words only with Premium, cleaned and without repeats", () => {
    const input = [{ title: "  Felhívom\n anyát  " }, { title: "felhívom anyát" }, { key: "water" }, { key: "water" }, { key: "nope" }, { title: "" }];
    expect(cleanHabitPicks(input, false)).toEqual([{ key: "water" }]);
    expect(cleanHabitPicks(input, true)).toEqual([{ title: "Felhívom anyát" }, { key: "water" }]);
    expect(cleanHabitTitle("x".repeat(200))).toHaveLength(60);
    expect(cleanHabitPicks("water", true)).toEqual([]);
  });

  it("the popup comes once a day, only with something left to tick", () => {
    const open = [{ doneToday: false }, { doneToday: true }];
    expect(popupDue(open, null, "2026-12-13")).toBe(true);
    expect(popupDue(open, "2026-12-12", "2026-12-13")).toBe(true);
    expect(popupDue(open, "2026-12-13", "2026-12-13")).toBe(false);
    expect(popupDue([{ doneToday: true }], null, "2026-12-13")).toBe(false);
    expect(popupDue([], null, "2026-12-13")).toBe(false);
  });

  it("counts today's to-dos: the main step, the check-in and every habit", () => {
    expect(todayCount(true, false, [{ doneToday: true }, { doneToday: false }])).toEqual({ done: 2, total: 4 });
    expect(todayCount(false, false, [])).toEqual({ done: 0, total: 2 });
  });

  it("has an icon and both languages for every ready habit", () => {
    for (const k of HABIT_KEYS) {
      expect(HABIT_ICONS[k]).toBeTruthy();
      expect(HABITS_COPY.hu.habits[k]).toBeTruthy();
      expect(HABITS_COPY.en.habits[k]).toBeTruthy();
    }
  });
});

describe("what's new popup", () => {
  it("only for members active before today, once", async () => {
    const { whatsNewDue } = await import("../lib/whatsNew");
    expect(whatsNewDue(new Set(["2026-12-10", "2026-12-13"]), "2026-12-13", null)).toBe(true);
    expect(whatsNewDue(new Set(["2026-12-13"]), "2026-12-13", null)).toBe(false);
    expect(whatsNewDue([], "2026-12-13", null)).toBe(false);
    expect(whatsNewDue(["2026-12-01"], "2026-12-13", "2026-12-12")).toBe(false);
  });
});
