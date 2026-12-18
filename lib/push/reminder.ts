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

/**
 * A new member's second and third day: the days that decide whether they
 * come back (members who return do so within three days). Day 2 points to
 * the next step waiting on Today; day 3, sent only when the member did not
 * come back yesterday either, is Berri missing them. "back" is day 3 for a
 * member who did come back yesterday. Like every reminder, these never name
 * a goal, a question or anything the member wrote (lock screen).
 */
export type NewcomerDay = "day2" | "day3" | "day3back";

const NEWCOMER: Record<Locale, Record<NewcomerDay, Alert>> = {
  hu: {
    day2: { title: "Ma jön a következő lépésed 🍓", body: "Két perc az egész, a Ma oldalon már vár rád. Én is!" },
    day3: { title: "Berrinek hiányzol 💜", body: "Egy kérdés vár rád, csak egy perc. Itt vagyok, ha jössz." },
    day3back: { title: "Már a harmadik napod jön! 🌱", body: "Tegnap is itt voltál, ma is vár egy apró lépés. Jössz?" },
  },
  en: {
    day2: { title: "Your next step is here 🍓", body: "Just two minutes, waiting for you on Today. So am I!" },
    day3: { title: "Berri misses you 💜", body: "A question is waiting, just one minute. I'm here when you come." },
    day3back: { title: "Here comes your third day! 🌱", body: "You were here yesterday too, and a small step is waiting today. Coming?" },
  },
};

/**
 * Which newcomer text, if any: by the member's join date and today in their
 * phone's time zone, and whether they were active yesterday (the reminder
 * only goes to members not active today).
 */
export function newcomerDay(joined: string | undefined, today: string, activeYesterday: boolean): NewcomerDay | null {
  if (!joined) return null;
  const days = Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${joined}T00:00:00Z`)) / 86_400_000);
  if (days === 1) return "day2";
  if (days === 2) return activeYesterday ? "day3back" : "day3";
  return null;
}

export const newcomerText = (locale: Locale, day: NewcomerDay): Alert => NEWCOMER[locale][day];

/** Every text a reminder can be (for tests and previews). */
export const allReminderTexts = (): Alert[] => [...Object.values(TEXT).flatMap(m => Object.values(m).flat()), ...Object.values(NEWCOMER).flatMap(m => Object.values(m))];

/** Day number of a "YYYY-MM-DD" date, so the texts take turns day by day. */
const dayNumber = (date: string) => Math.floor(Date.parse(`${date}T00:00:00Z`) / 86_400_000) || 0;

export function reminderText(locale: Locale, opts: { date?: string; mood?: ReminderMood } = {}): Alert {
  const list = TEXT[locale][opts.mood ?? "peckish"];
  return list[opts.date ? dayNumber(opts.date) % list.length : 0];
}
