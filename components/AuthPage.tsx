import type { ReactNode } from "react";
import Link from "next/link";
import { cookies, headers } from "next/headers";
import { ArrowLeft, Check } from "lucide-react";
import { defaultLocale, isLocale, LOCALE_COOKIE } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { APP_HOME, isNativeApp } from "@/lib/native";
import type { InAppBrowser } from "@/lib/inAppBrowser";
import BerriWave from "./berripop/BerriWave";

/**
 * Two-column page for Clerk's sign-in and sign-up forms. Clerk renders the
 * actual methods (email, and Google only when it is enabled in the dashboard).
 * In another app's built-in browser a tip says how to get to Google sign-in.
 */
export default async function AuthPage({ browser, children }: { browser?: InAppBrowser | null; children: ReactNode }) {
  const stored = (await cookies()).get(LOCALE_COOKIE)?.value;
  const dict = getDictionary(isLocale(stored) ? stored : defaultLocale);
  const a = dict.auth;
  const legalLinks = dict.account.legal;
  // In the phone app "back" returns to the app's welcome, not the marketing page.
  const home = isNativeApp((await headers()).get("user-agent")) ? APP_HOME : "/";
  return (
    <main className="auth-page">
      <aside className="auth-panel">
        <Link className="auth-brand" href={home}>
          <BerriWave size={44} />
          <span>berripop</span>
        </Link>
        <div className="auth-panel-copy">
          <span className="auth-eyebrow">{a.panelEyebrow}</span>
          <h1>{a.panelTitle}</h1>
          <ul>{a.panelPoints.map(p => <li key={p}><Check size={18} strokeWidth={3} aria-hidden /> {p}</li>)}</ul>
        </div>
        <div className="auth-panel-art" aria-hidden><BerriWave size={180} /></div>
      </aside>
      <section className="auth-form">
        <Link className="auth-back" href={home}><ArrowLeft size={16} aria-hidden /> {a.backHome}</Link>
        {children}
        {browser && <p className="auth-browser-tip"><b>{a.browserTip.title}</b> {a.browserTip.body}</p>}
        <nav className="auth-legal" aria-label={dict.landing.footer.legal}>
          <Link href="/privacy">{legalLinks.privacy}</Link>
          <Link href="/terms">{legalLinks.terms}</Link>
          <Link href="/cookies">{legalLinks.cookies}</Link>
          <Link href="/contact">{legalLinks.contact}</Link>
        </nav>
      </section>
    </main>
  );
}
