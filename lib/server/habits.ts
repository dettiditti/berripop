import "server-only";
import { and, asc, eq, inArray } from "drizzle-orm";
import { getDb } from "../db";
import { habitChecks, habits } from "../db/schema";
import { circleToday } from "../domain/rules";
import type { ActionResult, HabitDTO } from "../domain/types";
import { cleanHabitPicks, isHabitKey } from "../habits";
import { track } from "./analytics";
import { getUserEntitlements } from "./entitlements";
import { loadSnapshot } from "./snapshot";

/*
 * Daily habits (lib/habits). Only ever reads or writes the member's own rows.
 * Ticking a habit grants no XP or stars and records no activity, so streaks
 * are untouched. The Free limit is checked here, not only in the app.
 */

const fail = (error: Extract<ActionResult, { ok: false }>["error"]) => ({ ok: false as const, error });

/** Before the habits migration has run its tables do not exist (42P01): no habits. */
const missingTable = (err: unknown) => {
  const e = err as { code?: unknown; cause?: { code?: unknown } };
  return e?.code === "42P01" || e?.cause?.code === "42P01";
};

/** The member's active habits in order, with today's ticks. */
export async function loadHabits(userId: string, today = circleToday()): Promise<HabitDTO[]> {
  try {
    const db = getDb();
    const [rows, checks] = await Promise.all([
      db.select().from(habits).where(and(eq(habits.userId, userId), eq(habits.active, true))).orderBy(asc(habits.position), asc(habits.createdAt)),
      db.select({ habitId: habitChecks.habitId }).from(habitChecks).where(and(eq(habitChecks.userId, userId), eq(habitChecks.date, today))),
    ]);
    const done = new Set(checks.map(c => c.habitId));
    return rows.map(r => ({ id: r.id, key: isHabitKey(r.key) ? r.key : null, title: r.title, doneToday: done.has(r.id) }));
  } catch (err) {
    if (missingTable(err)) return [];
    throw err;
  }
}

/**
 * Replaces the member's active habits with `input` (ready-list keys and own
 * words). A habit kept keeps its id and past ticks; a removed one turns
 * inactive. Own words need Premium, and Free keeps at most FREE_HABITS.
 */
export async function saveHabits(userId: string, input: unknown): Promise<ActionResult> {
  const ent = await getUserEntitlements(userId);
  const premium = ent.tier !== "free";
  const picks = cleanHabitPicks(input, premium, ent.tier === "premium_plus");
  if (Array.isArray(input) && input.length > 0 && picks.length === 0) return fail("invalid");
  const db = getDb();
  const existing = await db.select().from(habits).where(eq(habits.userId, userId));
  const keep = new Set<string>();
  for (const [position, pick] of picks.entries()) {
    const match = existing.find(h => !keep.has(h.id) && ("key" in pick ? h.key === pick.key : !h.key && h.title === pick.title));
    if (match) {
      keep.add(match.id);
      await db.update(habits).set({ position, active: true }).where(and(eq(habits.id, match.id), eq(habits.userId, userId)));
    } else {
      const [row] = await db.insert(habits).values({ userId, position, key: "key" in pick ? pick.key : null, title: "key" in pick ? "" : pick.title }).returning({ id: habits.id });
      keep.add(row.id);
    }
  }
  const drop = existing.filter(h => h.active && !keep.has(h.id)).map(h => h.id);
  if (drop.length) await db.update(habits).set({ active: false }).where(and(eq(habits.userId, userId), inArray(habits.id, drop)));
  await track(userId, "habits_set", { context: String(picks.length) });
  return { ok: true, snapshot: await loadSnapshot(userId) };
}

/** Ticks (or unticks) one of the member's active habits for today. */
export async function checkHabit(userId: string, habitId: string, done: boolean, from?: string): Promise<ActionResult> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(habitId)) return fail("not_found");
  const db = getDb();
  const today = circleToday();
  const [habit] = await db.select().from(habits).where(and(eq(habits.id, habitId), eq(habits.userId, userId), eq(habits.active, true))).limit(1);
  if (!habit) return fail("not_found");
  if (done) {
    const added = await db.insert(habitChecks).values({ userId, habitId, date: today }).onConflictDoNothing().returning({ id: habitChecks.id });
    if (added.length) {
      await track(userId, "habit_checked", { context: from === "popup" ? "popup" : "card" });
      const list = await loadHabits(userId, today);
      if (list.length > 0 && list.every(h => h.doneToday)) await track(userId, "habits_all_done", { context: String(list.length) });
    }
  } else {
    await db.delete(habitChecks).where(and(eq(habitChecks.habitId, habitId), eq(habitChecks.userId, userId), eq(habitChecks.date, today)));
  }
  return { ok: true, snapshot: await loadSnapshot(userId) };
}
