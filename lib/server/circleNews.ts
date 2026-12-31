import "server-only";
import { and, eq, gte, inArray, isNotNull, isNull, ne, or } from "drizzle-orm";
import { getDb } from "../db";
import { answerReactions, answers, circleDetails, circleMembers, customQuestions, users } from "../db/schema";
import { isCircleKind } from "../circle/details";
import { FRESH_ANSWER_DAYS } from "../circle/readAnswers";
import type { CircleListItem, CircleNewsDTO } from "../domain/types";

type Mine = { id: string; name: string; role: "owner" | "member" };

/**
 * The member's circles for the circle picker. With two or more: who else is in
 * each, what kind it is, and which answers were shared lately in the circles
 * that are not open now. Only that someone answered, never what they wrote.
 */
export async function loadCircleList(userId: string, mine: Mine[], openId: string | undefined, now = new Date()): Promise<CircleListItem[]> {
  const list = mine.map(({ id, name, role }) => ({ id, name, role }));
  if (list.length < 2) return list;
  const db = getDb();
  const ids = list.map(c => c.id);
  const others = ids.filter(id => id !== openId);
  const since = new Date(now.getTime() - FRESH_ANSWER_DAYS * 86_400_000);
  const [members, kinds, shared, answered] = await Promise.all([
    db.select({ circleId: circleMembers.circleId, userId: circleMembers.userId, name: users.displayName }).from(circleMembers)
      .innerJoin(users, eq(users.id, circleMembers.userId))
      .where(and(inArray(circleMembers.circleId, ids), ne(circleMembers.userId, userId))).orderBy(circleMembers.joinedAt),
    // A picker without its symbols is better than no app, so a failure here only loses the kind.
    db.select({ circleId: circleDetails.circleId, kind: circleDetails.kind }).from(circleDetails).where(inArray(circleDetails.circleId, ids)).catch(() => []),
    db.select({ id: answers.id, circleId: answers.circleId, userId: answers.userId, questionRef: answers.questionRef, sharedAt: answers.sharedAt }).from(answers)
      .where(and(inArray(answers.circleId, others), ne(answers.userId, userId), isNotNull(answers.sharedAt), gte(answers.sharedAt, since))),
    db.select({ circleId: answers.circleId, questionRef: answers.questionRef }).from(answers)
      .where(and(or(inArray(answers.circleId, others), isNull(answers.circleId)), eq(answers.userId, userId))),
  ]);
  const customIds = shared.filter(a => a.questionRef.startsWith("c:")).map(a => a.questionRef.slice(2));
  const [reacted, custom] = await Promise.all([
    shared.length ? db.select({ answerId: answerReactions.answerId }).from(answerReactions).where(and(eq(answerReactions.userId, userId), inArray(answerReactions.answerId, shared.map(a => a.id)))) : [],
    customIds.length ? db.select({ id: customQuestions.id, text: customQuestions.text }).from(customQuestions).where(inArray(customQuestions.id, customIds)) : [],
  ]);
  const news = newsFrom({
    shared: shared.flatMap(a => (a.circleId && a.sharedAt ? [{ ...a, circleId: a.circleId, sharedAt: a.sharedAt }] : [])),
    members, answered, reacted: new Set(reacted.map(r => r.answerId)), custom: new Map(custom.map(q => [`c:${q.id}`, q.text])),
  });
  return list.map(c => {
    const kind = kinds.find(k => k.circleId === c.id)?.kind;
    return {
      ...c,
      kind: isCircleKind(kind) ? kind : null,
      others: members.filter(m => m.circleId === c.id).map(m => m.name ?? ""),
      news: news.filter(n => n.circleId === c.id),
    };
  });
}

/** The rows as news: only from people still in that circle, without the ones reacted to (those were read). */
export function newsFrom(x: {
  shared: { id: string; circleId: string; userId: string; questionRef: string; sharedAt: Date }[];
  members: { circleId: string; userId: string; name: string | null }[];
  answered: { circleId: string | null; questionRef: string }[];
  reacted: ReadonlySet<string>;
  custom: ReadonlyMap<string, string>;
}): CircleNewsDTO[] {
  return x.shared.flatMap(a => {
    const author = x.members.find(m => m.circleId === a.circleId && m.userId === a.userId);
    if (!author || x.reacted.has(a.id)) return [];
    const open = x.answered.some(m => (m.circleId === a.circleId || m.circleId === null) && m.questionRef === a.questionRef);
    const customText = x.custom.get(a.questionRef);
    return [{
      id: a.id, circleId: a.circleId, authorName: author.name ?? "", questionRef: a.questionRef, sharedAt: a.sharedAt.toISOString(),
      ...(customText ? { customText } : {}), ...(open ? {} : { locked: true as const }),
    }];
  });
}
