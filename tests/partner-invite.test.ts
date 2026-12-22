import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { combinedEntitlements } from "@/lib/billing/apple";
import { coupleGiftFrom, GIFT_DAYS, withGift } from "@/lib/billing/entitlements";
import { partnerAskDue } from "@/lib/partnerAsk";
import { joinedAlert } from "@/lib/push/partner";

const DAY = 24 * 3600_000;
const now = new Date("2026-12-22T10:00:00Z");
const at = (days: number) => new Date(now.getTime() + days * DAY);
const free = combinedEntitlements(null, [], now);
const paid = combinedEntitlements({ status: "active", planId: "premium", interval: "month", currentPeriodEnd: null, cancelAtPeriodEnd: false }, [], now);

describe("couple gift", () => {
  it("gives a Free member the trial's limits for 3 days and leaves the trial unused", () => {
    const gift = coupleGiftFrom(free, now)!;
    expect(gift.endsAt.getTime() - now.getTime()).toBe(GIFT_DAYS * DAY);
    expect(withGift(free, gift, now)).toMatchObject({ plan: "free", tier: "trial", gift: gift.endsAt.toISOString(), trial: { status: "available" } });
  });

  it("ends by itself", () => {
    const gift = coupleGiftFrom(free, now)!;
    expect(withGift(free, gift, gift.endsAt)).toMatchObject({ tier: "free", gift: null });
  });

  it("is added after a running trial", () => {
    const onTrial = combinedEntitlements(null, [], now, { startedAt: at(-2), endsAt: at(2) });
    expect(coupleGiftFrom(onTrial, now)).toEqual({ startedAt: at(2), endsAt: at(5) });
  });

  it("is not given to a paying member and never lowers a paid plan", () => {
    expect(coupleGiftFrom(paid, now)).toBeNull();
    expect(withGift(paid, { startedAt: now, endsAt: at(3) }, now)).toMatchObject({ tier: "premium", gift: null });
  });
});

describe("partner invite", () => {
  it("is offered after a step, only to members who are alone", () => {
    expect(partnerAskDue({ didSomething: false, circleSize: 0 })).toBe(false);
    expect(partnerAskDue({ didSomething: true, circleSize: 0 })).toBe(true);
    expect(partnerAskDue({ didSomething: true, circleSize: 1 })).toBe(true);
    expect(partnerAskDue({ didSomething: true, circleSize: 2 })).toBe(false);
  });

  it("mentions the gift in the notification only when the inviter got one", () => {
    expect(joinedAlert("hu", "Bence", true).body).toContain("Premium");
    expect(joinedAlert("hu", "Bence", false).body).not.toContain("Premium");
    expect(joinedAlert("en", "", false).title).toContain("Someone");
  });

  it("shows only the owner's display name to someone signed out", () => {
    const src = readFileSync("lib/server/service.ts", "utf8");
    const fn = src.slice(src.indexOf("export async function inviteFrom"), src.indexOf("export async function previewInvite"));
    expect(fn).toContain("select({ name: users.displayName })");
    expect(fn).not.toMatch(/select\(\)|circles\.name|users\.id \}/);
  });
});
