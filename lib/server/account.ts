import "server-only";
import { loadCircleDetails, loadOwnCounters } from "./circleDetails";
import { exportGames, forgetGames } from "./games";
import { exportNotes } from "./notes";
import { exportShares } from "./share";
import { clerkClient } from "@clerk/nextjs/server";
import { and, asc, desc, eq, inArray, ne } from "drizzle-orm";
import { getDb } from "../db";
import {
  adventWindows, aiCalls, answers, circleMembers, dailyCheckins, habitChecks, habits, circles, customQuestions, funnelEvents, growthGoals, growthSteps, legalRecords,
  pathAssessments, pushDevices, subscriptions, userAchievements, userActivity, userPrefs, users, userXpEvents, worldMoments,
} from "../db/schema";
import { deletionBlock, isDeleteConfirmation, type DeletionBlock } from "../account/policy";
import { exportJournal } from "./journal";
import { exportThoughts } from "./thought";
import { exportRelationship } from "./relationship";
import { liveRenewalCheck, stopRenewal } from "./billing";
import { ownEntitlements } from "./entitlements";
import { invoicesForUser } from "./invoicing";

/*
 * Account data rights: export everything stored about the member, and delete
 * the account. Deletion removes the user row; foreign keys cascade to all
 * personal content (answers, journal, thought sessions, goals, steps, assessment, progress, inner-world moments, daily check-ins, AI usage and
 * cost logs, circle memberships, the local subscription mirror). Funnel
 * events and circle activity keep no link to the person (set null). Invoice
 * records (`invoices`) are kept for accounting with the link set to null;
 * Stripe and the invoicing software keep their own payment and invoice records.
 * Terms and AI consent records (`legal_records`) are deleted with the account.
 */

export type DeleteError = "unauthorized" | "confirmation" | "billing_unavailable" | DeletionBlock;

/** The member's habits with their ticked days; none before the habits migration has run. */
async function exportHabits(userId: string) {
  try {
    const db = getDb();
    const [rows, checks] = await Promise.all([
      db.select({ id: habits.id, key: habits.key, title: habits.title, active: habits.active, createdAt: habits.createdAt }).from(habits).where(eq(habits.userId, userId)).orderBy(asc(habits.position)),
      db.select({ habitId: habitChecks.habitId, date: habitChecks.date }).from(habitChecks).where(eq(habitChecks.userId, userId)).orderBy(asc(habitChecks.date)),
    ]);
    return rows.map(({ id, ...h }) => ({ ...h, days: checks.filter(c => c.habitId === id).map(c => c.date) }));
  } catch (err) {
    const e = err as { code?: unknown; cause?: { code?: unknown } };
    if (e?.code === "42P01" || e?.cause?.code === "42P01") return [];
    throw err;
  }
}

