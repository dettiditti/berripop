"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Sprout } from "lucide-react";
import { growthLive, grewClip, STAGES, stageArt, STAGE_ART_READY, type BerriGrowthDTO, type BerriStage } from "@/lib/berriGrowth";
import { BERRI_GROWTH_COPY } from "@/lib/berriGrowthCopy";
import { useI18n } from "@/lib/i18n/client";
import { chooseBerriGrowthAction, trackAction } from "@/lib/server/actions";
import { Sheet } from "../Modals";
import { BerriStill } from "../berripop/BerriVideo";
import type { Run } from "../screens/types";

/** The last stage this phone showed, so a new one is celebrated once. */
const SEEN_KEY = "berripop.berriStage";

function useCopy() {
  const { locale } = useI18n();
  return BERRI_GROWTH_COPY[locale === "en" ? "en" : "hu"];
}

/**
 * Berri growing up on Today (lib/berriGrowth): the one-time choice for members
 * from before growing up, and a popup when Berri reaches a new stage. Shown
 * only once the seed and sprout drawings are in; `ready` overrides that in previews.
 */
export default function BerriGrowth({ growth, run, notify, ready = STAGE_ART_READY }: {
  growth: BerriGrowthDTO | undefined;
  run: Run;
  notify: (message: string) => void;
  ready?: Partial<Record<BerriStage, boolean>>;
}) {
  const live = growthLive(ready);
  if (!live || !growth) return null;
  return growth.ask ? <GrowthChoice run={run} notify={notify} /> : <GrewPopup growth={growth} ready={ready} />;
}

/** "Keep my Berri, or raise Berri from a seed?", once. Closing keeps today's Berri. */
function GrowthChoice({ run, notify }: { run: Run; notify: (message: string) => void }) {
  const c = useCopy();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // After the advent calendar's popup, never over another sheet; asked again on the next visit if covered.
    const t = window.setTimeout(() => { if (!document.querySelector(".sheet-backdrop")) setOpen(true); }, 900);
    return () => window.clearTimeout(t);
  }, []);

  async function choose(choice: "keep" | "restart") {
    if (busy) return;
    setBusy(true);
    const r = await run(chooseBerriGrowthAction(choice));
    setBusy(false);
    if (!r) return notify(c.error);
    // A restart starts as a seed: remember it, so hatching is celebrated later.
    try { window.localStorage.setItem(SEEN_KEY, choice === "restart" ? "seed" : "big"); } catch { /* private mode */ }
    setOpen(false);
  }

  if (!open) return null;
  return (
    <Sheet title={c.choice.title} kicker={c.choice.kicker} onClose={() => choose("keep")}>
      <div className="berri-growth">
        <div className="berri-growth-row" aria-hidden>
          {STAGES.map(s => <span key={s} className={`berri-growth-step is-${s}`}><Sprout size={s === "seed" ? 14 : s === "sprout" ? 20 : 28} /></span>)}
        </div>
        <p>{c.choice.body}</p>
        <p className="muted">{c.choice.keepsAll}</p>
        <button type="button" className="btn btn--primary btn--block" disabled={busy} onClick={() => choose("restart")}><Sprout size={16} aria-hidden /> {c.choice.restart}</button>
        <button type="button" className="btn btn--ghost btn--block" disabled={busy} onClick={() => choose("keep")}>{c.choice.keep}</button>
        <p className="berri-growth-note muted">{c.choice.once}</p>
      </div>
    </Sheet>
  );
}

