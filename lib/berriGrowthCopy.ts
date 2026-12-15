import type { BerriStage } from "./berriGrowth";

/** The words of Berri growing up (lib/berriGrowth): the one-time choice and the "Berri grew" popup. */
type Copy = {
  names: Record<BerriStage, string>;
  choice: { kicker: string; title: string; body: string; keepsAll: string; restart: string; keep: string; once: string };
  grew: { kicker: string; titles: Record<Exclude<BerriStage, "seed">, string>; bodies: Record<Exclude<BerriStage, "seed">, string>; next: string; last: string; ok: string };
  /** The strip above Berri: "{n} more fed days to {stage}", the count and the last stage. */
  toNext: string;
  count: string;
  top: string;
  label: string;
  /** The phone app's start flow while new members begin with a seed (components/AppStart). */
  start: { title: string; body: string; readyBody: string };
  error: string;
};

export const BERRI_GROWTH_COPY: Record<"hu" | "en", Copy> = {
  hu: {
    names: { seed: "Mag", sprout: "Pici Berri", big: "Nagy Berri" },
    choice: {
      kicker: "Újdonság",
      title: "Berri mostantól veled nő fel 🌱",
      body: "Az új tagok Berrije egy magból kel ki, és ahogy etetik, napról napra nő: előbb Pici Berri lesz, aztán Nagy Berri. Te eldöntheted, hogy a mostani Berrid maradjon, vagy te is a kezdetektől neveled.",
      keepsAll: "Ha újrakezded, a csillagaid, Berri világa, a sorozatod és minden válaszod megmarad. Csak Berri lesz újra kicsi.",
      restart: "Magtól nevelem",
      keep: "Maradjon a mostani Berrim",
      once: "Ezt csak egyszer döntheted el. Ha bezárod, a mostani Berrid marad.",
    },
    grew: {
      kicker: "Berri nő",
      titles: { sprout: "Kikelt a mag! 🌱", big: "Berri nagy lett! ✨" },
      bodies: {
        sprout: "Megszületett Pici Berri. Minden nap, amikor eteted, egy kicsit nagyobb lesz.",
        big: "Pici Berriből Nagy Berri lett. Köszönöm, hogy ennyi napon itt voltál velem.",
      },
      next: "Következő: {stage}, a {n}. napon.",
      last: "Ennél nagyobbra már nem nő, de mindig örül neked.",
      ok: "Hurrá!",
    },
    toNext: "Még {n} nap, és {stage} lesz",
    count: "{n}/{total} nap",
    top: "Berri nagy lett, és mindig örül neked.",
    label: "Berri fejlődése",
    start: {
      title: "Szia! Ez itt Berri 🌱",
      body: "Még a magjában alszik, és veled fog kikelni és felnőni. Napi pár perc csak magadra: egy kérdés, egy apró lépés, egy privát napló.",
      readyBody: "Berri megmozdult a magjában: már érzi, hogy itt vagy. 🌱 Hozz létre egy fiókot, és együtt várjuk, hogy kikeljen.",
    },
    error: "Most nem sikerült elmenteni. Próbáld újra.",
  },
  en: {
    names: { seed: "Seed", sprout: "Tiny Berri", big: "Big Berri" },
    choice: {
      kicker: "New",
      title: "Berri now grows up with you 🌱",
      body: "New members' Berri hatches from a seed and grows day by day as they feed it: first Tiny Berri, then Big Berri. You can keep your Berri as it is, or raise Berri from the very start too.",
      keepsAll: "If you start over, your stars, Berri's world, your streak and all your answers stay. Only Berri becomes small again.",
      restart: "Raise Berri from a seed",
      keep: "Keep my Berri",
      once: "You can choose this only once. If you close this, your Berri stays as it is.",
    },
    grew: {
      kicker: "Berri is growing",
      titles: { sprout: "The seed hatched! 🌱", big: "Berri got big! ✨" },
      bodies: {
        sprout: "Tiny Berri is here. Every day you feed Berri, it grows a little.",
        big: "Tiny Berri became Big Berri. Thank you for all these days with me.",
      },
      next: "Next: {stage}, on day {n}.",
      last: "Berri won't grow any bigger, but is always happy to see you.",
      ok: "Hooray!",
    },
    toNext: "{n} more days until {stage}",
    count: "{n}/{total} days",
    top: "Berri is all grown up and always happy to see you.",
    label: "Berri growing up",
    start: {
      title: "Hi! This is Berri 🌱",
      body: "Still asleep in a seed, Berri will hatch and grow up with you. A few minutes a day just for you: a question, a small step, a private journal.",
      readyBody: "Berri just wriggled in the seed: Berri can tell you're here. 🌱 Create an account, and let's wait for Berri to hatch together.",
    },
    error: "Couldn't save it right now. Please try again.",
  },
};
