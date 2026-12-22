import "server-only";
import { and, eq, inArray, lte, ne, or } from "drizzle-orm";
import { getDb } from "../db";
import { circleMembers, premiumShares, users } from "../db/schema";
import { canShare, nextPickAt, SHARE_CHANGE_DAYS } from "../billing/share";
import { track } from "./analytics";
import { ownEntitlements } from "./entitlements";
import { pushPremiumShared } from "./push";

export type ShareState = {
  /** Who has Premium from this member now. */
  partner: { id: string; name: string } | null;
  /** Everyone in this member's circles who could be picked. */
  people: { id: string; name: string }[];
  /** While this is set, only `keepFor` can be picked (a different person from this time on). */
  changeableAt: string | null;
  keepFor: string | null;
};
export type ShareResult = { ok: true; state: ShareState } | { ok: false; error: "not_paying" | "not_member" | "too_soon" };

/** Everyone who shares a circle with the member, with one circle they share. */
async function circlePeople(userId: string) {
  const db = getDb();
  const mine = await db.select({ id: circleMembers.circleId }).from(circleMembers).where(eq(circleMembers.userId, userId));
  if (!mine.length) return [];
  const rows = await db.select({ id: users.id, name: users.displayName, circleId: circleMembers.circleId }).from(circleMembers)
    .innerJoin(users, eq(users.id, circleMembers.userId))
    .where(and(inArray(circleMembers.circleId, mine.map(m => m.id)), ne(circleMembers.userId, userId)))
    .orderBy(circleMembers.joinedAt);
  return rows.filter((r, i) => rows.findIndex(x => x.id === r.id) === i).map(r => ({ ...r, name: r.name ?? "" }));
}

async function shareRow(ownerId: string) {
  const [row] = await getDb().select().from(premiumShares).where(eq(premiumShares.ownerId, ownerId)).limit(1);
  return row ?? null;
}

/** The payer's view; null for a member without a plan of their own. */
export async function shareState(userId: string, now = new Date()): Promise<ShareState | null> {
  if (!canShare(await ownEntitlements(userId))) return null;
  const [row, people] = await Promise.all([shareRow(userId), circlePeople(userId)]);
  const inCircle = row ? await sharesCircle(userId, row.partnerId, row.circleId) : false;
  const partner = row?.active && inCircle ? people.find(p => p.id === row.partnerId) ?? null : null;
  const at = nextPickAt(row, null, now);
  return {
    partner: partner && { id: partner.id, name: partner.name },
    people: people.map(({ id, name }) => ({ id, name })),
    changeableAt: at?.toISOString() ?? null,
    keepFor: at && row ? row.partnerId : null,
  };
}

async function sharesCircle(a: string, b: string, circleId: string) {
  const rows = await getDb().select({ id: circleMembers.userId }).from(circleMembers)
    .where(and(eq(circleMembers.circleId, circleId), inArray(circleMembers.userId, [a, b])));
  return rows.length === 2;
}

/** Gives Premium to one person from the member's circles, or takes it back (null). */
export async function setShare(userId: string, partnerId: unknown, now = new Date()): Promise<ShareResult> {
  const db = getDb();
  if (partnerId === null) {
    // Allowed without a live plan too: taking it back must always work.
    await db.update(premiumShares).set({ active: false }).where(eq(premiumShares.ownerId, userId));
  } else {
    if (!canShare(await ownEntitlements(userId))) return { ok: false, error: "not_paying" };
    const person = (await circlePeople(userId)).find(p => p.id === partnerId);
    if (!person) return { ok: false, error: "not_member" };
    const before = await shareRow(userId);
    if (nextPickAt(before, person.id, now)) return { ok: false, error: "too_soon" };
    const same = before?.partnerId === person.id;
    const values = { partnerId: person.id, circleId: person.circleId, active: true, assignedAt: same ? before.assignedAt : now };
    // The rule is repeated in the write, so two parallel picks cannot both pass.
    const oldest = new Date(now.getTime() - SHARE_CHANGE_DAYS * 24 * 60 * 60 * 1000);
    const [saved] = await db.insert(premiumShares).values({ ownerId: userId, ...values })
      .onConflictDoUpdate({ target: premiumShares.ownerId, set: values, setWhere: or(eq(premiumShares.partnerId, person.id), lte(premiumShares.assignedAt, oldest)) })
      .returning({ id: premiumShares.ownerId });
    if (!saved) return { ok: false, error: "too_soon" };
    if (!same) {
      await track(userId, "premium_shared", {});
      await pushPremiumShared(userId, person.id).catch(() => 0);
    }
  }
  const state = await shareState(userId, now);
  return state ? { ok: true, state } : { ok: false, error: "not_paying" };
}

/** For the data export: the member's own side of each share, without the other person's data beyond their name. */
export async function exportShares(userId: string) {
  try {
    const db = getDb();
    const [given, received] = await Promise.all([
      db.select({ to: users.displayName, active: premiumShares.active, assignedAt: premiumShares.assignedAt }).from(premiumShares).innerJoin(users, eq(users.id, premiumShares.partnerId)).where(eq(premiumShares.ownerId, userId)),
      db.select({ from: users.displayName, active: premiumShares.active, assignedAt: premiumShares.assignedAt }).from(premiumShares).innerJoin(users, eq(users.id, premiumShares.ownerId)).where(eq(premiumShares.partnerId, userId)),
    ]);
    return { given, received };
  } catch (err) {
    const e = err as { code?: unknown; cause?: { code?: unknown } };
    if (e?.code === "42P01" || e?.cause?.code === "42P01") return { given: [], received: [] };
    throw err;
  }
}
