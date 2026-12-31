/*
 * Daily habits: small things the member ticks off each day ("I drank a glass
 * of water"). Picked from a ready list, or written by the member (Premium).
 * Free members keep up to FREE_HABITS active at once. Ticking a habit never
 * earns XP or stars and never counts towards a streak.
 */

export const HABIT_KEYS = [
  "water", "walk", "phone_down", "kind_word", "breathe", "stretch",
  "outside", "gratitude", "fruit", "sleep_early", "message", "tidy",
] as const;
export type HabitKey = (typeof HABIT_KEYS)[number];

export const FREE_HABITS = 3;
/** Even with Premium a day stays doable. */
export const MAX_HABITS = 8;
/** Premium Plus: no limit for the member; only stops a broken request. */
export const PLUS_HABITS = 200;
export const CUSTOM_MAX = 60;

export const HABIT_ICONS: Record<HabitKey, string> = {
  water: "💧", walk: "🚶", phone_down: "📵", kind_word: "💬", breathe: "🌬️", stretch: "🧘",
  outside: "🌿", gratitude: "🙏", fruit: "🍎", sleep_early: "🌙", message: "💌", tidy: "🧺",
};
export const CUSTOM_ICON = "✨";

/** A habit as the member picks it: one from the list, or their own words. */
export type HabitPick = { key: HabitKey } | { title: string };

export const isHabitKey = (k: unknown): k is HabitKey => typeof k === "string" && (HABIT_KEYS as readonly string[]).includes(k);

/** How many habits may be active together. */
export const habitLimit = (premium: boolean, plus = false) => (plus ? PLUS_HABITS : premium ? MAX_HABITS : FREE_HABITS);

/** One line of own words: no line breaks, trimmed, at most CUSTOM_MAX characters. Empty when nothing is left. */
export function cleanHabitTitle(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw.replace(/\s+/g, " ").trim().slice(0, CUSTOM_MAX).trim();
}

/**
 * The picks the server accepts: known keys and cleaned own words, without
 * repeats, own words only with Premium, cut to the member's limit. Order kept.
 */
export function cleanHabitPicks(input: unknown, premium: boolean, plus = false): HabitPick[] {
  if (!Array.isArray(input)) return [];
  const out: HabitPick[] = [];
  const seen = new Set<string>();
  for (const raw of input) {
    const p = raw as { key?: unknown; title?: unknown };
    let pick: HabitPick | null = null;
    let id = "";
    if (isHabitKey(p?.key)) { pick = { key: p.key }; id = `k:${p.key}`; }
    else if (premium) {
      const title = cleanHabitTitle(p?.title);
      if (title) { pick = { title }; id = `t:${title.toLocaleLowerCase()}`; }
    }
    if (!pick || seen.has(id)) continue;
    seen.add(id);
    out.push(pick);
    if (out.length >= habitLimit(premium, plus)) break;
  }
  return out;
}

/** The popup on the first visit of the day: only when there is something left to tick. */
export function popupDue(habits: { doneToday: boolean }[], seenOn: string | null, today: string): boolean {
  return habits.length > 0 && seenOn !== today && habits.some(h => !h.doneToday);
}

type Copy = {
  title: string;
  kicker: string;
  empty: string;
  pick: string;
  edit: string;
  save: string;
  later: string;
  done: string;
  allDone: string;
  allDoneBody: string;
  progress: (done: number, total: number) => string;
  popupTitle: (name: string) => string;
  popupBody: string;
  pickerIntro: string;
  limitFree: (n: number) => string;
  limitPremium: (n: number) => string;
  limitPlus: string;
  ownLabel: string;
  ownPlaceholder: string;
  ownAdd: string;
  ownPremium: string;
  remove: string;
  habits: Record<HabitKey, string>;
};

export const HABITS_COPY: Record<"hu" | "en", Copy> = {
  hu: {
    title: "Mai szokásaim",
    kicker: "Szokások",
    empty: "Válassz pár apró napi szokást, és pipáld ki őket nap mint nap. Berri drukkol neked.",
    pick: "Szokásokat választok",
    edit: "Szerkesztés",
    save: "Mentés",
    later: "Később",
    done: "Kész",
    allDone: "Minden mai szokásod megvan! 🎉",
    allDoneBody: "Berri büszke rád. Holnap újra kezdjük.",
    progress: (d, t) => `${d}/${t} kész`,
    popupTitle: name => (name ? `Szia, ${name}! Mai szokásaid` : "Szia! Mai szokásaid"),
    popupBody: "Pipáld ki, ami már megvan. A többit később is megteheted.",
    pickerIntro: "Válassz pár apró dolgot, amit szívesen megtennél minden nap.",
    limitFree: n => `Ingyen ${n} szokás lehet aktív egyszerre.`,
    limitPlus: "Annyi szokást vehetsz fel, amennyit szeretnél.",
    limitPremium: n => `Legfeljebb ${n} szokás lehet aktív egyszerre.`,
    ownLabel: "Saját szokás",
    ownPlaceholder: "pl. Felhívom anyát",
    ownAdd: "Hozzáadom",
    ownPremium: "Saját szokás a Premiummal",
    remove: "Eltávolítás",
    habits: {
      water: "Ittam egy pohár vizet",
      walk: "Sétáltam 10 percet",
      phone_down: "Lefekvés előtt letettem a telefont",
      kind_word: "Mondtam valakinek valami kedveset",
      breathe: "5 percig csak lélegeztem",
      stretch: "Nyújtottam egy kicsit",
      outside: "Voltam a friss levegőn",
      gratitude: "Felírtam egy dolgot, amiért hálás vagyok",
      fruit: "Ettem gyümölcsöt vagy zöldséget",
      sleep_early: "Időben lefeküdtem",
      message: "Írtam valakinek, aki fontos nekem",
      tidy: "Rendet raktam egy kis helyen",
    },
  },
  en: {
    title: "My habits today",
    kicker: "Habits",
    empty: "Pick a few small daily habits and tick them off day by day. Berri is rooting for you.",
    pick: "Pick habits",
    edit: "Edit",
    save: "Save",
    later: "Later",
    done: "Done",
    allDone: "All of today's habits done! 🎉",
    allDoneBody: "Berri is proud of you. We start again tomorrow.",
    progress: (d, t) => `${d}/${t} done`,
    popupTitle: name => (name ? `Hi, ${name}! Your habits today` : "Hi! Your habits today"),
    popupBody: "Tick off what's already done. The rest can wait until later.",
    pickerIntro: "Pick a few small things you'd like to do every day.",
    limitFree: n => `On Free, ${n} habits can be active at once.`,
    limitPlus: "Add as many habits as you like.",
    limitPremium: n => `Up to ${n} habits can be active at once.`,
    ownLabel: "Your own habit",
    ownPlaceholder: "e.g. Call mum",
    ownAdd: "Add",
    ownPremium: "Your own habits with Premium",
    remove: "Remove",
    habits: {
      water: "Drank a glass of water",
      walk: "Walked for 10 minutes",
      phone_down: "Put the phone away before bed",
      kind_word: "Said something kind to someone",
      breathe: "Just breathed for 5 minutes",
      stretch: "Stretched a little",
      outside: "Got some fresh air",
      gratitude: "Wrote down one thing I'm grateful for",
      fruit: "Ate fruit or vegetables",
      sleep_early: "Went to bed on time",
      message: "Messaged someone who matters to me",
      tidy: "Tidied one small spot",
    },
  },
};
