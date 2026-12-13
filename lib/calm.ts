import type { Locale } from "./i18n/config";

/*
 * "Nyugodj meg Berrivel": guided breathing with Berri and calming sounds.
 * Everything here is fixed content (no AI, nothing stored). Free members get
 * one breathing pattern at a set length and one sound; Premium (a paid plan
 * or the trial) gets every pattern and sound, the length and the sleep timer.
 */

export type BreathPhase = "in" | "hold" | "out" | "rest";
export type BreathPattern = { id: BreathPatternId; steps: { phase: BreathPhase; seconds: number }[]; minutes: number | null };

export const BREATH_PATTERNS = [
  { id: "calm", steps: [{ phase: "in", seconds: 4 }, { phase: "out", seconds: 6 }], minutes: null },
  { id: "box", steps: [{ phase: "in", seconds: 4 }, { phase: "hold", seconds: 4 }, { phase: "out", seconds: 4 }, { phase: "rest", seconds: 4 }], minutes: null },
  { id: "sleep", steps: [{ phase: "in", seconds: 4 }, { phase: "hold", seconds: 7 }, { phase: "out", seconds: 8 }], minutes: null },
  // The quick one is always one minute.
  { id: "quick", steps: [{ phase: "in", seconds: 3 }, { phase: "out", seconds: 5 }], minutes: 1 },
] as const satisfies readonly { id: string; steps: readonly { phase: BreathPhase; seconds: number }[]; minutes: number | null }[];
export type BreathPatternId = (typeof BREATH_PATTERNS)[number]["id"];

export const SOUNDS = ["rain", "sea", "fire", "night"] as const;
export type SoundId = (typeof SOUNDS)[number];

export const FREE_PATTERN: BreathPatternId = "calm";
export const FREE_SOUND: SoundId = "rain";
/** Breathing length on Free; Premium picks one of BREATH_MINUTES. */
export const FREE_MINUTES = 2;
export const BREATH_MINUTES = [1, 2, 3, 5] as const;
/** The sound's sleep timer (Premium): minutes, or null to play until stopped. */
export const SOUND_TIMERS = [null, 10, 20, 30] as const;

export const patternById = (id: BreathPatternId) => BREATH_PATTERNS.find(p => p.id === id)!;
export const cycleSeconds = (p: { steps: readonly { seconds: number }[] }) => p.steps.reduce((s, x) => s + x.seconds, 0);

/** How long a breathing session runs, in whole cycles (never cut off mid-breath), at least one. */
export function sessionCycles(p: { steps: readonly { seconds: number }[]; minutes: number | null }, minutes: number): number {
  const m = p.minutes ?? minutes;
  return Math.max(1, Math.round((m * 60) / cycleSeconds(p)));
}

/** Where a session is at `elapsed` seconds: the step, the seconds left in it, and whether it is over. */
export function breathAt(p: { steps: readonly { phase: BreathPhase; seconds: number }[] }, cycles: number, elapsed: number):
  { done: true } | { done: false; step: number; phase: BreathPhase; left: number; cycle: number } {
  const cycle = cycleSeconds(p);
  if (elapsed >= cycle * cycles) return { done: true };
  const n = Math.floor(elapsed / cycle);
  let t = elapsed - n * cycle;
  for (let i = 0; i < p.steps.length; i++) {
    const s = p.steps[i];
    if (t < s.seconds) return { done: false, step: i, phase: s.phase, left: Math.ceil(s.seconds - t), cycle: n };
    t -= s.seconds;
  }
  return { done: true };
}

export const patternOpen = (id: BreathPatternId, premium: boolean) => premium || id === FREE_PATTERN;
export const soundOpen = (id: SoundId, premium: boolean) => premium || id === FREE_SOUND;

const hu = {
  open: "Nyugodj meg Berrivel",
  openHint: "Légzés és nyugtató hangok",
  tile: "Nyugodj meg",
  offer: "Nehéz most? Próbáld ki a vezetett légzést nyugtató hangokra Berrivel.",
  title: "Nyugodj meg Berrivel",
  kicker: "Nyugalom",
  tabs: { breath: "Légzés", sounds: "Hangok" },
  patterns: {
    calm: { name: "Nyugodt légzés", detail: "4 be, 6 ki" },
    box: { name: "Doboz-légzés", detail: "4 be, 4 bent, 4 ki, 4 szünet" },
    sleep: { name: "Elalvás előtt", detail: "4 be, 7 bent, 8 ki" },
    quick: { name: "Gyors megnyugvás", detail: "1 perc" },
  },
  phases: { in: "Lélegezz be…", hold: "Tartsd bent…", out: "Fújd ki lassan…", rest: "Pihenj…" },
  minutes: (n: number) => `${n} perc`,
  start: "Kezdjük",
  stop: "Befejezem",
  left: (m: string) => `Még ${m}`,
  doneTitle: "Szép volt 💜",
  doneBody: "Köszönöm, hogy szántál rá egy kis időt. Én is sokkal nyugodtabb lettem.",
  again: "Még egyszer",
  sounds: { rain: "Eső", sea: "Tenger", fire: "Tűzropogás", night: "Éjszakai rét" },
  play: "Lejátszás",
  pause: "Szünet",
  volume: "Hangerő",
  background: "Háttérhang",
  tone: "Jelzések",
  toneHint: "Csukott szemmel is követheted: két rezgés jelzi a belégzést, halk suhogás a kifújást.",
  timer: "Időzítő",
  timerOff: "Nincs",
  timerLeft: (m: string) => `Még ${m}, utána elhalkul.`,
  locked: "Premium",
  soundNote: "Tedd le a telefont, csukd be a szemed, és csak hallgasd.",
};
type Copy = typeof hu;
const en: Copy = {
  open: "Calm down with Berri",
  openHint: "Breathing and calming sounds",
  tile: "Calm down",
  offer: "Hard right now? Try guided breathing with Berri, with calming sounds.",
  title: "Calm down with Berri",
  kicker: "Calm",
  tabs: { breath: "Breathing", sounds: "Sounds" },
  patterns: {
    calm: { name: "Calm breathing", detail: "4 in, 6 out" },
    box: { name: "Box breathing", detail: "4 in, 4 hold, 4 out, 4 rest" },
    sleep: { name: "Before sleep", detail: "4 in, 7 hold, 8 out" },
    quick: { name: "Quick calm", detail: "1 minute" },
  },
  phases: { in: "Breathe in…", hold: "Hold it…", out: "Breathe out slowly…", rest: "Rest…" },
  minutes: (n: number) => `${n} min`,
  start: "Let's start",
  stop: "Finish",
  left: (m: string) => `${m} left`,
  doneTitle: "Well done 💜",
  doneBody: "Thank you for taking a moment. I feel much calmer too.",
  again: "Once more",
  sounds: { rain: "Rain", sea: "Sea", fire: "Crackling fire", night: "Night meadow" },
  play: "Play",
  pause: "Pause",
  volume: "Volume",
  background: "Background sound",
  tone: "Cues",
  toneHint: "Follow it with your eyes closed: two buzzes mark the in-breath, a soft whoosh the out-breath.",
  timer: "Timer",
  timerOff: "Off",
  timerLeft: (m: string) => `${m} left, then it fades out.`,
  locked: "Premium",
  soundNote: "Put the phone down, close your eyes and just listen.",
};
export const CALM_COPY: Record<Locale, Copy> = { hu, en };
export type CalmCopy = Copy;

/** "m:ss" for a number of seconds. */
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.max(0, Math.floor(s % 60))).padStart(2, "0")}`;
