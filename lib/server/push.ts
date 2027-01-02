import "server-only";
import { and, eq, gt, gte, inArray, isNotNull, isNull, lt, max, ne, or, sql } from "drizzle-orm";
import { AREAS, type Area } from "../assessment/model";
import { isCheckinState, type CheckinState } from "../checkin/checkin";
import { getDb } from "../db";
import {
  answerReactions, answers, circleMembers, dailyCheckins, entitlementGrants, growthSteps, journalEntries, pathAssessments, pushDevices, pushSends, relationshipRecords, userActivity, userPrefs, users, worldMoments,
} from "../db/schema";
import { PREMIUM_TRIAL } from "../billing/entitlements";
import { isPaidPlan } from "../billing/plans";
import { TRIAL_PUSH_WINDOW_MS } from "../push/trial";
import { getUserEntitlements } from "./entitlements";
import { apnsConfig, sendAlerts } from "../push/apns";
import { runPushJob, type PushRunResult, type PushStore } from "../push/job";
import { isDeviceToken } from "../push/reminder";
import { cleanPrefs, cleanTimeZone, localClock, type PushPrefs } from "../push/schedule";
import { gameInviteAlert, gameMovedAlert, joinedAlert, morningHour, sharedAlert, noteAlert, partnerAlert, partnerQuiet } from "../push/partner";

/*
 * Privacy rule for this file: the notification job reads only that something
 * happened and when (timestamps), the member's picked interest areas, and the
 * mood word of a recent check-in. It never selects a journal body, an AI
 * reflection, an answer's text, a check-in note or any other written content.
 * tests/push.test.ts checks this file for it.
 */

/** Turns notifications on for this phone (or refreshes its token and time zone). */
export async function savePushDevice(userId: string, token: unknown, timeZone?: unknown): Promise<boolean> {
  if (!isDeviceToken(token)) return false;
  const tz = cleanTimeZone(timeZone);
  await getDb().insert(pushDevices).values({ token, userId, timeZone: tz })
    .onConflictDoUpdate({ target: pushDevices.token, set: { userId, timeZone: tz, updatedAt: new Date() } });
  return true;
}

/** Keeps an already registered phone's time zone current (after travel); never registers one. */
export async function refreshPushTimeZone(userId: string, token: unknown, timeZone: unknown): Promise<void> {
  if (!isDeviceToken(token) || typeof timeZone !== "string") return;
  const tz = cleanTimeZone(timeZone);
  if (tz !== timeZone) return;
  await getDb().update(pushDevices).set({ timeZone: tz, updatedAt: new Date() })
    .where(and(eq(pushDevices.token, token), eq(pushDevices.userId, userId), ne(pushDevices.timeZone, tz)));
}

/** This phone's notification choices, or null when notifications are off on it. */
export async function getPushPrefs(userId: string, token: unknown): Promise<PushPrefs | null> {
  if (!isDeviceToken(token)) return null;
  const [row] = await getDb().select({
    remind: pushDevices.remind, remindHour: pushDevices.remindHour, thought: pushDevices.thought, thoughtHour: pushDevices.thoughtHour, personalize: pushDevices.personalize,
  }).from(pushDevices).where(and(eq(pushDevices.token, token), eq(pushDevices.userId, userId))).limit(1);
  return row ? cleanPrefs(row) : null;
}

/**
 * Changes which notifications this phone gets and when. Unknown values keep
 * what was saved. A kind already sent today is not sent again today, even if
 * the new hour is later (push_sends).
 */
export async function setPushPrefs(userId: string, token: unknown, patch: unknown): Promise<PushPrefs | null> {
  const current = await getPushPrefs(userId, token);
  if (!current || !isDeviceToken(token)) return null;
  const next = cleanPrefs(patch, current);
  await getDb().update(pushDevices).set({ ...next, updatedAt: new Date() })
    .where(and(eq(pushDevices.token, token), eq(pushDevices.userId, userId)));
  return next;
}

/**
 * "Send a test notification" in Settings: one alert to this phone only, if it
 * is registered to this member. Not logged in push_sends, so it never uses up
 * the day's real notifications. On failure, a short code says why.
 */
