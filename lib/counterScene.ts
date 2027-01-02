/* The little landscape behind a counter: where the path runs, where Berri stands on it, and the next day to celebrate. */
import { dayDiff, nextRounds, roundDay } from "./circle/details";

/** From this many days away on, Berri waits at the start of the path. */
const FAR = 30;
const START = 0.13;
const END = 0.68;

/** How high the path is at `x` (0–1, left to right), as a share of the ground's height. */
export const pathY = (x: number) => 0.42 + 0.16 * Math.sin(x * 5.4 - 0.9);

/** The path as an SVG line in a 100×100 box. */
export const pathLine = (from: number, to: number) =>
  Array.from({ length: 41 }, (_, i) => from + ((to - from) * i) / 40).map((x, i) => `${i ? "L" : "M"}${(x * 100).toFixed(1)} ${(100 - pathY(x) * 100).toFixed(1)}`).join(" ");

/** Where Berri stands: closer to the day with every sleep, next to it on the day itself. */
export function berriSpot(daysAhead: number): number {
  const near = 1 - Math.min(Math.max(daysAhead, 0), FAR) / FAR;
  return START + (END - START) * near;
}

/** The next anniversary or round number of a day gone by: how far it is, and what it will be. */
export function nextRound(date: string, today: string): { left: number; unit: "days" | "years"; n: number } | null {
  const day = nextRounds(date, today, 2).find(x => x > today);
  const r = day ? roundDay(date, day) : null;
  return day && r && r.unit !== "today" ? { left: dayDiff(today, day), unit: r.unit, n: r.n } : null;
}

type Copy = { next: (left: number, unit: "days" | "years", n: number) => string; soon: string; here: string };
export const SCENE_COPY: Record<"hu" | "en", Copy> = {
  hu: { next: (left, unit, n) => `${left} nap múlva ${unit === "years" ? `${n}. évforduló` : `${n}. nap`}`, soon: "Mindjárt itt van!", here: "Eljött a nap!" },
  en: { next: (left, unit, n) => `${unit === "years" ? `Anniversary no. ${n}` : `Day ${n}`} in ${left} ${left === 1 ? "day" : "days"}`, soon: "Almost there!", here: "The day is here!" },
};
