import "server-only";
import { and, eq, isNull } from "drizzle-orm";
import { getDb } from "../db";
import { dailyCheckins, habitChecks, journalEntries, userActivity, users, userXpEvents, worldMoments } from "../db/schema";
import { bornOnFor, growthOf, type BerriGrowthDTO } from "../berriGrowth";
import { circleToday, dateOf } from "../domain/rules";

/**
 * Berri's stage, counted from the days the member looked after Berri: the
 * same dates as Berri's food and stars (lib/server/wardrobe: activity,
 * check-in and moment days), plus saved journal entries and ticked habits.
 * Those two only make Berri grow; food and stars are unchanged. Only dates
 * are read, never any content.
 */
export async function loadBerriGrowth(userId: string): Promise<BerriGrowthDTO> {
  const db = getDb();
  const [[me], activity, xp, checkins, moments, journal, habits] = await Promise.all([
    db.select({ createdAt: users.createdAt, bornOn: users.berriBornOn }).from(users).where(eq(users.id, userId)).limit(1),
    db.selectDistinct({ date: userActivity.date }).from(userActivity).where(eq(userActivity.userId, userId)),
    db.selectDistinct({ date: userXpEvents.date }).from(userXpEvents).where(eq(userXpEvents.userId, userId)),
    db.selectDistinct({ date: dailyCheckins.date }).from(dailyCheckins).where(eq(dailyCheckins.userId, userId)),
    db.selectDistinct({ date: worldMoments.date }).from(worldMoments).where(eq(worldMoments.userId, userId)),
    db.selectDistinct({ date: journalEntries.entryDate }).from(journalEntries).where(and(eq(journalEntries.userId, userId), eq(journalEntries.status, "saved"))),
    db.selectDistinct({ date: habitChecks.date }).from(habitChecks).where(eq(habitChecks.userId, userId)),
  ]);
  const createdOn = me ? dateOf(me.createdAt.toISOString()) : circleToday();
  const fedDates = [...activity, ...xp, ...checkins, ...moments, ...journal, ...habits].map(r => r.date);
  return growthOf({ fedDates, createdOn, bornOn: me?.bornOn ?? null });
}

/**
 * The one-time choice of a member from before growing up: keep today's Berri,
 * or raise Berri from a seed. Stored only if not chosen before, so it cannot
 * be made twice (another device, a double tap).
 */
export async function chooseBerriGrowth(userId: string, choice: "keep" | "restart"): Promise<boolean> {
  const db = getDb();
  const [me] = await db.select({ createdAt: users.createdAt, bornOn: users.berriBornOn }).from(users).where(eq(users.id, userId)).limit(1);
  if (!me || me.bornOn !== null) return false;
  const bornOn = bornOnFor(choice, dateOf(me.createdAt.toISOString()), circleToday());
  const done = await db.update(users).set({ berriBornOn: bornOn }).where(and(eq(users.id, userId), isNull(users.berriBornOn))).returning({ id: users.id });
  return done.length > 0;
}
