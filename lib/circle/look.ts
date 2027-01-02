/* How a counter's card looks: its background and the Berri on it. Kept with the counter, so in a circle everyone sees the same. Choosing is Premium; a look once chosen stays. */

export const COUNTER_BGS = ["lavender", "sunrise", "rose", "meadow", "sky", "night"] as const;
export type CounterBg = (typeof COUNTER_BGS)[number];
/** "auto": Berri follows the day by himself. "pair": with his friend. The others are his still poses. */
export const COUNTER_BERRIS = ["auto", "pair", "hi", "joy", "care", "wonder", "calm", "sleepy", "celebrate"] as const;
export type CounterBerri = (typeof COUNTER_BERRIS)[number];
export type CounterLook = { bg: CounterBg; berri: CounterBerri };
export const DEFAULT_LOOK: CounterLook = { bg: "lavender", berri: "auto" };

const isBg = (v: unknown): v is CounterBg => COUNTER_BGS.includes(v as CounterBg);
const isBerri = (v: unknown): v is CounterBerri => COUNTER_BERRIS.includes(v as CounterBerri);

/** A look sent by the app; null when it has anything unknown in it. */
export function parseLook(v: unknown): CounterLook | null {
  const { bg, berri } = (v && typeof v === "object" ? v : {}) as { bg?: unknown; berri?: unknown };
  return isBg(bg) && isBerri(berri) ? { bg, berri } : null;
}
/** A stored look; anything missing or no longer known falls back to the usual. */
export const lookOf = (v: { look?: Partial<CounterLook> } | undefined): CounterLook => ({
  bg: isBg(v?.look?.bg) ? v.look.bg : DEFAULT_LOOK.bg,
  berri: isBerri(v?.look?.berri) ? v.look.berri : DEFAULT_LOOK.berri,
});
export const sameLook = (a: CounterLook, b: CounterLook) => a.bg === b.bg && a.berri === b.berri;

type Copy = { edit: string; title: string; bg: string; berri: string; save: string; saved: string; locked: string; shared: string; bgs: Record<CounterBg, string>; berris: Record<CounterBerri, string> };
export const LOOK_COPY: Record<"hu" | "en", Copy> = {
  hu: {
    edit: "Kinézet", title: "Milyen legyen?", bg: "Háttér", berri: "Berri", save: "Ez legyen", saved: "Elmentettem az új kinézetet.", locked: "Premiummal elmentheted. Kipróbálni így is lehet.", shared: "A körben mindenki ezt látja.",
    bgs: { lavender: "Lila", sunrise: "Hajnal", rose: "Rózsa", meadow: "Rét", sky: "Égbolt", night: "Éjszaka" },
    berris: { auto: "Berri dönt", pair: "Ketten", hi: "Integet", joy: "Örül", care: "Szeretet", wonder: "Kíváncsi", calm: "Nyugodt", sleepy: "Álmos", celebrate: "Ünnepel" },
  },
  en: {
    edit: "Look", title: "How should it look?", bg: "Background", berri: "Berri", save: "Use this", saved: "The new look is saved.", locked: "Premium lets you save it. Trying it out is free.", shared: "Everyone in the circle sees this.",
    bgs: { lavender: "Lavender", sunrise: "Sunrise", rose: "Rose", meadow: "Meadow", sky: "Sky", night: "Night" },
    berris: { auto: "Berri decides", pair: "The two", hi: "Waving", joy: "Happy", care: "Loving", wonder: "Curious", calm: "Calm", sleepy: "Sleepy", celebrate: "Partying" },
  },
};
