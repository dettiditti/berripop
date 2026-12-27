import { adventActive } from "./advent";

/*
 * Berri's daily surprise: a little box on Today that opens after the day's
 * first feeding (any food: a question, a check-in or a moment). It runs every
 * day from SURPRISE_FROM, except on 1–25 December, when the advent calendar is the
 * daily surprise. Nothing is stored: a day's surprise is earned by having fed
 * Berri that day, so it is counted from the same dates as the stars, and a
 * missed day is simply a day without one (nothing is taken away).
 *
 * Usually 1 star; every SHOWER_EVERY-th surprise is a star shower; on some
 * ordinary days Berri adds a short message. Shared by the server (which counts
 * the stars) and the app (which shows the box).
 */

export const SURPRISE_FROM = "2027-01-01";
export const SURPRISE_STARS = 1;
export const SHOWER_EVERY = 7;
export const SHOWER_STARS = 5;
/** Berri's messages (lib/i18n: surprise.messages): one on every MESSAGE_EVERY-th ordinary surprise. */
export const MESSAGE_COUNT = 12;
export const MESSAGE_EVERY = 3;

export type SurpriseKind = "star" | "shower";
export type TodaySurprise = {
  /** Fed today, so the box is open (the app shows the opening once per phone). */
  fed: boolean;
  /** 1-based count of this surprise among all surprises (today's if fed, else the next one). */
  n: number;
  kind: SurpriseKind;
  stars: number;
  /** Index into surprise.messages, or null on days without a message. */
  message: number | null;
};

/** `from` lets tests and a local preview move the start; the app always uses SURPRISE_FROM. */
export const surpriseActive = (date: string, from = SURPRISE_FROM) => date >= from && !adventActive(date);

/** What the n-th surprise (1-based) holds. */
export function surpriseOf(n: number): Pick<TodaySurprise, "kind" | "stars" | "message"> {
  if (n % SHOWER_EVERY === 0) return { kind: "shower", stars: SHOWER_STARS, message: null };
  return { kind: "star", stars: SURPRISE_STARS, message: n % MESSAGE_EVERY === 0 ? Math.floor(n / MESSAGE_EVERY) % MESSAGE_COUNT : null };
}

/** The days that brought a surprise: distinct fed dates on which it ran, oldest first. */
export function surpriseDays(fedDates: Iterable<string>, from = SURPRISE_FROM): string[] {
  return [...new Set(fedDates)].filter(d => surpriseActive(d, from)).sort();
}

/** Stars from all surprises so far (only days up to `today` count). */
export function surpriseStars(fedDates: Iterable<string>, today: string, from = SURPRISE_FROM): number {
  return surpriseDays(fedDates, from).filter(d => d <= today).reduce((sum, _d, i) => sum + surpriseOf(i + 1).stars, 0);
}

/** Today's box, or null when the surprise does not run today. */
export function todaySurprise(fedDates: Iterable<string>, today: string, from = SURPRISE_FROM): TodaySurprise | null {
  if (!surpriseActive(today, from)) return null;
  const days = surpriseDays(fedDates, from).filter(d => d <= today);
  const fed = days.includes(today);
  const n = fed ? days.length : days.length + 1;
  return { fed, n, ...surpriseOf(n) };
}
