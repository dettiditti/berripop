/**
 * Where to go after sign-in: the `redirect_url` the page was opened with (an
 * invite, say), as a path on this site. Anything else, another site included,
 * gives the app's start. Clerk may write it as a full address, and may keep
 * it in the hash.
 */
export function returnPath(href: string): string {
  try {
    const here = new URL(href);
    const wanted = here.searchParams.get("redirect_url") ?? new URLSearchParams(here.hash.split("?")[1] ?? "").get("redirect_url");
    if (!wanted) return "/";
    const to = new URL(wanted, here.origin);
    if (to.origin !== here.origin || /^\/(sign-in|sign-up)(\/|$)/.test(to.pathname)) return "/";
    return to.pathname + to.search;
  } catch {
    return "/";
  }
}
