/*
 * What a circle is to its members (a couple, a mother and daughter, friends…)
 * and the days Berri counts: from a day that has been ("214 napja") or to one
 * that is coming ("12 nap múlva"). A circle's counters are shared by its
 * members; everyone also has their own, which nobody else sees. The cards, the
 * counter widget and the notifications all use the rules here.
 */

import type { CounterLook } from "./look";

export const CIRCLE_KINDS = ["partner", "parent", "siblings", "friends", "family", "other"] as const;
export type CircleKind = (typeof CIRCLE_KINDS)[number];
export const isCircleKind = (v: unknown): v is CircleKind => CIRCLE_KINDS.includes(v as CircleKind);

const KIND_ICONS: Record<CircleKind, string> = { partner: "💜", parent: "🧡", siblings: "🤝", friends: "🫶", family: "🏡", other: "✨" };
/** The circle's symbol in the picker; a circle without a kind gets the general one. */
export const kindIcon = (kind: CircleKind | null | undefined) => KIND_ICONS[kind ?? "other"];

/** One counter: what it is called and the day it counts from or to. */
export type CounterDate = { id: string; title: string; date: string; look?: CounterLook };
/** `label`: with the kind "other", what they are to each other in their own words. */
export type CircleDetails = { kind: CircleKind | null; label: string | null; dates: CounterDate[] };

/** Free: one counter in the circle and one of their own. Premium: this many in each. */
export const FREE_DATES = 1;
export const MAX_DATES = 5;
/** Premium Plus: no limit for the member; only stops a broken request. */
export const PLUS_DATES = 200;
export const maxDates = (tier: string) => (tier === "premium_plus" ? PLUS_DATES : MAX_DATES);
export const MAX_DATE_TITLE = 40;
export const MAX_KIND_LABEL = 30;
export const EARLIEST_DAY = "1900-01-01";
export const LATEST_DAY = "2099-12-31";

const utc = (key: string) => Date.parse(`${key}T00:00:00Z`);

/** A real calendar day, between 1900 and 2099. */
export function isCounterDay(v: unknown): v is string {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const t = utc(v);
  return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === v && v >= EARLIEST_DAY && v <= LATEST_DAY;
}
/** A real calendar day, not in the future. */
export const isPastDay = (v: unknown, today: string): v is string => isCounterDay(v) && v <= today;

/** Whole days from one day to another: 0 on the day, negative while it is still ahead. */
export const dayDiff = (date: string, today: string) => Math.round((utc(today) - utc(date)) / 86_400_000);

/** "today": the awaited day is here. */
export type RoundDay = { unit: "days" | "years" | "today"; n: number };
const ROUND_DAYS = new Set([100, 200, 300, 500]);

/** Is today a day to celebrate: the day itself, an anniversary, or 100, 200, 300, 500 days and every full thousand. */
export function roundDay(date: string, today: string): RoundDay | null {
  const n = dayDiff(date, today);
  if (n < 0) return null;
  if (n === 0) return { unit: "today", n: 0 };
  const years = Number(today.slice(0, 4)) - Number(date.slice(0, 4));
  const leap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  // Born on 29 February: celebrated on the 28th in a year without one.
  const day = date.slice(5) === "02-29" && !leap(Number(today.slice(0, 4))) ? "02-28" : date.slice(5);
  if (years > 0 && today.slice(5) === day) return { unit: "years", n: years };
  return ROUND_DAYS.has(n) || n % 1000 === 0 ? { unit: "days", n } : null;
}

/** The next few celebrated days, today included, so the widget knows them while the app is closed. */
export function nextRounds(date: string, today: string, count = 4): string[] {
  const out: string[] = [];
  const from = date > today ? date : today;
  for (let i = 0; i <= 400 && out.length < count; i++) {
    const day = new Date(utc(from) + i * 86_400_000).toISOString().slice(0, 10);
    if (roundDay(date, day)) out.push(day);
  }
  return out;
}

/** The day the circle became shared: when the second member joined. Null while it is only one person. `joined`: days, any order. */
export const sharedSince = (joined: readonly string[]): string | null => [...joined].sort()[1] ?? null;
