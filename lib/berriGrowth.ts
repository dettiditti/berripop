/*
 * Berri grows up with the member: from a seed to Big Berri, by the
 * number of distinct days Berri was fed (a question, a check-in, a moment, a
 * journal entry or a habit ticked),
 * never by a streak. Berri only ever grows; nothing is lost by a day away.
 *
 * Members who joined before growing up started (GROWTH_FROM) already know the
 * current, grown Berri, so they stay "big". Once, they may
 * choose to raise Berri from a seed instead; that choice is stored as the
 * day Berri's raising started (users.berri_born_on). Only Berri's stage
 * starts over: stars, the world, streaks and answers all stay.
 * Shared by the server (which counts) and the app (which shows).
 */
import type { SceneId } from "./world";

export type BerriStage = "seed" | "sprout" | "big";

/** Fed days a stage needs: a seed at first, Tiny Berri from the third fed day, Big Berri (the last stage) from the seventh. */
export const STAGE_FROM: Record<BerriStage, number> = { seed: 0, sprout: 3, big: 7 };
export const STAGES: BerriStage[] = ["seed", "sprout", "big"];

/**
 * The day growing up went live. Accounts created before it already knew the grown
 * Berri, so they start as Big Berri; a restart is stored as the day it was chosen,
 * never earlier than this, so it always starts from a seed.
 */
export const GROWTH_FROM = "2026-12-15";

/**
 * Stages whose drawings are in public/berri/stage. A stage without drawings
 * is shown as today's Berri, so nothing looks broken while art is missing;
 * nothing of growing up shows until both the seed and the sprout are in.
 */
export const STAGE_ART_READY: Partial<Record<BerriStage, boolean>> = { seed: true, sprout: true, big: true };

/** The seed's "wriggling" picture (after a feeding) is not drawn yet: until then the seed keeps sleeping. */
const SEED_AWAKE_READY = false;

export type BerriGrowthDTO = {
  stage: BerriStage;
  /** Distinct fed days since Berri's raising started. */
  fedDays: number;
  /** The next stage and the fed days it needs, or null at the last stage. */
  next: { stage: BerriStage; at: number } | null;
  /** A member from before growing up who has not chosen yet: offer the one-time choice. */
  ask: boolean;
};

export function stageFor(fedDays: number): BerriStage {
  let stage: BerriStage = "seed";
  for (const s of STAGES) if (fedDays >= STAGE_FROM[s]) stage = s;
  return stage;
}

const rank = (s: BerriStage) => STAGES.indexOf(s);

/**
 * `createdOn`: the account's first day; `bornOn`: the stored start of Berri's
 * raising (null: never chosen). Dates are "YYYY-MM-DD".
 */
export function growthOf({ fedDates, createdOn, bornOn }: { fedDates: Iterable<string>; createdOn: string; bornOn: string | null }): BerriGrowthDTO {
  const start = bornOn ?? createdOn;
  const fedDays = new Set([...fedDates].filter(d => d >= start)).size;
  const legacy = start < GROWTH_FROM;
  const counted = stageFor(fedDays);
  const stage = legacy ? "big" : counted;
  const later = STAGES.slice(rank(stage) + 1)[0];
  return {
    stage,
    fedDays,
    next: later ? { stage: later, at: STAGE_FROM[later] } : null,
    ask: bornOn === null && createdOn < GROWTH_FROM,
  };
}

/** The stored start for each answer to the one-time choice. */
export function bornOnFor(choice: "keep" | "restart", createdOn: string, today: string): string {
  return choice === "restart" ? today : createdOn;
}

/** The pose names of components/berripop/BerriVideo (BerriPose), as plain strings here. */
type Pose = "hi" | "joy" | "celebrate" | "wonder" | "care" | "calm" | "sleepy" | "peckish" | "hungry" | "eat" | "missed";

