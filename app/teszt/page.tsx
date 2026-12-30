import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import MiniTest from "@/components/landing/MiniTest";
import { defaultLocale, isLocale, LOCALE_COOKIE } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isIphone, isNativeApp } from "@/lib/native";

export async function generateMetadata(): Promise<Metadata> {
  const stored = (await cookies()).get(LOCALE_COOKIE)?.value;
  const m = getDictionary(isLocale(stored) ? stored : defaultLocale).miniTest;
  return { title: m.metaTitle, description: m.metaDescription, openGraph: { title: m.metaTitle, description: m.metaDescription }, alternates: { canonical: "/teszt" } };
}

/**
 * The bio-link page for TikTok and other social visitors (berripop.com/teszt?src=tiktok):
 * a six-statement taste of the attachment test, a first direction right away, and the
 * full result after a free sign-up, where the six answers carry over.
 */
export default async function MiniTestPage() {
  const ua = (await headers()).get("user-agent");
  return <MiniTest inApp={isNativeApp(ua)} iphone={isIphone(ua)} />;
}
