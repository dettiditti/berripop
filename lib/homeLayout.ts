/*
 * The Today screen: Berri's world, the day's three steps (the main step, the
 * check-in, the habits) and two picture cards. Only its words and the small
 * rules live here.
 */
import type { RelationshipState } from "./relationship/types";

type Copy = {
  steps: string; stepsCount: (done: number, total: number) => string;
  checkinSub: string; habits: string; habitsPick: string; habitsDone: string; habitsLeft: string; collapse: string;
  calm: string; calmSub: string; questions: string; questionsSub: string;
  chest: string; feed: string;
  progress: string; progressSub: string;
};

export const HOME_COPY: Record<"hu" | "en", Copy> = {
  hu: {
    steps: "A mai három lépésed", stepsCount: (d, t) => `${d}/${t} kész`,
    checkinSub: "Pár koppintás az egész", habits: "Szokásaim", habitsPick: "Válassz egy-két apróságot", habitsDone: "Kész", habitsLeft: "Hátravan", collapse: "Összecsukom",
    calm: "Most nehéz?", calmSub: "Lélegezz Berrivel", questions: "Mire vagy kíváncsi?", questionsSub: "Kérdések téma szerint",
    chest: "Kincsesláda", feed: "Megetetem",
    progress: "Haladásom", progressSub: "Szint, következő jelvény, a heted",
  },
  en: {
    steps: "Your three steps today", stepsCount: (d, t) => `${d}/${t} done`,
    checkinSub: "Just a few taps", habits: "My habits", habitsPick: "Pick one or two small things", habitsDone: "Done", habitsLeft: "To go", collapse: "Collapse",
    calm: "Having a hard time?", calmSub: "Breathe with Berri", questions: "What are you curious about?", questionsSub: "Questions by topic",
    chest: "Treasure chest", feed: "Feed Berri",
    progress: "My progress", progressSub: "Level, next badge, your week",
  },
};

/** The day's three steps. Habits count as one: done when every chosen habit is ticked. */
export function todaySteps(mainDone: boolean, checkinDone: boolean, habits: { doneToday: boolean }[]) {
  const steps = { main: mainDone, checkin: checkinDone, habits: habits.length > 0 && habits.every(h => h.doneToday) };
  return { ...steps, done: Object.values(steps).filter(Boolean).length, total: 3 };
}

/** The second picture card: the first free test not taken yet, otherwise the questions by topic. */
export type Suggestion = "love" | "attach" | "questions";
export function suggestFor(s: Pick<RelationshipState, "enabled" | "loveLanguage" | "attachment"> | null): Suggestion {
  if (!s?.enabled) return "questions";
  return !s.loveLanguage ? "love" : !s.attachment ? "attach" : "questions";
}
