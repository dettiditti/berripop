import "server-only";
import { and, eq, inArray } from "drizzle-orm";
import { getDb } from "../db";
import { circleDetails, circleMembers, pushDevices, pushSends, userCounters, userPrefs } from "../db/schema";
import { FREE_DATES, isCircleKind, isCounterDay, MAX_DATE_TITLE, maxDates, MAX_KIND_LABEL, roundDay, sharedSince, type CircleDetails, type CounterDate, type RoundDay } from "../circle/details";
import { parseLook } from "../circle/look";
import { dateOf } from "../domain/rules";
import { apnsConfig, sendAlerts } from "../push/apns";
import { roundAlert, roundHour } from "../push/partner";
import { localClock } from "../push/schedule";
import { track } from "./analytics";
import { getUserEntitlements } from "./entitlements";
import { roleIn } from "./membership";

const missingTable = (err: unknown) => {
  const e = err as { code?: unknown; cause?: { code?: unknown } } | null;
  return e?.code === "42P01" || e?.cause?.code === "42P01";
};

const EMPTY: CircleDetails = { kind: null, label: null, dates: [] };

/** Undefined until the circle_details table exists, so the app works the same before the migration. */
export async function loadCircleDetails(circleId: string): Promise<CircleDetails | undefined> {
  try {
    const [row] = await getDb().select().from(circleDetails).where(eq(circleDetails.circleId, circleId)).limit(1);
    return row ? { kind: isCircleKind(row.kind) ? row.kind : null, label: row.kind === "other" ? row.label : null, dates: Array.isArray(row.dates) ? row.dates : [] } : EMPTY;
  } catch (err) {
    if (missingTable(err)) return undefined;
    throw err;
  }
}

/** The member's own counters; undefined until the table exists. */
export async function loadOwnCounters(userId: string): Promise<CounterDate[] | undefined> {
  try {
    const [row] = await getDb().select().from(userCounters).where(eq(userCounters.userId, userId)).limit(1);
    return row && Array.isArray(row.dates) ? row.dates : [];
  } catch (err) {
    if (missingTable(err)) return undefined;
    throw err;
  }
}

const clean = (v: unknown, max: number) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ").slice(0, max).trim() : "");

export type CounterPatch = { addDate?: { title?: unknown; date?: unknown }; removeDate?: unknown; /** Premium: a counter's background and Berri. */ look?: { id?: unknown; bg?: unknown; berri?: unknown } };
export type DetailsPatch = CounterPatch & { kind?: unknown; /** Only with the kind "other". */ label?: unknown };
export type DetailsError = "not_member" | "invalid" | "premium";

/** The list with one counter added, removed or given a new look; null when the patch has neither. Beyond the first one it is Premium. */
async function changed(userId: string, now: CounterDate[], patch: CounterPatch): Promise<CounterDate[] | "invalid" | "premium" | null> {
  if (patch.addDate) {
    const title = clean(patch.addDate.title, MAX_DATE_TITLE);
    const date = patch.addDate.date;
    if (!title || !isCounterDay(date)) return "invalid";
    if (now.length >= FREE_DATES) {
      const { tier } = await getUserEntitlements(userId);
      if (tier === "free") return "premium";
      if (now.length >= maxDates(tier)) return "invalid";
    }
    return [...now, { id: crypto.randomUUID(), title, date }];
  }
  if (patch.look) {
    const { id } = patch.look;
    const look = parseLook(patch.look);
    if (!look || !now.some(d => d.id === id)) return "invalid";
    if ((await getUserEntitlements(userId)).tier === "free") return "premium";
    return now.map(d => (d.id === id ? { ...d, look } : d));
  }
  return typeof patch.removeDate === "string" ? now.filter(d => d.id !== patch.removeDate) : null;
}

/** Any member may change what the circle is and counts. Null when saved. */
export async function saveCircleDetails(userId: string, circleId: string, patch: DetailsPatch): Promise<DetailsError | null> {
  if (!(await roleIn(userId, circleId))) return "not_member";
  const now = await loadCircleDetails(circleId);
  if (!now) return "invalid";
  const next: Partial<CircleDetails> = {};
  if (patch.kind !== undefined) {
    if (patch.kind !== null && !isCircleKind(patch.kind)) return "invalid";
    next.kind = patch.kind;
    next.label = patch.kind === "other" ? clean(patch.label, MAX_KIND_LABEL) || null : null;
  }
  const dates = await changed(userId, now.dates, patch);
  if (typeof dates === "string") return dates;
  if (dates) next.dates = dates;
  if (!Object.keys(next).length) return "invalid";
  await getDb().insert(circleDetails).values({ circleId, ...next }).onConflictDoUpdate({ target: circleDetails.circleId, set: { ...next, updatedAt: new Date() } });
  // Which kind only; never a date, a title or their own words.
  if (next.kind) await track(userId, "circle_kind_set", { context: next.kind });
  if (patch.addDate) await track(userId, "counter_added", { context: "circle" });
  return null;
}

