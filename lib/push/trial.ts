import type { Locale } from "../i18n/config";

/**
 * The one notification on the 4-day trial's last day, for a member who has a
 * saved love-language or attachment result: their analyses are ready, and
 * Premium keeps them open. Sent once, at the member's afternoon reminder hour
 * and only when reminders are switched on; that day it replaces the reminder.
 * It shows on the lock screen, so it never names a test or a result.
 */
type Alert = { title: string; body: string };

const TEXT: Record<Locale, Alert> = {
  hu: { title: "Elkészültek az elemzéseid 💜", body: "Hamarosan véget ér a próbád. Tartsd meg őket Premiummal, hogy nyitva maradjanak." },
  en: { title: "Your analyses are ready 💜", body: "Your trial ends soon. Keep them with Premium so they stay open." },
};

export const trialEndingText = (locale: Locale): Alert => TEXT[locale];

/** How long before the trial's end the notification may go out. */
export const TRIAL_PUSH_WINDOW_MS = 24 * 3600_000;
