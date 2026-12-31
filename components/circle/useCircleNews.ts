"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { freshAnswers, onAnswersRead, parseReadAnswers, readAnswersRaw, unreadNews, waitingAnswers } from "@/lib/circle/readAnswers";
import type { CircleNewsDTO } from "@/lib/domain/types";
import type { View } from "@/lib/domain/view";

/** Unread shared answers in all of the member's circles, newest first. Empty until mounted, so the server render agrees. */
export function useCircleNews(view: View): CircleNewsDTO[] {
  const me = view.me.id;
  const raw = useSyncExternalStore(onAnswersRead, () => readAnswersRaw(me), () => "");
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => setNow(Date.now()), [view]);
  return useMemo(() => {
    if (now === null || !view.circle) return [];
    const read = parseReadAnswers(raw);
    const circleId = view.circle.id;
    const here = [...freshAnswers(view.circle.sharedAnswers, read, now), ...waitingAnswers(view.circle.sharedAnswers, view.dailyDoneByMe ? null : view.dailyRef, read, now)]
      .map(a => ({ id: a.id, circleId, authorName: view.memberName(a.authorId), questionRef: a.questionRef, sharedAt: a.sharedAt, ...(a.locked ? { locked: true as const } : {}) }));
    const elsewhere = view.snapshot.circles.filter(c => c.id !== circleId).flatMap(c => c.news ?? []);
    return [...here, ...unreadNews(elsewhere, read, now)].sort((a, b) => b.sharedAt.localeCompare(a.sharedAt));
  }, [view, raw, now]);
}
