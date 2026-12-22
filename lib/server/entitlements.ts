import "server-only";
import { and, eq, inArray, sql } from "drizzle-orm";
import { getDb } from "../db";
import { appleSubscriptions, circleMembers, entitlementGrants, growthGoals, premiumShares, subscriptions, users } from "../db/schema";
import { canShare, withShare } from "../billing/share";
import { combinedEntitlements, type AppleRow } from "../billing/apple";
import { allowance, COUPLE_GIFT, PREMIUM_TRIAL, testPremiumIds, withGift, withTestPremium, type Entitlements, type TrialGrant } from "../billing/entitlements";
import { aiPeriodResets, type QuotaKey } from "../billing/plans";
import { poolPeriod, poolsFor, type ReserveResult } from "../billing/quota";
import { quotaUsage, releaseQuota, reserveQuota, settleQuota } from "./quota";

/**
 * The single place that decides what a user may do. Reads only trusted,
 * server-side subscription state. UI checks are convenience; these are authority.
 */
export async function getUserEntitlements(userId: string): Promise<Entitlements> {
  const own = await ownEntitlements(userId);
  return own.plan === "free" ? withShare(own, await sharedFrom(userId)) : own;
}

/**
 * The display name of a partner whose live subscription covers this member, or
 * null. Checked on every read: the payer still pays and both are in the circle.
 */
async function sharedFrom(userId: string): Promise<string | null> {
  try {
    const db = getDb();
    const rows = await db.select({ ownerId: premiumShares.ownerId, circleId: premiumShares.circleId, name: users.displayName }).from(premiumShares)
      .innerJoin(users, eq(users.id, premiumShares.ownerId))
      .innerJoin(circleMembers, and(eq(circleMembers.circleId, premiumShares.circleId), eq(circleMembers.userId, premiumShares.ownerId)))
      .where(and(eq(premiumShares.partnerId, userId), eq(premiumShares.active, true)));
    if (!rows.length) return null;
    const mine = new Set((await db.select({ id: circleMembers.circleId }).from(circleMembers).where(eq(circleMembers.userId, userId))).map(m => m.id));
    for (const r of rows) if (mine.has(r.circleId) && canShare(await ownEntitlements(r.ownerId))) return r.name ?? "";
    return null;
  } catch (err) {
    if (missingTable(err)) return null;
    throw err;
  }
}

/** What the member has by themselves (subscription, trial, gift), without a partner's: for billing, and for sharing it on. */
export async function ownEntitlements(userId: string): Promise<Entitlements> {
  const [[row], apple, grants] = await Promise.all([
    getDb().select().from(subscriptions).where(eq(subscriptions.userId, userId)).limit(1),
    appleRows(userId),
    grantsOf(userId),
  ]);
  const now = new Date();
  const ent = withGift(combinedEntitlements(row ?? null, apple, now, grants.trial), grants.gift, now);
  return withTestPremium(ent, testPremiumIds(process.env.PREMIUM_TEST_USER_IDS).has(userId));
}

/** Before a migration has run its table does not exist (42P01): treated as empty. */
const missingTable = (err: unknown) => {
  const e = err as { code?: unknown; cause?: { code?: unknown } };
  return e?.code === "42P01" || e?.cause?.code === "42P01";
};

/** The member's 4-day trial and couple gift, if they ever had one; none before the entitlement_grants migration has run. */
async function grantsOf(userId: string): Promise<{ trial: TrialGrant | null; gift: TrialGrant | null }> {
  try {
    const rows = await getDb().select({ kind: entitlementGrants.kind, startedAt: entitlementGrants.startedAt, endsAt: entitlementGrants.endsAt }).from(entitlementGrants)
      .where(and(eq(entitlementGrants.userId, userId), inArray(entitlementGrants.kind, [PREMIUM_TRIAL, COUPLE_GIFT])));
    const of = (kind: string) => rows.find(r => r.kind === kind) ?? null;
    return { trial: of(PREMIUM_TRIAL), gift: of(COUPLE_GIFT) };
  } catch (err) {
    if (missingTable(err)) return { trial: null, gift: null };
    throw err;
  }
}

