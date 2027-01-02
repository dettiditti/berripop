/*
 * Utam: the coloured trail of one week, from the bottom up, and which weeks
 * can be paged through. No UI here, so tests can read it.
 */
import { chapterWeeks } from "../content";
import type { JourneyNode } from "../types";

/** Where each of the seven stops stands across the picture, in percent; the trophy comes after them. */
export const TRAIL_X = [28, 58, 76, 48, 24, 46, 74, 50];
const ROW = 74;
const FOOT = 64;
/** The picture's height: seven stops, the trophy and room above it. */
export const TRAIL_HEIGHT = FOOT + 7 * ROW + 44;

/** A stop's centre: x in percent of the width, y in pixels from the top. */
export const trailPoint = (i: number) => ({ x: TRAIL_X[i], y: TRAIL_HEIGHT - FOOT - i * ROW });

/** The curve between two neighbouring stops (drawn on a 100 wide, TRAIL_HEIGHT high canvas). */
export function trailCurve(i: number): string {
  const a = trailPoint(i), b = trailPoint(i + 1), mid = (a.y + b.y) / 2;
  return `M${a.x} ${a.y} C${a.x} ${mid} ${b.x} ${mid} ${b.x} ${b.y}`;
}

/** The weeks that can be looked at: every chapter up to the open one; a goal journey always has its three. */
export const openWeeks = (goal: boolean, openChapter: number): number[] =>
  goal ? [1, 2, 3] : Array.from({ length: openChapter }, (_, i) => chapterWeeks(i + 1)).flat();

/** The week of the next stop, or the last one once everything is done. */
export const currentWeek = (nodes: JourneyNode[], next: number | undefined): number =>
  (nodes.find(n => n.day === next) ?? nodes[nodes.length - 1]).week;

/** Which side Utam opens on: in a circle without an own goal journey, the one the circle walks. */
export const startMode = (inCircle: boolean, hasGoalJourney: boolean) => (inCircle && !hasGoalJourney ? "shared" : "own") as "own" | "shared";

type Copy = {
  own: string; shared: string; prev: string; next: string; done: (n: number, total: number) => string; today: string; tomorrow: string;
  goals: string; badges: string; badgesSub: string; ownEmpty: string;
};
export const TRAIL_COPY: Record<"hu" | "en", Copy> = {
  hu: {
    own: "Saját", shared: "Közös", prev: "Előző hét", next: "Következő hét", done: (n, t) => `${n} / ${t} nap kész`, today: "Ma", tomorrow: "Holnap",
    goals: "Céljaim", badges: "Jelvények és mérföldkövek", badgesSub: "Mind a Profilodban", ownEmpty: "A közös út mellett lehet egy saját utad is, a céljaidból.",
  },
  en: {
    own: "My own", shared: "Shared", prev: "Previous week", next: "Next week", done: (n, t) => `${n} / ${t} days done`, today: "Today", tomorrow: "Tomorrow",
    goals: "My goals", badges: "Badges and milestones", badgesSub: "All of them in your Profile", ownEmpty: "Besides the shared path you can have one of your own, built from your goals.",
  },
};
