import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { en } from "@/lib/i18n/dictionaries/en";
import { hu } from "@/lib/i18n/dictionaries/hu";
import { PARENT_TAB, TABS } from "@/lib/menu";
import type { RelationshipState } from "@/lib/relationship/types";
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