/** The member's App Store subscriptions; none before the apple_subscriptions migration has run. */
async function appleRows(userId: string): Promise<AppleRow[]> {
  try {
    return await getDb().select({
      planId: appleSubscriptions.planId, interval: appleSubscriptions.interval, status: appleSubscriptions.status,
      expiresAt: appleSubscriptions.expiresAt, autoRenew: appleSubscriptions.autoRenew,
    }).from(appleSubscriptions).where(eq(appleSubscriptions.userId, userId));
  } catch (err) {
    if (missingTable(err)) return [];
    throw err;
  }
}

export async function canCreateGrowthGoal(userId: string): Promise<boolean> {
  const ent = await getUserEntitlements(userId);
  const active = await getDb().select({ id: growthGoals.id }).from(growthGoals).where(and(eq(growthGoals.userId, userId), eq(growthGoals.status, "active")));
  return active.length < ent.limits.activeGoals;
}

export async function canOwnAnotherCircle(userId: string): Promise<boolean> {
  const ent = await getUserEntitlements(userId);
  const owned = await getDb().select({ id: circleMembers.circleId }).from(circleMembers).where(and(eq(circleMembers.userId, userId), eq(circleMembers.role, "owner")));
  return owned.length < ent.limits.ownedCircles;
}

export async function canAccessWeeklySummary(userId: string): Promise<boolean> {
  return (await getUserEntitlements(userId)).limits.weeklySummary;
}

/**
 * The AI allowances (PLAN_QUOTAS in lib/billing/plans.ts): "assist" (follow-up
 * questions, weekly summary), "journal" (journal reflections, check-ins,
 * Gondolatboncoló patterns), "assessment" (My Path, goal journeys),
 * "thought" (Gondolatboncoló sessions, see lib/server/thought.ts) and
 * "relationship" (Kapcsolati világ, see lib/server/relationship.ts).
 */
export type AiBucket = Exclude<QuotaKey, "thought">;

export async function getAiUsage(userId: string, now = new Date(), bucket: AiBucket = "assist") {
  const ent = await getUserEntitlements(userId);
  const u = await quotaUsage(userId, ent.tier, bucket, now);
  return { ...allowance(u.used, u.limit), resets: u.resets ?? aiPeriodResets(now) };
}

/**
 * Reserves one use of the member's allowance for their current tier.
 * Concurrent requests can never push usage past the limit (one transaction
 * per member, see lib/billing/quota.ts). Pass an idempotency key to make a
 * repeated request "duplicate" instead of a second charge.
 */
export async function reserveAi(userId: string, bucket: QuotaKey, opts: { idempotencyKey?: string; now?: Date } = {}): Promise<ReserveResult> {
  const ent = await getUserEntitlements(userId);
  return reserveQuota(userId, ent.tier, bucket, opts);
}

/** For scripts and simple callers: reserves one use without a key; false when used up. */
export async function consumeAiAllowance(userId: string, now = new Date(), bucket: AiBucket = "assist"): Promise<boolean> {
  return (await reserveAi(userId, bucket, { now })).ok;
}

/** For scripts: gives back the newest use of this allowance in its current windows. */
export async function refundAiAllowance(userId: string, now = new Date(), bucket: AiBucket = "assist"): Promise<void> {
  const ent = await getUserEntitlements(userId);
  const periods = poolsFor(ent.tier, bucket).map(p => poolPeriod(p, now));
  await getDb().execute(sql`
    delete from quota_uses where id = (
      select id from quota_uses where user_id = ${userId} and quota = ${bucket} and period in (${sql.join(periods.map(p => sql`${p}`), sql`, `)})
      order by created_at desc limit 1)`);
}

export { releaseQuota, settleQuota };

export async function canAccessWeeklyJournal(userId: string): Promise<boolean> {
  return (await getUserEntitlements(userId)).limits.weeklyJournal;
}
