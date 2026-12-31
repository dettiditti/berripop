import type { Metadata, Viewport } from "next";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import KozosApp from "@/components/KozosApp";
import Welcome from "@/components/Welcome";
import { defaultLocale, isLocale, LANDING_LOCALE_HEADER, LOCALE_COOKIE } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { APP_HOME, APP_STORE_ID, APP_STORE_URL, isNativeApp } from "@/lib/native";
import { priceFor } from "@/lib/billing/plans";
import { relationshipEnabled } from "@/lib/server/relationship";
import { thoughtEnabled } from "@/lib/server/thought";

/**
 * The landing page has two addresses: / (Hungarian, also the default for
 * crawlers) and /en (English; middleware.ts rewrites it here). Each names the
 * other with hreflang, so search engines index both languages. A visitor who
 * chose English earlier still sees / in English (from the language cookie),
 * but its canonical address stays the Hungarian one.
 */
export async function generateMetadata(): Promise<Metadata> {
  const atEn = (await headers()).get(LANDING_LOCALE_HEADER) === "en";
  const stored = (await cookies()).get(LOCALE_COOKIE)?.value;
  const locale = atEn ? "en" : isLocale(stored) ? stored : defaultLocale;
  const d = getDictionary(locale);
  const path = atEn ? "/en" : "/";
  return {
    title: d.meta.title,
    description: d.meta.description,
    alternates: { canonical: path, languages: { hu: "/", en: "/en", "x-default": "/" } },
    openGraph: {
      type: "website",
      url: path,
      siteName: "Berripop",
      title: d.meta.title,
      description: d.meta.description,
      locale: locale === "hu" ? "hu_HU" : "en_GB",
      alternateLocale: [locale === "hu" ? "en_GB" : "hu_HU"],
    },
    twitter: { card: "summary_large_image", title: d.meta.title, description: d.meta.description },
    // Safari on iPhone shows its own "Open in the app / Get" banner for the App Store app.
    itunes: { appId: APP_STORE_ID },
  };
}

/** The landing page is always dark: the browser bar on phones matches it (the app keeps its cream). */
export async function generateViewport(): Promise<Viewport> {
  const { userId } = await auth();
  return userId ? {} : { themeColor: "#16121f" };
}

/** What search engines read about Berripop: the iPhone app, the web app, and who makes them. */
function structuredData(locale: "hu" | "en") {
  const d = getDictionary(locale);
  const free = { "@type": "Offer", price: 0, priceCurrency: "HUF" };
  const site = "https://www.berripop.com";
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Organization", "@id": `${site}/#org`, name: "Berripop", url: site, logo: `${site}/icon.svg` },
      { "@type": "WebSite", "@id": `${site}/#site`, name: "Berripop", url: site, inLanguage: ["hu", "en"], publisher: { "@id": `${site}/#org` } },
      {
        "@type": "MobileApplication",
        name: "Berripop",
        description: d.meta.description,
        operatingSystem: "iOS 15.0+",
        applicationCategory: "HealthApplication",
        installUrl: APP_STORE_URL,
        offers: free,
        publisher: { "@id": `${site}/#org` },
      },
      {
        "@type": "WebApplication",
        name: "Berripop",
        url: site,
        description: d.meta.description,
        browserRequirements: "Requires a modern web browser",
        applicationCategory: "HealthApplication",
        offers: [free, { "@type": "Offer", price: priceFor("premium", "month")!.amount, priceCurrency: "HUF", description: "Premium, monthly" }],
        publisher: { "@id": `${site}/#org` },
      },
    ],
  };
}

/**
 * Signed-out visitors get the landing page rendered on the server (readable
 * without JavaScript and by search engines); signed-in members get the app.
 * Inside the phone app there is no marketing page: signed-out visitors (for
 * example right after signing out) go to the app's own welcome instead.
 */
export default async function HomePage() {
  const { userId } = await auth();
  if (!userId && isNativeApp((await headers()).get("user-agent"))) redirect(APP_HOME);
  if (userId) return <KozosApp relationshipEnabled={relationshipEnabled()} />;
  const atEn = (await headers()).get(LANDING_LOCALE_HEADER) === "en";
  const stored = (await cookies()).get(LOCALE_COOKIE)?.value;
  const locale = atEn ? "en" : isLocale(stored) ? stored : defaultLocale;
  return (
    <>
      {/* "<" escaped so text in the JSON can never close the script tag. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData(locale)).replace(/</g, "\\u003c") }} />
      <Welcome thoughtEnabled={thoughtEnabled()} now={Date.now()} />
    </>
  );
}