export async function sendTestPush(userId: string, token: unknown, alert: { title: string; body: string }): Promise<{ sent: boolean; code?: string }> {
  if (!isDeviceToken(token)) return { sent: false, code: "bad_token" };
  const config = apnsConfig();
  if (!config) return { sent: false, code: "apns_off" };
  const [row] = await getDb().select({ token: pushDevices.token }).from(pushDevices)
    .where(and(eq(pushDevices.token, token), eq(pushDevices.userId, userId))).limit(1);
  if (!row) return { sent: false, code: "no_device" };
  const [result] = await sendAlerts(config, [token], alert, { collapseId: "berripop-test", expiresAt: Math.floor(Date.now() / 1000) + 600 });
  // Apple's short reason (e.g. BadDeviceToken) helps to tell what is wrong; it names no one.
  return result?.ok ? { sent: true } : { sent: false, code: `${result?.status ?? 0}${result?.reason ? ` ${result.reason}` : ""}`.slice(0, 40) };
}

/**
 * Turns notifications off for this phone. The send log (push_sends) stays for
 * its few days, so switching off and on again cannot repeat today's ones.
 */
export async function removePushDevice(userId: string, token: unknown): Promise<boolean> {
  if (!isDeviceToken(token)) return false;
  await getDb().delete(pushDevices).where(and(eq(pushDevices.token, token), eq(pushDevices.userId, userId)));
  return true;
}

/**
 * A circle member shared an answer: tell the other members (their phones with
 * reminders on). Who answered already can read it; the rest are asked to answer
 * first, like in the app. At most one
 * such notification a day per member (push_sends "partner"), none at night.
 * Reads only who answered, names, locales and devices; never what was written.
 */
export async function pushPartnerAnswered(circleId: string, authorId: string, questionRef: string, now = new Date()): Promise<number> {
  const config = apnsConfig();
  if (!config) return 0;
  const db = getDb();
  const [members, answered, [author]] = await Promise.all([
    db.select({ userId: circleMembers.userId }).from(circleMembers).where(and(eq(circleMembers.circleId, circleId), ne(circleMembers.userId, authorId))),
    db.select({ userId: answers.userId }).from(answers).where(and(or(eq(answers.circleId, circleId), isNull(answers.circleId)), inArray(answers.userId, db.select({ id: circleMembers.userId }).from(circleMembers).where(eq(circleMembers.circleId, circleId))), eq(answers.questionRef, questionRef))),
    db.select({ name: users.displayName }).from(users).where(eq(users.id, authorId)).limit(1),
  ]);
  const done = new Set(answered.map(a => a.userId));
  const others = members.map(m => m.userId);
  if (!others.length) return 0;
  const devices = await db.select({ token: pushDevices.token, userId: pushDevices.userId, timeZone: pushDevices.timeZone, locale: userPrefs.locale })
    .from(pushDevices).leftJoin(userPrefs, eq(userPrefs.userId, pushDevices.userId))
    .where(and(inArray(pushDevices.userId, others), eq(pushDevices.remind, true)));
  let sent = 0;
  for (const userId of new Set(devices.map(d => d.userId))) {
    const mine = devices.filter(d => d.userId === userId);
    const { date, hour } = localClock(now, mine[0].timeZone);
    if (partnerQuiet(hour)) continue;
    const claimed = await db.insert(pushSends).values({ userId, kind: "partner", date }).onConflictDoNothing().returning({ userId: pushSends.userId });
    if (!claimed.length) continue;
    const results = await sendAlerts(config, mine.map(d => d.token), partnerAlert(mine[0].locale ?? "hu", author?.name ?? "", done.has(userId)), { collapseId: "berripop-partner", expiresAt: Math.floor(now.getTime() / 1000) + 6 * 3600 });
    if (results.some(r => r.ok)) sent++;
  }
  return sent;
}

/** Shared this long ago at most: from the start of the quiet hours to the end of the morning window. */
const OVERNIGHT_MS = 15 * 3600_000;

/**
 * Answers shared in the quiet hours: one alert in the morning, by the same rules
 * as pushPartnerAnswered (one a day per member, push_sends "partner"). Only if
 * it is still shared, both are still in that circle, and the member has not
 * reacted to it or answered since. Reads who and when; never what was written.
 */
