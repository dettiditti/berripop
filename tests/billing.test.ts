import { describe, expect, it } from "vitest";
import { allowance, entitlementsFrom, testPremiumIds, withTestPremium, type SubscriptionRecord } from "../lib/billing/entitlements";
import { aiPeriodKey, aiPeriodResets, isPaidPlan, isUnlimited, NEW_PRICES_FROM, PLAN_LIMITS, planForLookupKey, PRICES, priceFor, stripeAmount } from "../lib/billing/plans";

const sub = (over: Partial<SubscriptionRecord>): SubscriptionRecord => ({
  status: "active", planId: "premium", interval: "month", currentPeriodEnd: new Date("2026-11-25T00:00:00Z"), cancelAtPeriodEnd: false, ...over,
});

describe("plan configuration", () => {
  it("has a monthly and an annual HUF price", () => {
    expect(PRICES.monthly).toMatchObject({ interval: "month", amount: 3490, currency: "HUF" });
    expect(PRICES.annual).toMatchObject({ interval: "year", amount: 24990, currency: "HUF" });
    expect(PRICES.plus_monthly).toMatchObject({ interval: "month", amount: 4490 });
    expect(PRICES.plus_annual).toMatchObject({ interval: "year", amount: 34990 });
    expect(priceFor("premium", "month", NEW_PRICES_FROM)).toBe(PRICES.monthly);
    expect(priceFor("premium", "year", NEW_PRICES_FROM)).toBe(PRICES.annual);
  });
  it("sells Premium Plus at 4490 HUF a month or 34990 HUF a year", () => {
    expect(PRICES.plus_monthly).toMatchObject({ plan: "premium_plus", interval: "month", amount: 4490, currency: "HUF" });
    expect(PRICES.plus_annual).toMatchObject({ plan: "premium_plus", interval: "year", amount: 34990, currency: "HUF" });
    expect(priceFor("premium_plus", "month", NEW_PRICES_FROM)).toBe(PRICES.plus_monthly);
    expect(priceFor("premium_plus", "year", NEW_PRICES_FROM)).toBe(PRICES.plus_annual);
    expect(stripeAmount(PRICES.plus_monthly)).toBe(449000);
    expect(stripeAmount(PRICES.plus_annual)).toBe(3499000);
  });
  it("maps every lookup key to exactly one plan, and unknown prices to none", () => {
    const keys = Object.values(PRICES).map(p => p.lookupKey);
    expect(new Set(keys).size).toBe(keys.length);
    expect(planForLookupKey("kozos_premium_monthly_huf_3490")).toBe("premium");
    expect(planForLookupKey("kozos_premium_annual_huf_24990")).toBe("premium");
    expect(planForLookupKey("kozos_premium_plus_monthly_huf_4490")).toBe("premium_plus");
    expect(planForLookupKey("kozos_premium_plus_annual_huf_34990")).toBe("premium_plus");
    // Earlier prices keep granting their plan.
    expect(planForLookupKey("kozos_premium_monthly_huf_2490")).toBe("premium");
    expect(planForLookupKey("kozos_premium_annual_huf_19990")).toBe("premium");
    // Earlier prices still grant their plan (subscriptions started at the old price).
    expect(planForLookupKey("kozos_premium_monthly_huf")).toBe("premium");
    expect(planForLookupKey("kozos_premium_annual_huf")).toBe("premium");
    expect(planForLookupKey("toString")).toBeNull();
    expect(planForLookupKey("kozos_premium_plus_monthly_huf")).toBe("premium_plus");
    expect(planForLookupKey("kozos_premium_plus_annual_huf")).toBe("premium_plus");
    expect(planForLookupKey("someone_elses_price")).toBeNull();
    expect(planForLookupKey(null)).toBeNull();
    expect(isPaidPlan("free")).toBe(false);
    expect(isPaidPlan("premium_plus")).toBe(true);
  });
  it("uses distinct lookup keys and Stripe's two-decimal HUF amounts", () => {
    expect(PRICES.monthly.lookupKey).not.toBe(PRICES.annual.lookupKey);
    expect(stripeAmount(PRICES.monthly)).toBe(349000);
    expect(stripeAmount(PRICES.annual)).toBe(2499000);
  });
  it("gives Premium strictly more than Free", () => {
    expect(PLAN_LIMITS.premium.activeGoals).toBeGreaterThan(PLAN_LIMITS.free.activeGoals);
    expect(PLAN_LIMITS.premium.aiPerPeriod).toBeGreaterThan(PLAN_LIMITS.free.aiPerPeriod);
    expect(PLAN_LIMITS.free.weeklySummary).toBe(false);
    expect(PLAN_LIMITS.premium.weeklySummary).toBe(true);
  });
  it("makes Premium Plus unlimited, with a JSON-safe number and the monthly cost cap still on", () => {
    const p = PLAN_LIMITS.premium, plus = PLAN_LIMITS.premium_plus;
    for (const k of ["activeGoals", "aiPerPeriod", "ownedCircles", "journalAiPerPeriod", "assessmentAiPerPeriod"] as const) {
      expect(plus[k]).toBeGreaterThanOrEqual(p[k]);
      expect(isUnlimited(plus[k])).toBe(true);
      expect(isUnlimited(p[k])).toBe(false);
      expect(JSON.parse(JSON.stringify(plus))[k]).toBe(plus[k]);
    }
    expect(isUnlimited(plus.thoughtSessions) && isUnlimited(plus.thoughtTurnsPerSession)).toBe(true);
    expect(plus.aiMonthlyCostCapMicroUsd).toBe(4_000_000);
    expect(plus.aiPerPeriod).toBeGreaterThan(p.aiPerPeriod);
    expect(plus.journalAiPerPeriod).toBeGreaterThan(p.journalAiPerPeriod);
  });
});

