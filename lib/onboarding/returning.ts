/**
 * Whether someone already had an account in this phone app: then a signed-out
 * start opens the sign-in page straight away instead of Berri's first hello.
 * Only a yes/no on this phone, never who it was. "Back" on the sign-in page
 * still reaches the hello, so the page opens by itself once per app start.
 */
const KEY = "berripop.returning";
const SHOWN = "berripop.returning.shown";

export function rememberMember() {
  try { window.localStorage.setItem(KEY, "1"); } catch { /* the hello is shown, which also has sign-in */ }
}

/** The account was deleted here: the next start is a first start again. */
export function forgetMember() {
  try { window.localStorage.removeItem(KEY); } catch { /* nothing kept */ }
}

/** True once per app start for a phone that had an account. */
export function goesToSignIn(): boolean {
  try {
    if (window.localStorage.getItem(KEY) !== "1" || window.sessionStorage.getItem(SHOWN)) return false;
    window.sessionStorage.setItem(SHOWN, "1");
    return true;
  } catch {
    return false;
  }
}
