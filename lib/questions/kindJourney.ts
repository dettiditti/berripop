import type { CircleKind } from "../circle/details";
import { isKindQuestion, kindLevels } from "../content";
import { journeyDaysOf } from "../domain/rules";
import type { CircleDTO, ProgressDTO, QuestionRef } from "../domain/types";
import { baseRef } from "./bank";
import { journeyQuestionFor } from "./journeyDay";

/**
 * On 21 of the 63 days a circle's journey asks about what the members are to each other
 * (circle_details.kind): seven stops in every chapter, light ones first and deeper ones in the last.
 * The other days, the challenges and the member's own path stay the general journey.
 */
export const KIND_JOURNEY_DAYS = [0, 21, 42].flatMap(from => [3, 6, 9, 12, 15, 18, 20].map(d => from + d));

export const kindJourney: Partial<Record<CircleKind, string[]>> = {
  partner: ["p17", "p19", "p25", "p22", "p20", "p21", "p23",
    "p30", "p32", "p39", "p37", "p35", "p42", "p43",
    "p52", "p47", "p54", "p55", "p51", "p48", "p45"],
  parent: ["kp19", "kp17", "kp20", "kp28", "kp23", "kp26", "kp27",
    "kp35", "kp40", "kp36", "kp30", "kp37", "kp41", "kp42",
    "kp46", "kp47", "kp45", "kp52", "kp50", "kp48", "kp51"],
  siblings: ["ks16", "ks17", "ks19", "ks18", "ks20", "ks21", "ks23",
    "ks22", "ks28", "ks25", "ks27", "ks29", "ks26", "ks24",
    "ks31", "ks30", "ks33", "ks10", "ks32", "ks34", "ks15"],
  friends: ["kb18", "kb16", "kb19", "kb21", "kb20", "kb22", "kb17",
    "kb25", "kb29", "kb23", "kb27", "kb26", "kb28", "kb33",
    "kb30", "kb31", "kb32", "kb35", "kb09", "kb34", "kb24"],
  family: ["kf18", "kf22", "kf19", "kf20", "kf16", "kf23", "kf25",
    "kf28", "kf29", "kf27", "kf30", "kf32", "kf31", "kf33",
    "kf34", "kf38", "kf39", "kf36", "kf35", "kf40", "kf37"],
};

const kindRef = (kind: CircleKind | null | undefined, day: number): string | undefined =>
  kind ? kindJourney[kind]?.[KIND_JOURNEY_DAYS.indexOf(day)] : undefined;

/**
 * The question of a journey day in a circle, the same for every member: the one the day was
 * first done with there, or the circle kind's own on its days, or the general one.
 */
export function circleJourneyRef(day: number, circle: CircleDTO, meId: string, progress: ProgressDTO, answered: Iterable<string>): QuestionRef {
  const recorded = circle.participation.journeyRefs?.[day];
  if (recorded) return recorded;
  const own = progress.journey[day] ? progress.journeyRefs?.[day] : undefined;
  // Another circle's question about its members does not belong here.
  const usable = own && !isKindQuestion(own) ? own : undefined;
  // A day counted as done here without a row keeps the question it was answered with.
  if (usable && journeyDaysOf(circle, meId) >= day) return usable;
  return kindRef(circle.details?.kind, day) ?? usable ?? journeyQuestionFor(day, answered).ref;
}

/**
 * The kind's levels for the daily question. Once somebody walks the circle's journey, the
 * questions still waiting there are left for it (as on the member's own path).
 */
export function dailyKindLevels(kind: CircleKind | null | undefined, walking: boolean, answered: Iterable<string>): string[][] | undefined {
  const levels = kind ? kindLevels[kind]?.map(level => level.map(q => q.id)) : undefined;
  if (!levels || !walking) return levels;
  const done = new Set([...answered].map(baseRef));
  const waiting = new Set(kindJourney[kind!]?.filter(id => !done.has(id)));
  return levels.map(level => level.filter(id => !waiting.has(id)));
}
