import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { AREAS, areasOf, type Area, type AssessmentAnswers } from "../assessment/model";
import { berriContext, type BerriKnowsDTO } from "../berriKnows";
import { getDb } from "../db";
import { growthGoals, growthInsights, pathAssessments, relationshipRecords, userPrefs } from "../db/schema";
import type { RelationshipRecordData } from "../relationship/records";
import { scoreAttachment, scoreLoveLanguages } from "../relationship/scoring";
import { relationshipEnabled } from "./relationship";

/*
 * "Amit Berri rólad tud". Reads only what the member approved: picked areas,
 * active goals, relationship test answers (scored here, as the tests do) and
 * saved notes. Every query filters by the owner's id.
 */

/** Postgres "undefined column": the berri_memory migration has not run yet. */
const missingColumn = (err: unknown) => {
  const e = err as { code?: unknown; cause?: { code?: unknown } } | null;
  return e?.code === "42703" || e?.cause?.code === "42703";
};

/** On unless the member switched it off (and on before the migration has run). */
export async function berriMemoryOn(userId: string): Promise<boolean> {
  try {
    const [row] = await getDb().select({ on: userPrefs.berriMemory }).from(userPrefs).where(eq(userPrefs.userId, userId)).limit(1);
    return row?.on ?? true;
  } catch (err) {
    if (missingColumn(err)) return true;
    throw err;
  }
}

export async function setBerriMemory(userId: string, on: boolean): Promise<boolean> {
  try {
    await getDb().insert(userPrefs).values({ userId, berriMemory: on }).onConflictDoUpdate({ target: userPrefs.userId, set: { berriMemory: on } });
    return true;
  } catch (err) {
    if (missingColumn(err)) return false;
    throw err;
  }
}

async function latestTest<K extends "love_language" | "attachment">(userId: string, kind: K) {
  const [r] = await getDb().select({ data: relationshipRecords.data }).from(relationshipRecords)
    .where(and(eq(relationshipRecords.userId, userId), eq(relationshipRecords.kind, kind)))
    .orderBy(desc(relationshipRecords.createdAt)).limit(1);
  const data = r?.data as RelationshipRecordData | undefined;
  return data?.kind === kind ? (data as Extract<RelationshipRecordData, { kind: K }>) : null;
}

export async function loadBerriKnows(userId: string): Promise<BerriKnowsDTO> {
  const db = getDb();
  const withTests = relationshipEnabled();
  const [aiUse, assessment, goals, notes, love, attachment] = await Promise.all([
    berriMemoryOn(userId),
    db.select({ answers: pathAssessments.answers, status: pathAssessments.status }).from(pathAssessments).where(eq(pathAssessments.userId, userId)).limit(1),
    db.select({ id: growthGoals.id, title: growthGoals.title }).from(growthGoals).where(and(eq(growthGoals.userId, userId), eq(growthGoals.status, "active"))),
    db.select().from(growthInsights).where(eq(growthInsights.userId, userId)).orderBy(desc(growthInsights.updatedAt)),
    withTests ? latestTest(userId, "love_language") : null,
    withTests ? latestTest(userId, "attachment") : null,
  ]);
  const a = assessment[0];
  const areas: Area[] = a && a.status !== "skipped" ? areasOf((a.answers ?? {}) as AssessmentAnswers).filter(x => (AREAS as readonly string[]).includes(x)) : [];
  return {
    aiUse,
    areas,
    goals,
    love: love ? { top: scoreLoveLanguages(love.receive, love.give).top } : null,
    attachment: attachment ? { main: scoreAttachment(attachment.answers).main } : null,
    notes: notes.map(i => ({ id: i.id, kind: i.kind, text: i.text, goalId: i.goalId, sourceEntryId: i.sourceEntryId, origin: i.origin, updatedAt: i.updatedAt.toISOString() })),
  };
}

/** The approved list as prompt text for an AI reflection ("" when switched off or empty). */
export async function berriPromptContext(userId: string): Promise<string> {
  return berriContext(await loadBerriKnows(userId));
}
