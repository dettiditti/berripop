import type { MetadataRoute } from "next";

/** /sitemap.xml: the public pages, for search engines. */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://www.berripop.com";
  const landing = { hu: `${base}/`, en: `${base}/en` };
  return [
    // The landing page in both languages, each naming the other (hreflang).
    { url: `${base}/`, changeFrequency: "weekly", priority: 1, alternates: { languages: landing } },
    { url: `${base}/en`, changeFrequency: "weekly", priority: 0.9, alternates: { languages: landing } },
    // The free one-minute attachment test: open without an account.
    { url: `${base}/teszt`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/pricing`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/privacy`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/terms`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/cookies`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${base}/contact`, changeFrequency: "yearly", priority: 0.3 },
  ];
}
