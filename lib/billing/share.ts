import type { Entitlements } from "./entitlements";
import { isPaidPlan, PLAN_LIMITS } from "./plans";

/*
 * One subscription for two (pure rules; storage in lib/server/share.ts): a
 * paying member picks one person from a circle they share, who then has full
 * Premium with their own allowances. It lasts while the payer pays and both
 * are in that circle. Nothing about the payer's billing is passed on.
 */

/** A different person can be picked this long after the last pick, so one subscription is not passed around. */
export const SHARE_CHANGE_DAYS = 30;

/** The status of a member whose Premium comes from their partner's subscription (never a Stripe or Apple status). */
export const SHARED_STATUS = "shared";
export const isShared = (ent: Pick<Entitlements, "status">) => ent.status === SHARED_STATUS;

/** Whether this member's own access can be shared: a plan of their own, not one they were given. */
export const canShare = (ent: Pick<Entitlements, "plan" | "status">) => isPaidPlan(ent.plan) && !isShared(ent);

/** Premium from a partner: only lifts a member who has no plan of their own. No billing source, so it never blocks deletion or a purchase. */
export function withShare(ent: Entitlements, from: string | null): Entitlements {
  if (from === null || ent.plan !== "free") return ent;
  return { ...ent, plan: "premium", tier: "premium", status: SHARED_STATUS, limits: PLAN_LIMITS.premium, source: null, gift: null, sharedFrom: from };
}

/** When a different person may be picked: null = now. The same person can always be given it again. */
export function nextPickAt(last: { partnerId: string; assignedAt: Date } | null, partnerId: string | null, now: Date): Date | null {
  if (!last || last.partnerId === partnerId) return null;
  const at = new Date(last.assignedAt.getTime() + SHARE_CHANGE_DAYS * 24 * 60 * 60 * 1000);
  return at.getTime() > now.getTime() ? at : null;
}