export async function sendOvernightAnswers(now = new Date()): Promise<number> {
  const config = apnsConfig();
  if (!config) return 0;
  const db = getDb();
  const devices = (await db.select({ token: pushDevices.token, userId: pushDevices.userId, timeZone: pushDevices.timeZone, locale: userPrefs.locale })
    .from(pushDevices).leftJoin(userPrefs, eq(userPrefs.userId, pushDevices.userId)).where(eq(pushDevices.remind, true)))
    .filter(d => morningHour(localClock(now, d.timeZone).hour));
  if (!devices.length) return 0;
  const userIds = [...new Set(devices.map(d => d.userId))];
  const mine = await db.select({ circleId: circleMembers.circleId, userId: circleMembers.userId }).from(circleMembers).where(inArray(circleMembers.userId, userIds));
  if (!mine.length) return 0;
  const shared = await db.select({ id: answers.id, circleId: answers.circleId, authorId: answers.userId, questionRef: answers.questionRef, sharedAt: answers.sharedAt, name: users.displayName })
    .from(answers).innerJoin(circleMembers, and(eq(circleMembers.circleId, answers.circleId), eq(circleMembers.userId, answers.userId))).innerJoin(users, eq(users.id, answers.userId))
    .where(and(inArray(answers.circleId, [...new Set(mine.map(m => m.circleId))]), isNotNull(answers.sharedAt), gt(answers.sharedAt, new Date(now.getTime() - OVERNIGHT_MS))));
  if (!shared.length) return 0;
  const [answered, reacted] = await Promise.all([
    db.select({ userId: answers.userId, circleId: answers.circleId, questionRef: answers.questionRef, at: answers.createdAt }).from(answers)
      .where(and(inArray(answers.userId, userIds), inArray(answers.questionRef, [...new Set(shared.map(a => a.questionRef))]))),
    db.select({ userId: answerReactions.userId, answerId: answerReactions.answerId }).from(answerReactions).where(inArray(answerReactions.answerId, shared.map(a => a.id))),
  ]);
  // Whoever answered after it was shared has been in the app and saw it waiting.
  const seen = (userId: string, a: (typeof shared)[number]) => reacted.some(r => r.userId === userId && r.answerId === a.id)
    || answered.some(x => x.userId === userId && x.circleId === a.circleId && x.questionRef === a.questionRef && x.at > a.sharedAt!);
  let sent = 0;
  for (const userId of userIds) {
    const phones = devices.filter(d => d.userId === userId);
    const circles = new Set(mine.filter(m => m.userId === userId).map(m => m.circleId));
    const news = shared
      .filter(a => a.authorId !== userId && a.circleId && circles.has(a.circleId) && partnerQuiet(localClock(a.sharedAt!, phones[0].timeZone).hour) && !seen(userId, a))
      .sort((a, b) => b.sharedAt!.getTime() - a.sharedAt!.getTime())[0];
    if (!news) continue;
    const { date } = localClock(now, phones[0].timeZone);
    const claimed = await db.insert(pushSends).values({ userId, kind: "partner", date }).onConflictDoNothing().returning({ userId: pushSends.userId });
    if (!claimed.length) continue;
    const canRead = answered.some(a => a.userId === userId && a.questionRef === news.questionRef && (a.circleId === news.circleId || a.circleId === null));
    const results = await sendAlerts(config, phones.map(d => d.token), partnerAlert(phones[0].locale ?? "hu", news.name ?? "", canRead), { collapseId: "berripop-partner", expiresAt: Math.floor(now.getTime() / 1000) + 6 * 3600 });
    if (results.some(r => r.ok)) sent++;
  }
  return sent;
}

/**
 * A love note (or a reply) arrived: one alert to the reader's phones, with the
 * sender's name only, never the note. Not at night (it waits in the app).
 */
export async function pushNoteArrived(fromId: string, toId: string, reply: boolean, now = new Date()): Promise<number> {
  return pushFromMember(fromId, toId, (locale, name) => noteAlert(locale, name, reply), "berripop-note", now);
}

/** One alert from one member to another's phones with reminders on; nothing at night. */
async function pushFromMember(fromId: string, toId: string, alert: (locale: string, name: string) => { title: string; body: string }, collapseId: string, now: Date): Promise<number> {
  const config = apnsConfig();
  if (!config) return 0;
  const db = getDb();
  const [devices, [author]] = await Promise.all([
    db.select({ token: pushDevices.token, timeZone: pushDevices.timeZone, locale: userPrefs.locale })
      .from(pushDevices).leftJoin(userPrefs, eq(userPrefs.userId, pushDevices.userId))
      .where(and(eq(pushDevices.userId, toId), eq(pushDevices.remind, true))),
    db.select({ name: users.displayName }).from(users).where(eq(users.id, fromId)).limit(1),
  ]);
  if (!devices.length || partnerQuiet(localClock(now, devices[0].timeZone).hour)) return 0;
  const results = await sendAlerts(config, devices.map(d => d.token), alert(devices[0].locale ?? "hu", author?.name ?? ""), { collapseId, expiresAt: Math.floor(now.getTime() / 1000) + 12 * 3600, note: collapseId === "berripop-note" });
  return results.filter(r => r.ok).length;
}

