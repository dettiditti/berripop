import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { deletionBlock } from "@/lib/account/policy";
import { combinedEntitlements } from "@/lib/billing/apple";
import { canShare, nextPickAt, SHARE_CHANGE_DAYS, withShare } from "@/lib/billing/share";
import { withGift } from "@/lib/billing/entitlements";
import { PLAN_LIMITS } from "@/lib/billing/plans";
import { sharedAlert } from "@/lib/push/partner";

const DAY = 24 * 3600_000;
const now = new Date("2026-12-22T10:00:00Z");
const at = (days: number) => new Date(now.getTime() + days * DAY);
const free = combinedEntitlements(null, [], now);
const paid = (planId: string, status = "active") => combinedEntitlements({ status, planId, interval: "month", currentPeriodEnd: null, cancelAtPeriodEnd: false }, [], now);

describe("one subscription for two", () => {
  it("gives the partner full Premium with their own limits, also during a trial or gift", () => {
    expect(withShare(free, "Bence")).toMatchObject({ plan: "premium", tier: "premium", status: "shared", source: null, sharedFrom: "Bence", limits: PLAN_LIMITS.premium });
    const gifted = withGift(free, { startedAt: now, endsAt: at(3) }, now);
    expect(withShare(gifted, "Bence")).toMatchObject({ tier: "premium", gift: null });
  });

  it("changes nothing without a payer, or for a member with their own plan", () => {
    expect(withShare(free, null)).toBe(free);
    expect(withShare(paid("premium_plus"), "Bence").plan).toBe("premium_plus");
  });

  it("only a plan of one's own can be shared: no chains, no free, trial or ended plans", () => {
    expect(canShare(paid("premium"))).toBe(true);
    expect(canShare(paid("premium_plus"))).toBe(true);
    expect(canShare(withShare(free, "Bence"))).toBe(false);
    expect(canShare(free)).toBe(false);
    expect(canShare(withGift(free, { startedAt: now, endsAt: at(3) }, now))).toBe(false);
    expect(canShare(paid("premium", "canceled"))).toBe(false);
  });

  it("never blocks the partner's account deletion", () => {
    expect(deletionBlock(withShare(free, "Bence"))).toBeNull();
    expect(deletionBlock(paid("premium"))).toBe("active_subscription");
  });

  it("a different person only after 30 days, the same one any time", () => {
    const last = { partnerId: "a", assignedAt: at(-10) };
    expect(nextPickAt(null, "b", now)).toBeNull();
    expect(nextPickAt(last, "a", now)).toBeNull();
    expect(nextPickAt(last, "b", now)).toEqual(at(SHARE_CHANGE_DAYS - 10));
    expect(nextPickAt({ partnerId: "a", assignedAt: at(-30) }, "b", now)).toBeNull();
  });

  it("billing decides from the member's own subscription only", () => {
    for (const f of ["lib/server/billing.ts", "lib/server/account.ts"]) expect(readFileSync(f, "utf8")).not.toContain("getUserEntitlements");
  });

  it("inside the app the invite button opens the invite, a link to the same page would do nothing", () => {
    for (const f of ["components/screens/ProfileScreen.tsx", "components/screens/HomeScreen.tsx"]) {
      expect(readFileSync(f, "utf8")).toMatch(/<(SubscriptionCard|PremiumShare) [^>]*onInvite=\{onInvite\}/);
    }
    expect(readFileSync("components/billing/SubscriptionCard.tsx", "utf8")).toContain("<PremiumShare notify={notify} onInvite={onInvite} />");
  });

  it("the notification names the payer only", () => {
    expect(sharedAlert("hu", "Bence").title).toBe("Bence Premiumot adott neked 💜");
    expect(sharedAlert("en", "").title).toContain("Your partner");
  });
});