/** Adds or removes a counter of the member's own. Null when saved. */
export async function saveOwnCounter(userId: string, patch: CounterPatch): Promise<"invalid" | "premium" | null> {
  const now = await loadOwnCounters(userId);
  if (!now) return "invalid";
  const dates = await changed(userId, now, patch);
  if (typeof dates === "string") return dates;
  if (!dates) return "invalid";
  await getDb().insert(userCounters).values({ userId, dates }).onConflictDoUpdate({ target: userCounters.userId, set: { dates, updatedAt: new Date() } });
  if (patch.addDate) await track(userId, "counter_added", { context: "own" });
  return null;
}

/**
 * On a counter's round day (100 days, an anniversary, the awaited day itself)
 * one alert in the morning to every member it belongs to whose phone has
 * reminders on. Once a day per member (push_sends "round"). The alert has a
 * number at most, never a counter's name.
 */
export async function sendRoundDays(now = new Date()): Promise<number> {
  const config = apnsConfig();
  if (!config) return 0;
  const db = getDb();
  const devices = (await db.select({ token: pushDevices.token, userId: pushDevices.userId, timeZone: pushDevices.timeZone, locale: userPrefs.locale })
    .from(pushDevices).leftJoin(userPrefs, eq(userPrefs.userId, pushDevices.userId)).where(eq(pushDevices.remind, true)))
    .filter(d => roundHour(localClock(now, d.timeZone).hour));
  if (!devices.length) return 0;
  const userIds = [...new Set(devices.map(d => d.userId))];
  const none = (err: unknown) => { if (missingTable(err)) return []; throw err; };
  const [memberships, own] = await Promise.all([
    db.select({ circleId: circleMembers.circleId, userId: circleMembers.userId }).from(circleMembers).where(inArray(circleMembers.userId, userIds)),
    db.select({ userId: userCounters.userId, dates: userCounters.dates }).from(userCounters).where(inArray(userCounters.userId, userIds)).catch(none),
  ]);
  const ids = [...new Set(memberships.map(m => m.circleId))];
  const [joined, details] = ids.length ? await Promise.all([
    db.select({ circleId: circleMembers.circleId, at: circleMembers.joinedAt }).from(circleMembers).where(inArray(circleMembers.circleId, ids)),
    db.select({ circleId: circleDetails.circleId, dates: circleDetails.dates }).from(circleDetails).where(inArray(circleDetails.circleId, ids)).catch(none),
  ]) : [[], []];
  let sent = 0;
  for (const userId of userIds) {
    const mine = devices.filter(d => d.userId === userId);
    const { date } = localClock(now, mine[0].timeZone);
    const circles = memberships.filter(m => m.userId === userId).map(m => m.circleId);
    const first = (dates: readonly CounterDate[] | null | undefined): RoundDay | null => {
      for (const x of Array.isArray(dates) ? dates : []) { const r = roundDay(x.date, date); if (r) return r; }
      return null;
    };
    const ofCircle = first(circles.flatMap(id => details.find(x => x.circleId === id)?.dates ?? []));
    const ofOwn = ofCircle ? null : first(own.find(x => x.userId === userId)?.dates);
    const shared = ofCircle || ofOwn ? null : circles
      .map(id => sharedSince(joined.filter(j => j.circleId === id).map(j => dateOf(j.at.toISOString()))))
      .map(day => (day ? roundDay(day, date) : null)).find(r => r && r.unit !== "today") ?? null;
    const round = ofCircle ?? ofOwn ?? shared;
    if (!round) continue;
    const claimed = await db.insert(pushSends).values({ userId, kind: "round", date }).onConflictDoNothing().returning({ userId: pushSends.userId });
    if (!claimed.length) continue;
    const alert = roundAlert(mine[0].locale ?? "hu", round, ofCircle ? "circle" : ofOwn ? "own" : "shared");
    const results = await sendAlerts(config, mine.map(d => d.token), alert, { collapseId: "berripop-round", expiresAt: Math.floor(now.getTime() / 1000) + 8 * 3600 });
    if (results.some(r => r.ok)) sent++;
    else await db.delete(pushSends).where(and(eq(pushSends.userId, userId), eq(pushSends.kind, "round"), eq(pushSends.date, date)));
  }
  return sent;
}
