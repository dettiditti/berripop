import type { CircleDTO } from "../domain/types";
import { dateOf } from "../domain/rules";
import { roundDay, sharedSince, type CounterDate, type RoundDay } from "./details";

/** `title`: the counter's name; null for the days the circle has used the app together. */
export type Round = { id: string; title: string | null; round: RoundDay };

/** Everything to celebrate today: the circle's counters, the member's own, and the circle itself. */
export function roundsToday(circle: Pick<CircleDTO, "details" | "members"> | null, own: readonly CounterDate[], today: string): Round[] {
  const out: Round[] = [];
  for (const c of [...(circle?.details?.dates ?? []), ...own]) {
    const round = roundDay(c.date, today);
    if (round) out.push({ id: c.id, title: c.title, round });
  }
  const shared = circle ? sharedSince(circle.members.map(m => dateOf(m.joinedAt))) : null;
  const round = shared ? roundDay(shared, today) : null;
  // The day somebody joins has its own moment in the app.
  if (round && round.unit !== "today") out.push({ id: "circle", title: null, round });
  return out;
}

const KEY = "berripop-rounds-seen";

/** Of these, the ones not celebrated on this device today yet; marks them as celebrated. */
export function claimRounds(rounds: Round[], today: string): Round[] {
  if (!rounds.length) return [];
  try {
    const saved = JSON.parse(window.localStorage.getItem(KEY) ?? "null") as { day?: string; ids?: string[] } | null;
    const seen = saved?.day === today && Array.isArray(saved.ids) ? saved.ids : [];
    const fresh = rounds.filter(r => !seen.includes(r.id));
    if (fresh.length) window.localStorage.setItem(KEY, JSON.stringify({ day: today, ids: [...seen, ...fresh.map(r => r.id)] }));
    return fresh;
  } catch {
    return []; // storage blocked: better none than one on every visit
  }
}
