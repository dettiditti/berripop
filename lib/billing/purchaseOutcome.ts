/**
 * How an App Store purchase in the iPhone app ended, as one analytics context
 * (event apple_purchase_result). Only the outcome is recorded, never the
 * transaction itself.
 */

export type AppleOutcome =
  /** Apple sold it and our server stored the subscription. */
  | "stored"
  /** Apple sold it but it was a test purchase (Xcode), checked and not stored. */
  | "test_only"
  /** The transaction belongs to another Berripop account. */
  | "wrong_account"
  /** Apple sold it, but our server did not accept or could not be reached. */
  | "not_recorded"
  /** The member closed Apple's sheet. */
  | "cancelled"
  /** Waiting for approval (Ask to Buy, a bank check). */
  | "pending"
  /** StoreKit gave no clear answer. */
  | "unknown"
  /** The purchase call itself failed (the bridge or StoreKit threw). */
  | "error";

export const APPLE_OUTCOMES: readonly AppleOutcome[] = ["stored", "test_only", "wrong_account", "not_recorded", "cancelled", "pending", "unknown", "error"];

/** What the server said about the reported transactions (see reportTransactions). */
export type ReportSummary = { stored: number; testOnly: number; wrongAccount: boolean };

/** The outcome of one purchase from StoreKit's status and, when it was bought, the server's answer. */
export function appleOutcome(status: "purchased" | "cancelled" | "pending" | "unknown", report?: ReportSummary): AppleOutcome {
  if (status !== "purchased") return status;
  if (!report) return "not_recorded";
  if (report.wrongAccount) return "wrong_account";
  if (report.stored > 0) return "stored";
  if (report.testOnly > 0) return "test_only";
  return "not_recorded";
}

/** Why the App Store list could not be shown (event apple_store_unavailable). */
export type StoreUnavailable = "no_bridge" | "signed_out" | "load_failed" | "no_products";
export const STORE_UNAVAILABLE: readonly StoreUnavailable[] = ["no_bridge", "signed_out", "load_failed", "no_products"];
