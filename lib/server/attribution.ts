import "server-only";
import { and, eq } from "drizzle-orm";
import { HEARD_FROM_DAYS, isSource, type Source } from "../attribution";
import { getDb } from "../db";
import { funnelEvents, users } from "../db/schema";
import { track } from "./analytics";

/*
 * Where members come from (lib/attribution.ts). Both are kept as funnel events
 * with a source name as context: no table change, nothing personal.
 */

async function hasEvent(userId: string, event: "signup_ref" | "heard_from"): Promise<boolean> {
  const rows = await getDb().select({ id: funnelEvents.id }).from(funnelEvents)
    .where(and(eq(funnelEvents.userId, userId), eq(funnelEvents.event, event))).limit(1);
  return rows.length > 0;
}

/** The link tag this browser arrived with, once per member (later calls are ignored). */
export async function recordSignupRef(userId: string, src: unknown): Promise<void> {
  if (!isSource(src) || (await hasEvent(userId, "signup_ref"))) return;
  await track(userId, "signup_ref", { context: src });
}

/** Ask "Honnan hallottál rólunk?" only in an account's first days, and only until answered or skipped. */
export async function shouldAskHeardFrom(userId: string, now = new Date()): Promise<boolean> {
  const [u] = await getDb().select({ createdAt: users.createdAt }).from(users).where(eq(users.id, userId)).limit(1);
  if (!u || now.getTime() - u.createdAt.getTime() > HEARD_FROM_DAYS * 24 * 60 * 60 * 1000) return false;
  return !(await hasEvent(userId, "heard_from"));
}

/** The member's answer, or "skipped". Once per member. */
export async function recordHeardFrom(userId: string, answer: Source | "skipped"): Promise<boolean> {
  if (!(isSource(answer) || answer === "skipped")) return false;
  if (await hasEvent(userId, "heard_from")) return true;
  await track(userId, "heard_from", { context: answer });
  return true;
}
