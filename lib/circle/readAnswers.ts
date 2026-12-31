import type { CircleNewsDTO, SharedAnswerDTO } from "../domain/types";

/** How long a shared answer counts as news on Today. */
export const FRESH_ANSWER_DAYS = 3;
const KEEP = 200;
const CHANGED = "berripop:answers-read";
const storageKey = (memberId: string) => `berripop:answers-read:${memberId}`;

/**
 * Others' shared answers this member can open now (they answered too) but has not
 * looked at yet, newest first. A reaction means it was read, on any device.
 */
export function freshAnswers(shared: SharedAnswerDTO[], read: ReadonlySet<string>, now: number): SharedAnswerDTO[] {
  const since = now - FRESH_ANSWER_DAYS * 86_400_000;
  return shared
    .filter(a => !a.locked && !read.has(a.id) && !a.reactions.mine.length && Date.parse(a.sharedAt) >= since)
    .sort((a, b) => b.sharedAt.localeCompare(a.sharedAt));
}

/**
 * Shared answers in the open circle that wait for this member's own one. Today's
 * question is left out (`onCard`): its own card on Today says it already.
 */
export function waitingAnswers(shared: SharedAnswerDTO[], onCard: string | null, read: ReadonlySet<string>, now: number): SharedAnswerDTO[] {
  const since = now - FRESH_ANSWER_DAYS * 86_400_000;
  return shared.filter(a => a.locked && a.questionRef !== onCard && !read.has(newsKey(a)) && Date.parse(a.sharedAt) >= since);
}

/** What is remembered as seen. Closing the card of a locked answer must not hide it once it opens. */
export const newsKey = (n: Pick<CircleNewsDTO, "id" | "locked">) => (n.locked ? `locked:${n.id}` : n.id);

/** Other circles' news this member has not opened or closed yet. */
export function unreadNews(news: CircleNewsDTO[], read: ReadonlySet<string>, now: number): CircleNewsDTO[] {
  const since = now - FRESH_ANSWER_DAYS * 86_400_000;
  return news.filter(n => !read.has(newsKey(n)) && Date.parse(n.sharedAt) >= since);
}

/** The stored list as it is (a string, so React can compare it); "" when there is none or storage is blocked. */
export function readAnswersRaw(memberId: string): string {
  try { return window.localStorage.getItem(storageKey(memberId)) ?? ""; } catch { return ""; }
}

export function parseReadAnswers(raw: string): Set<string> {
  try {
    const ids: unknown = JSON.parse(raw || "[]");
    return new Set(Array.isArray(ids) ? ids.filter((x): x is string => typeof x === "string") : []);
  } catch { return new Set(); }
}

/** Remembers on this device that these answers were opened (ids only, never their text). */
export function markAnswersRead(memberId: string, ids: string[]): void {
  const read = parseReadAnswers(readAnswersRaw(memberId));
  const add = ids.filter(id => !read.has(id));
  if (!add.length) return;
  try { window.localStorage.setItem(storageKey(memberId), JSON.stringify([...read, ...add].slice(-KEEP))); } catch { return; }
  window.dispatchEvent(new Event(CHANGED));
}

export function onAnswersRead(change: () => void): () => void {
  window.addEventListener(CHANGED, change);
  return () => window.removeEventListener(CHANGED, change);
}
