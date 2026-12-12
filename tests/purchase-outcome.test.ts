import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { APPLE_OUTCOMES, appleOutcome, STORE_UNAVAILABLE } from "../lib/billing/purchaseOutcome";
import { isTrackContext } from "../lib/server/analytics";

describe("App Store purchase outcome", () => {
  it("passes StoreKit's own answers through", () => {
    expect(appleOutcome("cancelled")).toBe("cancelled");
    expect(appleOutcome("pending")).toBe("pending");
    expect(appleOutcome("unknown")).toBe("unknown");
  });

  it("reads the server's answer for a bought plan", () => {
    expect(appleOutcome("purchased", { stored: 1, testOnly: 0, wrongAccount: false })).toBe("stored");
    expect(appleOutcome("purchased", { stored: 0, testOnly: 1, wrongAccount: false })).toBe("test_only");
    expect(appleOutcome("purchased", { stored: 0, testOnly: 0, wrongAccount: true })).toBe("wrong_account");
    // Apple sold it but the server took nothing (refused or unreachable): the case to look into.
    expect(appleOutcome("purchased", { stored: 0, testOnly: 0, wrongAccount: false })).toBe("not_recorded");
    expect(appleOutcome("purchased")).toBe("not_recorded");
  });

  it("only records contexts analytics accepts", () => {
    for (const c of [...APPLE_OUTCOMES, ...STORE_UNAVAILABLE, "invalid", "unknown_product"]) expect(isTrackContext(c), c).toBe(true);
  });
});
