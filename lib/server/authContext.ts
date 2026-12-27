import { cookies, headers } from "next/headers";
import { embeddedAuthAppearance, inAppAuthAppearance } from "../auth-appearance";
import { defaultLocale, isLocale, LOCALE_COOKIE } from "../i18n/config";
import { getDictionary } from "../i18n/dictionaries";
import { inAppBrowser } from "../inAppBrowser";
import { isNativeApp } from "../native";

/** What the sign-in and sign-up pages adjust to: the Berripop app, another app's built-in browser, and the language. */
export async function authContext() {
  const ua = (await headers()).get("user-agent");
  const stored = (await cookies()).get(LOCALE_COOKIE)?.value;
  const inApp = isNativeApp(ua);
  const browser = inApp ? null : inAppBrowser(ua);
  return {
    inApp, browser,
    appearance: inApp ? inAppAuthAppearance : browser ? embeddedAuthAppearance : undefined,
    auth: getDictionary(isLocale(stored) ? stored : defaultLocale).auth,
  };
}