/** A new stage since this phone last looked: "The seed hatched!" and the like, once. */
function GrewPopup({ growth, ready }: { growth: BerriGrowthDTO; ready: Partial<Record<BerriStage, boolean>> }) {
  const c = useCopy();
  const { t } = useI18n();
  const [shown, setShown] = useState<Exclude<BerriStage, "seed"> | null>(null);

  useEffect(() => {
    let seen: string | null = null;
    try { seen = window.localStorage.getItem(SEEN_KEY); } catch { /* private mode */ }
    const now = growth.stage;
    const remember = () => { try { window.localStorage.setItem(SEEN_KEY, now); } catch { /* private mode */ } };
    // First look on this phone: nothing to celebrate, just remember where Berri is.
    if (!seen || !STAGES.includes(seen as BerriStage)) return remember();
    if (STAGES.indexOf(now) <= STAGES.indexOf(seen as BerriStage) || now === "seed") return;
    // After the feeding treat and other popups.
    const timer = window.setTimeout(() => {
      if (document.querySelector(".sheet-backdrop")) return;
      remember();
      setShown(now);
      void trackAction("berri_grew", now).catch(() => {});
    }, 2600);
    return () => window.clearTimeout(timer);
  }, [growth.stage]);

  if (!shown) return null;
  const hatch = grewClip(shown, ready);
  return (
    <Sheet title={c.grew.titles[shown]} kicker={c.grew.kicker} onClose={() => setShown(null)}>
      <div className="berri-growth berri-growth--grew">
        {hatch ? <HatchClip {...hatch} /> : <BerriStill pose="joy" art={stageArt(shown, "joy", ready)} className="berri-growth-berri" />}
        <p>{c.grew.bodies[shown]}</p>
        <p className="muted">{growth.next ? t(c.grew.next, { stage: c.names[growth.next.stage], n: growth.next.at }) : c.grew.last}</p>
        <button type="button" className="btn btn--primary btn--block" onClick={() => setShown(null)}>{c.grew.ok}</button>
      </div>
    </Sheet>
  );
}

/** Above Berri on Today, part of the card: the stage and how far it is to the next one. */
export function GrowthStrip({ growth, ready = STAGE_ART_READY }: { growth: BerriGrowthDTO | undefined; ready?: Partial<Record<BerriStage, boolean>> }) {
  const c = useCopy();
  const { t } = useI18n();
  if (!growthLive(ready) || !growth) return null;
  const { stage, fedDays, next } = growth;
  const share = next ? Math.min(1, fedDays / next.at) : 1;
  return (
    <div className="berri-grow" role="group" aria-label={c.label}>
      <div className="berri-grow-head">
        <strong><Sprout size={15} aria-hidden /> {c.names[stage]}</strong>
        {next && <span className="muted">{t(c.count, { n: fedDays, total: next.at })}</span>}
      </div>
      <div className="berri-grow-bar" role="progressbar" aria-valuemin={0} aria-valuemax={next?.at ?? fedDays} aria-valuenow={fedDays} aria-label={c.label}>
        <i style={{ width: `${Math.round(share * 100)}%` }} />
      </div>
      <p className="berri-grow-next">{next ? t(c.toNext, { n: next.at - fedDays, stage: c.names[next.stage] }) : c.top}</p>
    </div>
  );
}

const noSubscribe = () => () => {};
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A growing-up stage's clip, muted and inline (looping unless `once`); its first frame with reduced motion. */
export function StageVideo({ video, poster, once, className }: { video: string; poster: string; once?: boolean; className?: string }) {
  const still = useSyncExternalStore(noSubscribe, reducedMotion, () => false);
  return still ? (
    // eslint-disable-next-line @next/next/no-img-element -- the clip's first frame, public/berri/stage
    <img src={poster} alt="" className={className} />
  ) : (
    <video key={video} src={video} poster={poster} muted playsInline autoPlay loop={!once} preload="auto" disablePictureInPicture aria-hidden className={className} />
  );
}

/** The seed hatching, or Tiny Berri growing up, played once; its last frame stays (and is all that shows with reduced motion). */
function HatchClip({ video, poster }: { video: string; poster: string }) {
  const still = useSyncExternalStore(noSubscribe, reducedMotion, () => true);
  return (
    <div className="berri-hatch">
      {still ? (
        // eslint-disable-next-line @next/next/no-img-element -- the hatching's last frame, public/berri/stage
        <img src={poster} alt="" />
      ) : (
        <video src={video} muted playsInline autoPlay preload="auto" disablePictureInPicture aria-hidden />
      )}
    </div>
  );
}
