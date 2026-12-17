import { NextResponse } from "next/server";
import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { LANDING_LOCALE_HEADER, LOCALE_COOKIE } from "@/lib/i18n/config";

// Attaches the Clerk session to every request. Each server action still checks
// sign-in (and circle membership) itself, so data never relies on the matcher.
// Account pages that only make sense signed in are protected here as well:
// signed-out visitors are sent to the sign-in page.
// Public pages, the legal ones included, stay open to everyone.
export const SIGNED_IN_ONLY = ["/settings(.*)"];
const isSignedInOnly = createRouteMatcher(SIGNED_IN_ONLY);

export default clerkMiddleware(async (auth, req) => {
  // berripop.com/en: the English landing page at its own address (for search
  // engines and shared links). It is the same page as /, rendered in English:
  // the language cookie is set on this request and remembered for later visits.
  // Signed-in members have no landing page, so they go to the app.
  if (req.nextUrl.pathname === "/en") {
    if ((await auth()).userId) return NextResponse.redirect(new URL("/", req.url));
    req.cookies.set(LOCALE_COOKIE, "en");
    const headers = new Headers(req.headers);
    headers.set(LANDING_LOCALE_HEADER, "en");
    const res = NextResponse.rewrite(new URL("/", req.url), { request: { headers } });
    res.cookies.set(LOCALE_COOKIE, "en", { path: "/", maxAge: 31536000, sameSite: "lax" });
    return res;
  }
  if (!isSignedInOnly(req)) return;
  const { userId } = await auth();
  if (userId) return;
  const signIn = new URL("/sign-in", req.url);
  signIn.searchParams.set("redirect_url", req.nextUrl.pathname);
  return NextResponse.redirect(signIn);
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
