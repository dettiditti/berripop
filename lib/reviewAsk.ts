/*
 * "Értékelnéd Berripopot?": a small card on Today in the iPhone app, after a
 * good moment, with a link to the App Store's write-a-review page. Apple's
 * rules: no reward for a review, and no asking "do you like it?" first to
 * send only happy members, so the card asks everyone who qualifies the same
 * way. The state lives on the device (localStorage), like the what's-new popup.
 */

import { APP_STORE_URL } from "./native";

/** Opens the App Store app on Berripop's "Write a Review" page. */
export const REVIEW_URL = `${APP_STORE_URL}?action=write-review`;
export const REVIEW_KEY = "berripop-review-ask";

/** At least this many days with something done before the first ask. */
export const REVIEW_MIN_ACTIVE_DAYS = 7;
/** After "Most nem", the card waits this long, and after this many "Most nem"s it never comes back. */
export const REVIEW_SNOOZE_DAYS = 30;
export const REVIEW_MAX_DISMISSALS = 2;

/** What this device remembers: tapped the link, or how many times and when it was put off. */
export type ReviewState = { /** Apple's own window was asked for here (app 1.2+). */ native?: boolean; done?: boolean; dismissals?: number; last?: string };

export function readReviewState(raw: string | null): ReviewState {
  if (!raw) return {};
  try {
    const v = JSON.parse(raw) as ReviewState;
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}

const dayDiff = (a: string, b: string) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86_400_000);

/**
 * Shown when: inside the iPhone app, the member did something today (a good
 * moment, not the first thing on opening), has at least 7 active days, never
 * tapped the link, and is not in a snooze or past the last "Most nem".
 */
export function reviewAskDue(o: { inApp: boolean; activeDates: Iterable<string>; doneToday: boolean; today: string; state: ReviewState }): boolean {
  if (!o.inApp || !o.doneToday) return false;
  const s = o.state;
  if (s.done || (s.dismissals ?? 0) >= REVIEW_MAX_DISMISSALS) return false;
  if (s.last && dayDiff(s.last, o.today) < REVIEW_SNOOZE_DAYS) return false;
  let days = 0;
  for (const d of o.activeDates) if (d <= o.today) days++;
  return days >= REVIEW_MIN_ACTIVE_DAYS;
}

export const reviewDismissed = (s: ReviewState, today: string): ReviewState => ({ ...s, dismissals: (s.dismissals ?? 0) + 1, last: today });
export const reviewDone = (s: ReviewState, today: string): ReviewState => ({ ...s, done: true, last: today });

type Copy = { title: string; body: string; cta: string; later: string };

export const REVIEW_COPY: Record<"hu" | "en", Copy> = {
  hu: {
    title: "Értékelnéd Berripopot? 💜",
    body: "Már egy hete velünk vagy. Egy pár szavas értékelés az App Store-ban sokat segít, hogy mások is megtalálják Berrit.",
    cta: "Értékelem",
    later: "Most nem",
  },
  en: {
    title: "Would you rate Berripop? 💜",
    body: "You've been with us for a week now. A few words in the App Store help others find Berri too.",
    cta: "Rate it",
    later: "Not now",
  },
};
