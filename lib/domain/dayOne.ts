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
