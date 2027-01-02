import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { en } from "@/lib/i18n/dictionaries/en";
import { hu } from "@/lib/i18n/dictionaries/hu";
import { journeyNodes } from "@/lib/content";
import { currentWeek, openWeeks, startMode, TRAIL_HEIGHT, trailPoint } from "@/lib/journey/trail";
import { stripCounters } from "@/lib/device/counterWidget";
import { berriSpot, nextRound } from "@/lib/counterScene";
import { PARENT_TAB, TABS } from "@/lib/menu";
import type { RelationshipState } from "@/lib/relationship/types";
import { dailyState, nameList, PROFILE_COPY, TOGETHER_COPY } from "@/lib/togetherScreen";
import { firstView, SELF_COPY } from "@/lib/selfScreen";

const nav = readFileSync("components/BottomNavigation.tsx", "utf8");
const listed = [...nav.matchAll(/\{ id: "(\w+)", icon: \w+, tone: "\w+"(, desktopOnly: true)? \}/g)].map(m => ({ id: m[1], phone: !m[2] }));

describe("the five-place menu", () => {
  it("shows Ma, Utam, Napló, Önismeret, Együtt on phones", () => {
    expect(listed.filter(i => i.phone).map(i => hu.navigation[i.id as "home"])).toEqual(["Ma", "Utam", "Napló", "Önismeret", "Együtt"]);
  });

  it("keeps every screen reachable: in the menu, under a place, or as the profile circle", () => {
    const phone = new Set(listed.filter(i => i.phone).map(i => i.id));
    for (const tab of TABS) expect(tab === "profile" || phone.has(tab) || phone.has(PARENT_TAB[tab] ?? ""), tab).toBe(true);
  });

  it("names every screen in both languages", () => {
    for (const tab of TABS) { expect(hu.navigation[tab]).toBeTruthy(); expect(en.navigation[tab]).toBeTruthy(); }
    expect(Object.keys(SELF_COPY.en)).toEqual(Object.keys(SELF_COPY.hu));
  });
});

describe("what an Önismeret card opens", () => {
  const empty = { premium: false, snapshotEnabled: true, loveLanguage: null, attachment: null, snapshot: null } as unknown as RelationshipState;
  const some = (x: object) => ({ ...empty, ...x }) as RelationshipState;

  it("opens the test first, and the result once there is one", () => {
    expect(firstView("love", empty)).toBe("loveQuiz");
    expect(firstView("love", some({ loveLanguage: {} }))).toBe("love");
    expect(firstView("attach", empty)).toBe("attachQuiz");
    expect(firstView("attach", some({ attachment: {} }))).toBe("attach");
  });

  it("never opens the snapshot test without Premium or while it is switched off", () => {
    expect(firstView("snap", empty)).toBe("home");
    expect(firstView("snap", some({ premium: true }))).toBe("snapQuiz");
    expect(firstView("snap", some({ premium: true, snapshotEnabled: false }))).toBe("home");
  });

  it("opens the tools, and the module's own first screen without a card", () => {
    expect(firstView("translator", empty)).toBe("translator");
    expect(firstView("trigger", empty)).toBe("trigger");
    expect(firstView(null, empty)).toBe("home");
  });
});

describe("Utam's trail", () => {
  it("draws every stop above the one before, inside the picture", () => {
    for (let i = 0; i < 8; i++) {
      const p = trailPoint(i);
      expect(p.x).toBeGreaterThan(15); expect(p.x).toBeLessThan(85);
      expect(p.y).toBeGreaterThan(0); expect(p.y).toBeLessThan(TRAIL_HEIGHT);
      if (i) expect(p.y).toBeLessThan(trailPoint(i - 1).y);
    }
  });

  it("opens the week of the next stop, and pages only through open chapters", () => {
    expect(currentWeek(journeyNodes, 1)).toBe(1);
    expect(currentWeek(journeyNodes, 8)).toBe(2);
    expect(currentWeek(journeyNodes, undefined)).toBe(9);
    expect(openWeeks(false, 1)).toEqual([1, 2, 3]);
    expect(openWeeks(false, 2)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(openWeeks(true, 3)).toEqual([1, 2, 3]);
  });

  it("opens on the circle's side only when the member has no journey of their own", () => {
    expect([startMode(false, false), startMode(false, true), startMode(true, false), startMode(true, true)]).toEqual(["own", "own", "shared", "own"]);
  });
});

describe("Együtt and Profil", () => {
  it("says where today's shared question stands", () => {
    expect(dailyState("me", [])).toBe("answer");
    expect(dailyState("me", ["you"])).toBe("answer");
    expect(dailyState("me", ["me"])).toBe("wait");
    expect(dailyState("me", ["me", "you"])).toBe("read");
  });

  it("lists names naturally", () => {
    expect(nameList([], "és")).toBe("");
    expect(nameList(["Bence"], "és")).toBe("Bence");
    expect(nameList(["Bence", "Anna", "Kata"], "és")).toBe("Bence, Anna és Kata");
  });

  it("has the same words in both languages", () => {
    expect(Object.keys(TOGETHER_COPY.en)).toEqual(Object.keys(TOGETHER_COPY.hu));
    expect(Object.keys(PROFILE_COPY.en)).toEqual(Object.keys(PROFILE_COPY.hu));
  });

  it("keeps every card of the two screens", () => {
    const profile = readFileSync("components/screens/ProfileScreen.tsx", "utf8");
    for (const card of ["BerriKnows", "LanguageSelector", "SubscriptionCard", "WeeklySummaryCard", "NoteBox", "OwnCountersCard", "LockCard", "IconCard", "XPProgress", "StreakIndicator", "MilestonesSection", "AchievementBadge"]) expect(profile, card).toContain(`<${card}`);
    const circle = readFileSync("components/screens/CircleScreen.tsx", "utf8");
    for (const part of ["<CirclePicker", "<TogetherCard", "<Feed", "onInvite", "onNewCircle", "removeMemberAction(", "renameCircleAction(", "switchCircleAction(", "deleteCircleAction(", "leaveCircleAction(", "principles"]) expect(circle, part).toContain(part);
  });
});

describe("the counters on Ma and Együtt", () => {
  const own = [{ id: "a", title: "Nyaralás", date: "2027-06-01" }, { id: "b", title: "Vizsga", date: "2027-02-01" }];
  it("shows the named ones, the one picked for the widget first", () => {
    expect(stripCounters(null, own).map(x => x.id)).toEqual(["a", "b"]);
    expect(stripCounters(null, own, "b").map(x => x.id)).toEqual(["b", "a"]);
    expect(stripCounters(null, [])).toEqual([]);
  });

  it("brings Berri closer to the day, and never past it", () => {
    expect(berriSpot(200)).toBe(berriSpot(30));
    expect(berriSpot(5)).toBeGreaterThan(berriSpot(20));
    expect(berriSpot(0)).toBeLessThan(0.89);
  });

  it("names the next round day", () => {
    expect(nextRound("2026-12-01", "2026-12-18")).toEqual({ left: 83, unit: "days", n: 100 });
    expect(nextRound("2026-01-10", "2027-01-02")).toEqual({ left: 8, unit: "years", n: 1 });
  });
});
