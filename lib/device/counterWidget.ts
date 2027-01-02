import { dateOf } from "@/lib/domain/rules";
import { dayDiff, nextRounds, sharedSince, type CounterDate } from "@/lib/circle/details";
import type { CounterLook } from "@/lib/circle/look";
import type { CircleDTO } from "@/lib/domain/types";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { CounterWidgetState } from "@/lib/nativeBridge";

type Words = Dictionary["counters"];

/** Colours of the counter widget; the first is free. The names are the ones the app draws (CounterWidget.swift). */
export const COUNTER_TONES = ["lavender", "rose", "mint", "sky", "night"] as const;
export type CounterTone = (typeof COUNTER_TONES)[number];

/** One thing Berri counts. `title`: null for the days the circle has used the app together, which has its own words. */
export type Counter = { id: string; title: string | null; date: string; look?: CounterLook };

/** The day the circle became shared, as a counter; none while the member is alone in it. */
export function sharedCounter(circle: Pick<CircleDTO, "members"> | null): Counter[] {
  const shared = circle ? sharedSince(circle.members.map(m => dateOf(m.joinedAt))) : null;
  return shared ? [{ id: "circle", title: null, date: shared }] : [];
}

/** All the widget can show: the circle's counters, the member's own, then the circle itself. */
export const countersOf = (circle: Pick<CircleDTO, "details" | "members"> | null, own: readonly CounterDate[]): Counter[] =>
  [...(circle?.details?.dates ?? []), ...own, ...sharedCounter(circle)];

/** The named counters shown on Ma and Együtt, the picked one first. The days spent in the app together stay in the full list only. */
export function stripCounters(circle: Pick<CircleDTO, "details" | "members"> | null, own: readonly CounterDate[], pick?: string): Counter[] {
  const named = countersOf(circle, own).filter(x => x.title !== null);
  return [...named.filter(x => x.id === pick), ...named.filter(x => x.id !== pick)];
}

/** "214 | napja", "12 | nap múlva", "Ma |". */
export function counterWords(c: Counter, today: string, w: Words): { n: number | null; unit: string } {
  const n = dayDiff(c.date, today);
  if (n === 0) return { n: null, unit: c.title === null ? w.sharedName : "" };
  const u = c.title === null ? w.shared : n < 0 ? w.ahead : w.past;
  return { n: Math.abs(n), unit: Math.abs(n) === 1 ? u.one : u.other };
}

/** What this phone's widget shows: which counter first, and each one's colour. Kept on the phone only. */
export type CounterChoice = { pick?: string; tones?: Record<string, CounterTone> };
export const COUNTER_KEY = "berripop-counter";

export function readChoice(raw: string | null): CounterChoice {
  try {
    const v: unknown = raw ? JSON.parse(raw) : null;
    if (!v || typeof v !== "object") return {};
    const { pick, tones } = v as { pick?: unknown; tones?: unknown };
    const clean = tones && typeof tones === "object" ? Object.fromEntries(Object.entries(tones).filter(([, t]) => COUNTER_TONES.includes(t as CounterTone))) as Record<string, CounterTone> : {};
    return { ...(typeof pick === "string" ? { pick } : {}), tones: clean };
  } catch {
    return {};
  }
}

/** Free: the one picked counter in lavender. Premium: all of them in their colours, the picked one first. */
export function counterWidgetState(counters: Counter[], choice: CounterChoice, premium: boolean, today: string, w: Words): CounterWidgetState {
  const first = counters.find(x => x.id === choice.pick) ?? counters[0];
  const shown = !first ? [] : premium ? [first, ...counters.filter(x => x !== first)] : [first];
  return {
    empty: w.widgetEmpty,
    party: w.widgetParty,
    today: w.today,
    counters: shown.map(x => {
      const past = x.title === null ? w.shared : w.past;
      return {
        id: x.id, title: x.title ?? "", name: x.title ?? w.sharedName, date: x.date,
        unit: past.other, unitOne: past.one, ahead: w.ahead.other, aheadOne: w.ahead.one,
        rounds: nextRounds(x.date, today), tone: premium ? choice.tones?.[x.id] ?? "lavender" : "lavender",
      };
    }),
  };
}