/** Tiny Berri's scenes: cheerful and waving, hungry, missing the member, and munching a star (played once). */
const SPROUT: Record<Pose, "pici-vidam" | "pici-ehes" | "pici-hianyzol" | "pici-eszik"> = {
  calm: "pici-vidam", sleepy: "pici-vidam", wonder: "pici-vidam", care: "pici-vidam", hi: "pici-vidam", joy: "pici-vidam", celebrate: "pici-vidam",
  peckish: "pici-ehes", hungry: "pici-ehes", missed: "pici-hianyzol", eat: "pici-eszik",
};
/**
 * Big Berri's scenes: cheerful, hungry and missing the member. Feeding plays the
 * original star clip in the treat popup, with the cheerful scene behind it.
 */
const BIG: Record<Pose, "nagy-vidam" | "nagy-ehes" | "nagy-hianyzol"> = {
  calm: "nagy-vidam", sleepy: "nagy-vidam", wonder: "nagy-vidam", care: "nagy-vidam", hi: "nagy-vidam", joy: "nagy-vidam", celebrate: "nagy-vidam",
  eat: "nagy-vidam", peckish: "nagy-ehes", hungry: "nagy-ehes", missed: "nagy-hianyzol",
};
/** How long Tiny Berri's star-munching clip runs, so feeding shows it to the end. */
export const SPROUT_EAT_MS = 6200;

/**
 * The picture of Berri at a stage in a pose (public/berri/stage), or null to
 * show today's Berri (a stage whose drawings are not in yet).
 * A seed sleeps until fed, then wriggles.
 */
export function stageArt(stage: BerriStage, pose: Pose, ready = STAGE_ART_READY): string | null {
  if (!growthLive(ready) || !ready[stage]) return null;
  if (stage === "seed") return `/berri/stage/${seedAwake(pose) ? "mag-mocorog.png" : "mag-alszik-large.webp"}`;
  return null;
}

const seedAwake = (pose: Pose) => SEED_AWAKE_READY && ["calm", "eat", "joy", "celebrate"].includes(pose);

/**
 * A whole looping scene for a stage on Today, drawn into the member's own
 * backdrop (public/berri/stage/<name>-<scene>.mp4, with a still of its first
 * frame), or null where Berri stands in the drawn world instead. The sleeping
 * seed breathes in its shell, with the "Zzz" floating up.
 */
export function stageScene(stage: BerriStage, pose: Pose, scene: SceneId, ready = STAGE_ART_READY): { video: string; poster: string; once?: true; big?: true } | null {
  if (!growthLive(ready) || !ready[stage]) return null;
  if (stage === "seed" && !seedAwake(pose)) return { video: `/berri/stage/mag-alszik-${scene}.mp4`, poster: `/berri/stage/mag-alszik-${scene}.jpg` };
  if (stage === "sprout") {
    const clip = `/berri/stage/${SPROUT[pose]}-${scene}`;
    return { video: `${clip}.mp4`, poster: `${clip}.jpg`, ...(pose === "eat" ? { once: true } : {}) };
  }
  if (stage === "big") return { video: `/berri/stage/${BIG[pose]}-${scene}.mp4`, poster: `/berri/stage/${BIG[pose]}-${scene}.jpg`, big: true };
  return null;
}

/** The hatching picture for the "Berri grew" popup, when its drawings are in. */
/**
 * The clip for the "Berri grew" popup (played once) and its last frame: the seed
 * hatching into Tiny Berri, and Tiny Berri growing into Big Berri.
 */
export function grewClip(stage: BerriStage, ready = STAGE_ART_READY): { video: string; poster: string } | null {
  if (stage === "sprout" && ready.seed) return { video: "/berri/stage/mag-kikel.mp4", poster: "/berri/stage/mag-kikel.jpg" };
  if (stage === "big" && ready.sprout) return { video: "/berri/stage/pici-felno.mp4", poster: "/berri/stage/pici-felno.jpg" };
  return null;
}

/** Growing up is shown only once the seed and sprout drawings are in. */
export const growthLive = (ready = STAGE_ART_READY) => !!ready.seed && !!ready.sprout;