/** Everything we store about the member, for download (their own data only). */
export async function exportAccount(userId: string) {
  const db = getDb();
  const [[user], [prefs], [sub], memberships, myAnswers, myQuestions, goals, steps, [assessment], journal, usage, events, activity, xp, badges, moments, legal, invoiceRows, checkins, phones, thoughts, relationship, adventRows] = await Promise.all([
    db.select().from(users).where(eq(users.id, userId)).limit(1),
    db.select().from(userPrefs).where(eq(userPrefs.userId, userId)).limit(1),
    db.select().from(subscriptions).where(eq(subscriptions.userId, userId)).limit(1),
    db.select({ id: circles.id, circle: circles.name, role: circleMembers.role, joinedAt: circleMembers.joinedAt })
      .from(circleMembers).innerJoin(circles, eq(circles.id, circleMembers.circleId)).where(eq(circleMembers.userId, userId)),
    db.select({ circle: circles.name, question: answers.questionRef, text: answers.text, reflection: answers.reflection, sharedAt: answers.sharedAt, createdAt: answers.createdAt, updatedAt: answers.updatedAt })
      .from(answers).leftJoin(circles, eq(circles.id, answers.circleId)).where(eq(answers.userId, userId)).orderBy(desc(answers.createdAt)),
    db.select({ text: customQuestions.text, theme: customQuestions.theme, category: customQuestions.category, createdAt: customQuestions.createdAt }).from(customQuestions).where(eq(customQuestions.authorId, userId)),
    db.select({ title: growthGoals.title, details: growthGoals.details, status: growthGoals.status, source: growthGoals.source, createdAt: growthGoals.createdAt }).from(growthGoals).where(eq(growthGoals.userId, userId)),
    db.select({ title: growthSteps.title, kind: growthSteps.kind, status: growthSteps.status, doneAt: growthSteps.doneAt }).from(growthSteps).where(eq(growthSteps.userId, userId)).orderBy(asc(growthSteps.position)),
    db.select().from(pathAssessments).where(eq(pathAssessments.userId, userId)).limit(1),
    exportJournal(userId),
    db.select({ feature: aiCalls.feature, model: aiCalls.model, status: aiCalls.status, inputTokens: aiCalls.inputTokens, outputTokens: aiCalls.outputTokens, costMicroUsd: aiCalls.costMicroUsd, createdAt: aiCalls.createdAt }).from(aiCalls).where(eq(aiCalls.userId, userId)).orderBy(desc(aiCalls.createdAt)),
    db.select({ event: funnelEvents.event, plan: funnelEvents.plan, context: funnelEvents.context, createdAt: funnelEvents.createdAt }).from(funnelEvents).where(eq(funnelEvents.userId, userId)).orderBy(desc(funnelEvents.createdAt)),
    db.select({ kind: userActivity.kind, key: userActivity.key, question: userActivity.questionRef, date: userActivity.date }).from(userActivity).where(eq(userActivity.userId, userId)),
    db.select({ reason: userXpEvents.reason, amount: userXpEvents.amount, date: userXpEvents.date }).from(userXpEvents).where(eq(userXpEvents.userId, userId)).orderBy(asc(userXpEvents.createdAt)),
    db.select({ badge: userAchievements.achievementId, unlockedAt: userAchievements.unlockedAt }).from(userAchievements).where(eq(userAchievements.userId, userId)),
    db.select({ date: worldMoments.date, words: worldMoments.words, ownWords: worldMoments.ownWords, promptId: worldMoments.promptId, note: worldMoments.note, createdAt: worldMoments.createdAt }).from(worldMoments).where(eq(worldMoments.userId, userId)).orderBy(desc(worldMoments.createdAt)),
    db.select({ kind: legalRecords.kind, version: legalRecords.version, granted: legalRecords.granted, createdAt: legalRecords.createdAt }).from(legalRecords).where(eq(legalRecords.userId, userId)).orderBy(desc(legalRecords.createdAt)),
    invoicesForUser(userId),
    db.select({ date: dailyCheckins.date, state: dailyCheckins.state, topics: dailyCheckins.topics, note: dailyCheckins.note, need: dailyCheckins.need, aiReply: dailyCheckins.aiReply, updatedAt: dailyCheckins.updatedAt }).from(dailyCheckins).where(eq(dailyCheckins.userId, userId)).orderBy(desc(dailyCheckins.date)),
    db.select({
      platform: pushDevices.platform, timeZone: pushDevices.timeZone, thought: pushDevices.thought, thoughtHour: pushDevices.thoughtHour, personalize: pushDevices.personalize,
      remind: pushDevices.remind, remindHour: pushDevices.remindHour, lastReminder: pushDevices.lastSentDate, createdAt: pushDevices.createdAt,
    }).from(pushDevices).where(eq(pushDevices.userId, userId)),
    exportThoughts(userId),
    exportRelationship(userId),
    db.select({ year: adventWindows.year, day: adventWindows.day, gift: adventWindows.gift, openedAt: adventWindows.openedAt }).from(adventWindows).where(eq(adventWindows.userId, userId)),
  ]);
  const habitHistory = await exportHabits(userId);
  const notes = await exportNotes(userId);
  const shares = await exportShares(userId);
  const games = await exportGames(userId);
  const ownCounters = (await loadOwnCounters(userId)) ?? [];
  const myCircles = await Promise.all(memberships.map(async ({ id, ...m }) => ({ ...m, details: (await loadCircleDetails(id)) ?? null })));
  return {
    exportedAt: new Date().toISOString(),
    account: { id: userId, displayName: user?.displayName ?? "", ageRange: user?.ageRange ?? null, gender: user?.gender ?? null, createdAt: user?.createdAt ?? null, language: prefs?.locale ?? null },
    subscription: sub ? { plan: sub.planId, status: sub.status, interval: sub.interval, currentPeriodEnd: sub.currentPeriodEnd, cancelAtPeriodEnd: sub.cancelAtPeriodEnd } : null,
    /** With what the circle is and the counters its members added. */
    circles: myCircles,
    counters: ownCounters,
    answers: myAnswers,
    customQuestions: myQuestions,
    goals,
    pathSteps: steps,
    assessment: assessment ? { status: assessment.status, answers: assessment.answers, followups: assessment.followups, plan: assessment.plan, acceptedAt: assessment.acceptedAt } : null,
    journal: { entries: journal.entries, reflections: journal.reflections, insights: journal.insights },
    /** Gondolatboncoló sessions: problem, conversation, summary and map. */
    thoughtSessions: thoughts,
    relationshipWorld: relationship,
    aiUsage: usage,
    productEvents: events,
    progress: { activity, xp, badges, adventWindows: adventRows },
    innerWorldMoments: moments,
    dailyCheckins: checkins,
    /** Daily habits (also removed ones) and the days each was ticked. */
    habits: habitHistory,
    /** Love notes: the ones you sent, and the ones you kept in your note box. */
    loveNotes: notes,
    /** Circle games: your own votes and reactions. */
    games,
    /** One subscription for two: Premium you gave to someone, or got from someone. */
    sharedPremium: shares,
    /** Phones with the daily reminder on (the device token itself is left out). */
    reminderPhones: phones,
    legalRecords: legal,
    invoices: invoiceRows,
  };
}

