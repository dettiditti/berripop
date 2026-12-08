import { isLikert, MINI_ATTACHMENT_ITEMS } from "./scoring";
import type { Likert } from "./types";

/**
 * The website mini test's six answers, kept only in this browser so that after
 * sign-up the full attachment test starts with them filled in (12 left). Never
 * sent anywhere; deleted when the full test is saved, or after a week.
 */
const KEY = "berripop.miniAttach.v1";
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export function saveMini(answers: readonly Likert[], now = Date.now()): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ answers, at: now }));
  } catch {
    // Without storage the full test simply starts from the first question.
  }
}

export function readMini(now = Date.now()): Likert[] | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as { answers?: unknown; at?: unknown };
    const ok = Array.isArray(p.answers) && p.answers.length === MINI_ATTACHMENT_ITEMS.length && p.answers.every(isLikert);
    if (!ok || typeof p.at !== "number" || now - p.at > MAX_AGE_MS) {
      window.localStorage.removeItem(KEY);
      return null;
    }
    return p.answers as Likert[];
  } catch {
    return null;
  }
}

export function clearMini(): void {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
}

/** The full test's 18 answers with the mini test's six in their places (the rest empty). */
export function prefillFromMini(mini: readonly Likert[], total: number): Likert[] {
  const out = Array.from({ length: total }, () => undefined as Likert | undefined);
  MINI_ATTACHMENT_ITEMS.forEach((idx, k) => { out[idx] = mini[k]; });
  return out as Likert[];
}

/** Every one of the `total` answers is given (holes and undefined count as missing). */
export const allAnswered = (answers: readonly (Likert | undefined)[], total: number) =>
  Array.from({ length: total }, (_, i) => answers[i]).every(Boolean);

/** Where the full test should open: the first statement not answered yet. */
export const firstOpen = (answers: readonly (Likert | undefined)[], total: number) => {
  const i = Array.from({ length: total }, (_, k) => answers[k]).findIndex(a => !a);
  return i < 0 ? total - 1 : i;
}
