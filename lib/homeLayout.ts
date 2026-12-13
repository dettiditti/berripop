/*
 * The Today screen in groups: what to do today, one card for right now,
 * tools, progress and the circle. Only the headings live here.
 */

type Copy = { today: string; todayCount: (done: number, total: number) => string; now: string; tools: string; growth: string; circle: string };

export const HOME_GROUPS: Record<"hu" | "en", Copy> = {
  hu: { today: "Mai teendőid", todayCount: (d, t) => `${d}/${t} kész`, now: "Neked most", tools: "Eszközök", growth: "Fejlődésed", circle: "Köröd" },
  en: { today: "Today for you", todayCount: (d, t) => `${d}/${t} done`, now: "For you now", tools: "Tools", growth: "Your growth", circle: "Your circle" },
};

/** Today's to-dos: the main step, the check-in and each habit. */
export function todayCount(mainDone: boolean, checkinDone: boolean, habits: { doneToday: boolean }[]): { done: number; total: number } {
  const items = [mainDone, checkinDone, ...habits.map(h => h.doneToday)];
  return { done: items.filter(Boolean).length, total: items.length };
}
