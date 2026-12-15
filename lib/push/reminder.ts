import type { Locale } from "../i18n/config";

/** An APNs device token: hex, 64 characters today, allowed to grow. */
export function isDeviceToken(v: unknown): v is string {
  return typeof v === "string" && /^[0-9a-f]{64,200}$/i.test(v);
}

/**
 * The afternoon reminder, in Berri's own voice: a few fixed texts, never
 * written or varied by the AI, picked by the date so the same day reads the
 * same on every phone. "peckish" when the member was active yesterday (Berri
 * is a little hungry), "away" when not seen for longer (Berri is simply glad
 * to see them, never hurt or sad). It shows on the lock screen, so it never
 * names a goal, a question, a mood or anything the member wrote.
 */
type Alert = { title: string; body: string };
export type ReminderMood = "peckish" | "away";

const TEXT: Record<Locale, Record<ReminderMood, Alert[]>> = {
  hu: {
    peckish: [
      { title: "Megéheztem 🍓", body: "Hozol nekem egy kérdést vagy egy „hogy vagy?”-ot? Egy perc az egész." },
      { title: "Itt ülök és várlak 💜", body: "Benézel hozzám? Mára egy apró falat is elég." },
      { title: "Korog a pocakom 🍓", body: "Egy kis válasz tőled, és már jól is laktam. Jössz?" },
      { title: "Ma még nem láttalak 👀", body: "Semmi nagy dolog, csak egy apró lépés magadért. Én addig lebegek egy kicsit." },
      { title: "Szia, Berri vagyok! 👋", body: "Van egy perced magadra? Szívesen meghallgatlak." },
    ],
    away: [
      { title: "Gondoltam rád 🌱", body: "A világunk megvárt téged. Benézel ma egy percre?" },
      { title: "Itt vagyok, ha kellek 💜", body: "Nem kell semmit bepótolni. Kezdjük valami egészen aprósággal?" },
      { title: "Szia, megvagyok! 🍓", body: "Egy kis „hogy vagy?”, és máris együtt vagyunk újra." },
    ],
  },
  en: {
    peckish: [
      { title: "I'm getting hungry 🍓", body: "Bring me a question or a quick \"how are you?\"? It only takes a minute." },
      { title: "I'm sitting here waiting 💜", body: "Pop in to see me? One tiny bite is enough for today." },
      { title: "My tummy is rumbling 🍓", body: "One little answer from you and I'm full. Coming?" },
      { title: "Haven't seen you today 👀", body: "Nothing big, just one small step for yourself. I'll float around meanwhile." },
      { title: "Hi, it's Berri! 👋", body: "Got a minute for yourself? I'd love to listen." },
    ],
    away: [
      { title: "I thought of you 🌱", body: "Our world waited for you. Pop in for a minute today?" },
      { title: "I'm here when you need me 💜", body: "Nothing to catch up on. Shall we start with something tiny?" },
      { title: "Hi, I'm still here! 🍓", body: "One little \"how are you?\" and we're together again." },
    ],
  },
};

/** Every text a reminder can be (for tests and previews). */
export const allReminderTexts = (): Alert[] => Object.values(TEXT).flatMap(m => Object.values(m).flat());

/** Day number of a "YYYY-MM-DD" date, so the texts take turns day by day. */
const dayNumber = (date: string) => Math.floor(Date.parse(`${date}T00:00:00Z`) / 86_400_000) || 0;

export function reminderText(locale: Locale, opts: { date?: string; mood?: ReminderMood } = {}): Alert {
  const list = TEXT[locale][opts.mood ?? "peckish"];
  return list[opts.date ? dayNumber(opts.date) % list.length : 0];
}
