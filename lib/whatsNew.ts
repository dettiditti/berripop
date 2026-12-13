/*
 * "Újdonságok": a one-time popup for members who were here before these
 * features arrived: daily habits and "Nyugodj meg Berrivel". New members meet
 * them on their own (the habits invitation, the Tools on Today).
 */

/** Bump the id for the next round of news; each id is shown once per device. */
export const WHATS_NEW_ID = "2026-12-habits-calm";
export const WHATS_NEW_KEY = `berripop-whats-new:${WHATS_NEW_ID}`;

/** Only for members who were already active before today. */
export function whatsNewDue(activeDates: Iterable<string>, today: string, seen: string | null): boolean {
  if (seen) return false;
  for (const d of activeDates) if (d < today) return true;
  return false;
}

type Copy = { kicker: string; title: string; body: string; habitsTitle: string; habitsBody: string; habitsCta: string; calmTitle: string; calmBody: string; calmCta: string; later: string };

export const WHATS_NEW_COPY: Record<"hu" | "en", Copy> = {
  hu: {
    kicker: "Újdonság",
    title: "Két új dolog Berritől 💜",
    body: "Készítettünk neked két új eszközt, hogy a nehezebb napokon és a mindennapokban is melletted lehessünk.",
    habitsTitle: "Napi szokások",
    habitsBody: "Válassz pár apró napi szokást, például egy pohár víz vagy egy rövid séta, és pipáld ki őket nap mint nap.",
    habitsCta: "Szokásokat választok",
    calmTitle: "Nyugodj meg Berrivel",
    calmBody: "Vezetett légzés Berrivel és nyugtató hangok: eső, tenger, tűzropogás. Csukott szemmel is követheted.",
    calmCta: "Kipróbálom a légzést",
    later: "Később",
  },
  en: {
    kicker: "New",
    title: "Two new things from Berri 💜",
    body: "We made two new tools so we can be with you on hard days and every day.",
    habitsTitle: "Daily habits",
    habitsBody: "Pick a few small daily habits, like a glass of water or a short walk, and tick them off day by day.",
    habitsCta: "Pick habits",
    calmTitle: "Calm down with Berri",
    calmBody: "Guided breathing with Berri and calming sounds: rain, sea, a crackling fire. You can follow it with your eyes closed.",
    calmCta: "Try the breathing",
    later: "Later",
  },
};
