import { addDays } from "../dates";
import type { View } from "./view";

/*
 * A new member's first days: the moment they have done something (an answer,
 * a check-in, a journal entry, a journey step) is when a reminder and a reason
 * to come back tomorrow make sense.
 */

/** How many days after the first active day Today still teases tomorrow's question. */
export const FIRST_DAYS = 3;

type DayView = Pick<View, "today" | "dailyDoneByMe"> & {
  facts: { myActiveDates: Set<string> };
  journey: { doneToday: boolean };
  goalState: { doneToday: boolean } | null;
};

/** The member has done something today (anything that earns XP or completes a step). */
export const doneToday = (v: DayView) =>
  v.facts.myActiveDates.has(v.today) || v.dailyDoneByMe || v.journey.doneToday || !!v.goalState?.doneToday;

/** Within the first FIRST_DAYS days counted from the member's first active day. */
export function inFirstDays(v: Pick<DayView, "today" | "facts">): boolean {
  const first = [...v.facts.myActiveDates].sort()[0];
  return !first || first >= addDays(v.today, -(FIRST_DAYS - 1));
}

/**
 * The member's first active day: nothing done on an earlier day. Today shows
 * the "Az első napod" list then (a first step, a journal line, a reminder),
 * the three things that make members come back.
 */
export function isFirstDay(v: Pick<DayView, "today" | "facts">): boolean {
  return [...v.facts.myActiveDates].every(day => day >= v.today);
}

/** The first-day list's reminder step: offered, answered, or not possible on this device ("na"). */
export type DayOneReminder = "unknown" | "ask" | "done" | "na";

/** How many of the first-day steps are done, out of how many are shown. */
export function dayOneProgress(steps: { path: boolean; journal: boolean; reminder: DayOneReminder }) {
  const shown = [steps.path, steps.journal, ...(steps.reminder === "na" ? [] : [steps.reminder === "done"])];
  return { done: shown.filter(Boolean).length, total: shown.length };
}