describe("entitlements from subscription status", () => {
  it("no subscription is Free", () => {
    expect(entitlementsFrom(null)).toMatchObject({ plan: "free", status: "none", paymentIssue: false, ended: false });
  });
  it.each(["active", "trialing"])("%s is Premium", status => {
    expect(entitlementsFrom(sub({ status })).plan).toBe("premium");
  });
  it("past_due keeps Premium during retries but flags a payment issue", () => {
    expect(entitlementsFrom(sub({ status: "past_due" }))).toMatchObject({ plan: "premium", paymentIssue: true });
  });
  it.each(["canceled", "unpaid", "incomplete_expired"])("%s ends Premium", status => {
    expect(entitlementsFrom(sub({ status }))).toMatchObject({ plan: "free", ended: true });
  });
  it.each(["incomplete", "paused"])("%s is not Premium", status => {
    expect(entitlementsFrom(sub({ status })).plan).toBe("free");
  });
  it("cancel at period end stays Premium until the period ends", () => {
    const e = entitlementsFrom(sub({ cancelAtPeriodEnd: true }));
    expect(e).toMatchObject({ plan: "premium", cancelAtPeriodEnd: true });
    expect(e.currentPeriodEnd).toBe("2026-11-25T00:00:00.000Z");
  });
  it("an active subscription to another product is not Premium", () => {
    expect(entitlementsFrom(sub({ planId: "free" })).plan).toBe("free");
  });
  it("an active Premium Plus subscription is Premium Plus, with its own limits", () => {
    const e = entitlementsFrom(sub({ planId: "premium_plus" }));
    expect(e).toMatchObject({ plan: "premium_plus", cancelAtPeriodEnd: false });
    expect(e.limits).toEqual(PLAN_LIMITS.premium_plus);
  });
  it.each(["canceled", "unpaid", "incomplete_expired"])("%s ends Premium Plus too", status => {
    expect(entitlementsFrom(sub({ planId: "premium_plus", status }))).toMatchObject({ plan: "free", ended: true });
  });
  it("past_due keeps Premium Plus with a payment warning", () => {
    expect(entitlementsFrom(sub({ planId: "premium_plus", status: "past_due" }))).toMatchObject({ plan: "premium_plus", paymentIssue: true });
  });
  it("an unknown stored plan id grants nothing", () => {
    expect(entitlementsFrom(sub({ planId: "gold" })).plan).toBe("free");
  });
  it("limits follow the plan", () => {
    expect(entitlementsFrom(null).limits).toEqual(PLAN_LIMITS.free);
    expect(entitlementsFrom(sub({})).limits).toEqual(PLAN_LIMITS.premium);
  });
});

describe("AI allowance", () => {
  it("reports remaining and reached", () => {
    expect(allowance(3, 5)).toEqual({ used: 3, limit: 5, remaining: 2, reached: false });
    expect(allowance(5, 5).reached).toBe(true);
    expect(allowance(7, 5).remaining).toBe(0);
  });
  it("resets weekly on Monday (Budapest)", () => {
    // Wednesday 2026-10-28 → week starts Monday 2026-10-26, resets 2026-11-02.
    const wed = new Date("2026-10-28T10:00:00Z");
    expect(aiPeriodKey(wed)).toBe("2026-10-26");
    expect(aiPeriodResets(wed)).toBe("2026-11-02");
    // Sunday late evening still belongs to the same week.
    expect(aiPeriodKey(new Date("2026-11-01T20:00:00Z"))).toBe("2026-10-26");
  });
});

describe("test accounts (PREMIUM_TEST_USER_IDS)", () => {
  it("parses a comma list, ignoring spaces and empties", () => {
    expect([...testPremiumIds(" user_a, ,user_b ")]).toEqual(["user_a", "user_b"]);
    expect(testPremiumIds(undefined).size).toBe(0);
  });

  it("lifts only a Free member to Premium, with no billing source; others unchanged", () => {
    const free = entitlementsFrom(null);
    const lifted = withTestPremium(free, true);
    expect(lifted).toMatchObject({ plan: "premium", tier: "premium", source: null, status: "test" });
    expect(lifted.limits).toEqual(PLAN_LIMITS.premium);
    expect(withTestPremium(free, false)).toBe(free);
    const plus = entitlementsFrom({ status: "active", planId: "premium_plus", interval: "month", currentPeriodEnd: null, cancelAtPeriodEnd: false });
    expect(withTestPremium(plus, true)).toBe(plus);
  });
});

describe("the price change at midnight, 1 January 2027 (Budapest)", () => {
  const sold = (now: number) => (["premium", "premium_plus"] as const).flatMap(p => (["month", "year"] as const).map(i => priceFor(p, i, now)!));
  it("sells the earlier prices until then and the new ones from then", () => {
    expect(new Date(NEW_PRICES_FROM).toISOString()).toBe("2026-12-31T23:00:00.000Z");
    expect(sold(NEW_PRICES_FROM - 1).map(p => p.amount)).toEqual([2490, 19990, 3990, 31990]);
    expect(sold(NEW_PRICES_FROM).map(p => p.amount)).toEqual([3490, 24990, 4490, 34990]);
  });
  it("every price sold before or after grants its plan", () => {
    for (const p of [...sold(NEW_PRICES_FROM - 1), ...sold(NEW_PRICES_FROM)]) expect(planForLookupKey(p.lookupKey)).toBe(p.plan);
  });
});
