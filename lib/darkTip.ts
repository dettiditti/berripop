/*
 * "Dark theme is here": shown once per device on Today (see DarkTip). Only a
 * flag in this browser's storage, nothing goes to the server.
 */
const KEY = "berripop-dark-tip-seen";

export function darkTipDue(): boolean {
  try {
    return localStorage.getItem(KEY) === null;
  } catch {
    return false; // storage blocked: better never than every time
  }
}

export function darkTipSeen() {
  try {
    localStorage.setItem(KEY, "1");
  } catch {
    // nothing to keep
  }
}