/**
 * Deletes the member's data. Circles they own are handed to the longest-standing
 * other member (so others keep their circle and answers); circles with no other
 * member are deleted. The Clerk login is removed separately by the caller.
 */
export async function deleteAccountData(userId: string, confirmation: unknown): Promise<{ ok: true } | { ok: false; error: DeleteError }> {
  if (!isDeleteConfirmation(confirmation)) return { ok: false, error: "confirmation" };
  // Decided from Stripe's live state, not our mirror, which can lag behind.
  const billing = await liveRenewalCheck(userId);
  if (billing === "unknown") return { ok: false, error: "billing_unavailable" };
  if (billing === "renewing") return { ok: false, error: "active_subscription" };
  await purgeAccount(userId);
  return { ok: true };
}

/**
 * In-app deletion (web and mobile): deletes the data, then the Clerk login.
 * The confirmation word and the subscription rule are checked first.
 * loginDeleted false: the data is gone but the login could not be removed;
 * signing in again would start an empty account.
 */
export async function deleteAccountAndLogin(userId: string, confirmation: unknown): Promise<{ ok: true; loginDeleted: boolean } | { ok: false; error: DeleteError }> {
  const r = await deleteAccountData(userId, confirmation);
  if (!r.ok) return r;
  try {
    await (await clerkClient()).users.deleteUser(userId);
    return { ok: true, loginDeleted: true };
  } catch {
    return { ok: true, loginDeleted: false };
  }
}

/**
 * The Clerk login was deleted outside the app (Clerk dashboard or API, or the
 * in-app deletion's own Clerk call): stop any renewal, then delete the data.
 * Safe to repeat; an already deleted member is a no-op.
 */
export async function deleteAccountForRemovedLogin(userId: string): Promise<void> {
  if (deletionBlock(await ownEntitlements(userId))) await stopRenewal(userId);
  await purgeAccount(userId);
}

async function purgeAccount(userId: string): Promise<void> {
  const db = getDb();
  const owned = await db.select({ id: circles.id }).from(circles).where(eq(circles.createdBy, userId));
  const ownedByRole = await db.select({ id: circleMembers.circleId }).from(circleMembers).where(and(eq(circleMembers.userId, userId), eq(circleMembers.role, "owner")));
  const circleIds = [...new Set([...owned, ...ownedByRole].map(c => c.id))];

  for (const circleId of circleIds) {
    const [heir] = await db.select({ userId: circleMembers.userId }).from(circleMembers)
      .where(and(eq(circleMembers.circleId, circleId), ne(circleMembers.userId, userId))).orderBy(asc(circleMembers.joinedAt)).limit(1);
    if (heir) {
      await db.update(circleMembers).set({ role: "owner" }).where(and(eq(circleMembers.circleId, circleId), eq(circleMembers.userId, heir.userId)));
      await db.update(circles).set({ createdBy: heir.userId }).where(eq(circles.id, circleId));
    } else {
      await db.delete(circles).where(eq(circles.id, circleId));
    }
  }

  await forgetGames(userId);
  // Everything else cascades from the user row (see the header comment).
  await db.delete(users).where(eq(users.id, userId));
  const [left] = await db.select({ id: users.id }).from(users).where(inArray(users.id, [userId])).limit(1);
  if (left) throw new Error("account deletion did not complete");
}
