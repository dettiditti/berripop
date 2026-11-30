import { intlTag, type Locale } from "../i18n/config";

/** How long before its end the trial's last-day offer shows on Today. */
export const TRIAL_ENDING_WINDOW_MS = 24 * 60 * 60 * 1000;

/**
 * When a running trial ends, worded for the offer ("Kedd 01:04-kor" /
 * "Tuesday at 01:04"), or null outside its last 24 hours.
 */
export function trialEndingWhen(endsAt: string | null, now: number, locale: Locale): string | null {
  if (!endsAt) return null;
  const end = new Date(endsAt);
  const left = end.getTime() - now;
  if (!(left > 0 && left <= TRIAL_ENDING_WINDOW_MS)) return null;
  const weekday = end.toLocaleDateString(intlTag[locale], { weekday: "long" });
  const time = end.toLocaleTimeString(intlTag[locale], { hour: "2-digit", minute: "2-digit" });
  return locale === "hu" ? `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)} ${time}-kor` : `${weekday} at ${time}`;
}