/** The invited member joined: one alert to the inviter's phones, with the newcomer's name only. Not at night. */
export async function pushPartnerJoined(joinedId: string, ownerId: string, gifted: boolean, now = new Date()): Promise<number> {
  return pushFromMember(joinedId, ownerId, (locale, name) => joinedAlert(locale, name, gifted), "berripop-joined", now);
}

/** A paying member gave Premium to someone in their circle: one alert to that person. Not at night. */
export async function pushPremiumShared(ownerId: string, partnerId: string, now = new Date()): Promise<number> {
  return pushFromMember(ownerId, partnerId, sharedAlert, "berripop-shared", now);
}

/** Someone started a circle game: one alert to each invited player, with the host's name only. Not at night. */
export async function pushGameInvite(hostId: string, playerIds: string[], now = new Date()): Promise<number> {
  const sent = await Promise.all(playerIds.map(id => pushFromMember(hostId, id, gameInviteAlert, "berripop-game", now)));
  return sent.reduce((a, b) => a + b, 0);
}

/** Everyone voted: an alert to players who are not looking at the game. Never says how anyone voted. Not at night. */
export async function pushGameMoved(playerIds: string[], done: boolean, now = new Date()): Promise<number> {
  const sent = await Promise.all(playerIds.map(id => pushFromMember(id, id, locale => gameMovedAlert(locale, done), "berripop-game", now)));
  return sent.reduce((a, b) => a + b, 0);
}

/** A check-in this recent still says something about the member's mood this morning. */
const MOOD_MS = 36 * 3600_000;

/**
 * When each member last did something in the app: a daily question or step,
 * a check-in, a saved journal entry, a circle answer, a path step or a world
 * moment. Timestamps only, never content.
 */
export async function lastActivity(userIds: string[], since: Date): Promise<Map<string, Date>> {
  const db = getDb();
  const rows = (await Promise.all([
    db.select({ userId: userActivity.userId, at: max(userActivity.completedAt) }).from(userActivity)
      .where(and(inArray(userActivity.userId, userIds), gte(userActivity.completedAt, since))).groupBy(userActivity.userId),
    db.select({ userId: dailyCheckins.userId, at: max(dailyCheckins.updatedAt) }).from(dailyCheckins)
      .where(and(inArray(dailyCheckins.userId, userIds), gte(dailyCheckins.updatedAt, since))).groupBy(dailyCheckins.userId),
    db.select({ userId: journalEntries.userId, at: max(journalEntries.updatedAt) }).from(journalEntries)
      .where(and(inArray(journalEntries.userId, userIds), eq(journalEntries.status, "saved"), gte(journalEntries.updatedAt, since))).groupBy(journalEntries.userId),
    db.select({ userId: answers.userId, at: max(answers.updatedAt) }).from(answers)
      .where(and(inArray(answers.userId, userIds), gte(answers.updatedAt, since))).groupBy(answers.userId),
    db.select({ userId: growthSteps.userId, at: max(growthSteps.doneAt) }).from(growthSteps)
      .where(and(inArray(growthSteps.userId, userIds), gte(growthSteps.doneAt, since))).groupBy(growthSteps.userId),
    db.select({ userId: worldMoments.userId, at: max(worldMoments.createdAt) }).from(worldMoments)
      .where(and(inArray(worldMoments.userId, userIds), gte(worldMoments.createdAt, since))).groupBy(worldMoments.userId),
  ])).flat();
  const last = new Map<string, Date>();
  for (const r of rows) {
    if (!r.at) continue;
    const at = new Date(r.at);
    const prev = last.get(r.userId);
    if (!prev || at > prev) last.set(r.userId, at);
  }
  return last;
}

/**
 * The only inputs a personal thought may use: the interest areas picked in the
 * start questions (read inside the database, so the assessment's free-text
 * answers never leave it) and the mood word of a recent check-in.
 */
async function thoughtInputs(userIds: string[], now: Date): Promise<{ areas: Map<string, Area[]>; moods: Map<string, CheckinState> }> {
  const db = getDb();
  const [areaRows, moodRows] = await Promise.all([
    db.select({ userId: pathAssessments.userId, areas: sql<unknown>`${pathAssessments.answers} -> 'areas'`, area: sql<unknown>`${pathAssessments.answers} ->> 'area'` })
      .from(pathAssessments).where(inArray(pathAssessments.userId, userIds)),
    db.select({ userId: dailyCheckins.userId, state: dailyCheckins.state, at: dailyCheckins.updatedAt }).from(dailyCheckins)
      .where(and(inArray(dailyCheckins.userId, userIds), gte(dailyCheckins.updatedAt, new Date(now.getTime() - MOOD_MS)))),
  ]);
  const isArea = (v: unknown): v is Area => typeof v === "string" && (AREAS as readonly string[]).includes(v);
  const areas = new Map<string, Area[]>();
  for (const r of areaRows) {
    const list = Array.isArray(r.areas) ? r.areas.filter(isArea) : isArea(r.area) ? [r.area] : [];
    if (list.length) areas.set(r.userId, list);
  }
  const moods = new Map<string, CheckinState>();
  const latest = new Map<string, number>();
  for (const r of moodRows) {
    if (!isCheckinState(r.state)) continue;
    const at = new Date(r.at).getTime();
    if ((latest.get(r.userId) ?? 0) < at) { latest.set(r.userId, at); moods.set(r.userId, r.state); }
  }
  return { areas, moods };
}

