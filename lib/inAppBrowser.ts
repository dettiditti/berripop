/*
 * The browser built into another app: a link tapped in TikTok, Instagram or
 * Facebook opens there, not in Safari or Chrome. Google refuses sign-in in such
 * embedded browsers, so the sign-in and sign-up pages put the email form first
 * and explain how to open the page elsewhere (lib/auth-appearance, AuthPage).
 * Read from the user agent, so it only ever changes presentation.
 */
export type InAppBrowser = "tiktok" | "instagram" | "facebook";

const PATTERNS: [InAppBrowser, RegExp][] = [
  ["tiktok", /musical_ly|bytedancewebview|bytelocale|\btrill|\btiktok/i],
  ["instagram", /\binstagram\b/i],
  ["facebook", /\bFBAN\b|\bFBAV\b|\bFB_IAB\b/],
];

export const inAppBrowser = (userAgent: string | null | undefined): InAppBrowser | null =>
  (userAgent && PATTERNS.find(([, re]) => re.test(userAgent))?.[0]) || null;
