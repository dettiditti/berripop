import { describe, expect, it } from "vitest";
import { readReviewState, REVIEW_URL, reviewAskDue, reviewDismissed, reviewDone } from "../lib/reviewAsk";

const week = ["2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11", "2026-12-12", "2026-12-13", "2026-12-14"];
const base = { inApp: true, activeDates: week, doneToday: true, today: "2026-12-14", state: {} };

describe("App Store review card", () => {
  it("links to the write-a-review page", () => {
    expect(REVIEW_URL).toMatch(/^https:\/\/apps\.apple\.com\/app\/berripop\/id\d+\?action=write-review$/);
  });

  it("asks after seven active days, once something is done today, in the iPhone app only", () => {
    expect(reviewAskDue(base)).toBe(true);
    expect(reviewAskDue({ ...base, inApp: false })).toBe(false);
    expect(reviewAskDue({ ...base, doneToday: false })).toBe(false);
    expect(reviewAskDue({ ...base, activeDates: week.slice(1) })).toBe(false);
  });

  it("never again after the link was tapped", () => {
    expect(reviewAskDue({ ...base, state: reviewDone({}, "2026-12-14") })).toBe(false);
    expect(reviewAskDue({ ...base, today: "2027-06-01", state: reviewDone({}, "2026-12-14") })).toBe(false);
  });

  it("waits 30 days after Most nem, and stops after the second", () => {
    const once = reviewDismissed({}, "2026-12-14");
    expect(reviewAskDue({ ...base, today: "2027-01-12", state: once })).toBe(false);
    expect(reviewAskDue({ ...base, today: "2027-01-13", state: once })).toBe(true);
    const twice = reviewDismissed(once, "2027-01-13");
    expect(reviewAskDue({ ...base, today: "2027-06-01", state: twice })).toBe(false);
  });

  it("reads a broken saved state as empty", () => {
    expect(readReviewState("{oops")).toEqual({});
    expect(readReviewState(null)).toEqual({});
    expect(readReviewState('{"dismissals":1,"last":"2026-12-14"}')).toEqual({ dismissals: 1, last: "2026-12-14" });
  });
});