/** The database side of the job (lib/push/job). */
const dbStore: PushStore = {
  async pruneSends(before) {
    await getDb().delete(pushSends).where(lt(pushSends.sentAt, before));
  },
  async devices() {
    return getDb().select({
      token: pushDevices.token, userId: pushDevices.userId, timeZone: pushDevices.timeZone,
      remind: pushDevices.remind, remindHour: pushDevices.remindHour, thought: pushDevices.thought, thoughtHour: pushDevices.thoughtHour,
      personalize: pushDevices.personalize, locale: userPrefs.locale,
    }).from(pushDevices).leftJoin(userPrefs, eq(userPrefs.userId, pushDevices.userId));
  },
  lastActivity,
  async sends(userIds) {
    // The email reminder shares the send log (lib/server/emailReminders) but is not a phone notification.
    return getDb().select({ userId: pushSends.userId, kind: pushSends.kind, date: pushSends.date, sentAt: pushSends.sentAt }).from(pushSends)
      .where(and(inArray(pushSends.userId, userIds), inArray(pushSends.kind, ["thought", "remind", "trial"]))) as Promise<{ userId: string; kind: "thought" | "remind" | "trial"; date: string; sentAt: Date }[]>;
  },
  thoughtInputs,
  async joinedAt(userIds) {
    // Only when the account was created: the second and third day's reminder.
    const rows = await getDb().select({ id: users.id, at: users.createdAt }).from(users).where(inArray(users.id, userIds));
    return new Map(rows.map(r => [r.id, r.at]));
  },
  async trialEnding(userIds, now) {
    // Only that a trial ends soon and that a test result exists (ids only), never the result itself.
    const rows = await getDb().selectDistinct({ userId: entitlementGrants.userId }).from(entitlementGrants)
      .innerJoin(relationshipRecords, and(eq(relationshipRecords.userId, entitlementGrants.userId), inArray(relationshipRecords.kind, ["love_language", "attachment"])))
      .where(and(inArray(entitlementGrants.userId, userIds), eq(entitlementGrants.kind, PREMIUM_TRIAL),
        sql`${entitlementGrants.endsAt} > ${now}`, sql`${entitlementGrants.endsAt} <= ${new Date(now.getTime() + TRIAL_PUSH_WINDOW_MS)}`));
    const out = new Set<string>();
    // A member who subscribed during the trial gets no offer.
    for (const { userId } of rows) if (!isPaidPlan((await getUserEntitlements(userId)).plan)) out.add(userId);
    return out;
  },
  async claim(userId, kind, date) {
    const rows = await getDb().insert(pushSends).values({ userId, kind, date }).onConflictDoNothing().returning({ userId: pushSends.userId });
    return rows.length > 0;
  },
  async release(userId, kind, date) {
    await getDb().delete(pushSends).where(and(eq(pushSends.userId, userId), eq(pushSends.kind, kind), eq(pushSends.date, date)));
  },
  async markReminded(tokens, date) {
    if (tokens.length) await getDb().update(pushDevices).set({ lastSentDate: date }).where(inArray(pushDevices.token, tokens));
  },
  async removeDevices(tokens) {
    if (tokens.length) await getDb().delete(pushDevices).where(inArray(pushDevices.token, tokens));
  },
};

/**
 * The hourly job (cron): see lib/push/job. Does nothing until APNs is
 * configured. Returns counts only; failures are logged as counts by status.
 */
export async function sendDuePushes(now = new Date()): Promise<PushRunResult> {
  const config = apnsConfig();
  if (!config) return { configured: false, thoughts: 0, reminders: 0, trials: 0, skippedActive: 0, removed: 0, failed: 0 };
  return runPushJob(dbStore, (tokens, alert, opts) => sendAlerts(config, tokens, alert, opts), now, (message, counts) => console.warn(message, counts));
}
