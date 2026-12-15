"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Check, Gift, HeartHandshake, Info, Sparkles, Star } from "lucide-react";
import { addDays } from "@/lib/dates";
import { appetiteOf, MEALS_PER_DAY, type Hunger, type Meal } from "@/lib/berriHunger";
import { SPROUT_EAT_MS, stageArt, stageScene } from "@/lib/berriGrowth";
import type { View } from "@/lib/domain/view";
import { useI18n } from "@/lib/i18n/client";
import { hapticSuccess, widgetUpdate } from "@/lib/nativeBridge";
import { trackAction } from "@/lib/server/actions";
import { deriveWorld } from "@/lib/world";
import { PRICES, STARTER_STARS, wornHeadItem } from "@/lib/wardrobe";
import type { BerripopMood } from "../berripop/BerripopMascot";
import { BerriStill, type BerriPose } from "../berripop/BerriVideo";
import BerripopSpeechBubble from "../berripop/BerripopSpeechBubble";
import BerriTreat from "./BerriTreat";
import { GrowthStrip } from "./BerriGrowth";
import SurpriseBox from "./SurpriseBox";
import WorldScene from "./WorldScene";
import { Sheet } from "../Modals";

const MOOD: Record<Hunger, BerripopMood> = { full: "proud", peckish: "curious", hungry: "encouraging", missing: "happy" };
/**
 * Berri's pose for each appetite: meditating and floating calmly when fed, dreaming of a snack when peckish,
 * holding a rumbling tummy when hungry. Berri stays in that pose and only changes when something happens.
 */
const POSE: Record<Hunger, BerriPose> = { full: "calm", peckish: "peckish", hungry: "hungry", missing: "missed" };
const ICON = { question: Sparkles, checkin: HeartHandshake, moment: Star } as const;

const SEEN = "berripop.berriBites";
/** How long Berri shows the "eat" pose (munching the star) after a new bite. */
const FEED_MS = 4200;

/** How many bites the member has already watched Berri eat today (this phone only). */
function seenBites(today: string): number {
  try {
    const v = JSON.parse(window.localStorage.getItem(SEEN) ?? "null") as { date?: unknown; n?: unknown } | null;
    return v && v.date === today && typeof v.n === "number" ? v.n : 0;
  } catch {
    return 0;
  }
}
function markSeen(today: string, n: number) {
  try {
    window.localStorage.setItem(SEEN, JSON.stringify({ date: today, n }));
  } catch {
    // Blocked storage: Berri may eat the same bite again next time, which is harmless.
  }
}

/** What Berri has eaten, for the Today card and the inner world. */
export function useAppetite(view: View) {
  const p = view.snapshot.progress;
  return useMemo(
    () =>
      appetiteOf(
        {
          questionDates: view.facts.myActiveDates,
          checkinDates: [...p.moods.map(m => m.date), ...(p.checkin ? [p.checkin.date] : [])],
          momentDates: p.moments.map(m => m.date),
        },
        view.today,
      ),
    [view.facts.myActiveDates, p.moods, p.checkin, p.moments, view.today],
  );
}

/**
 * The top of Today: Berri in the member's own little world, how hungry Berri
 * is, and the three ways to feed Berri (a question, a check-in, a moment).
 * Tapping the world opens My Inner World. Once Berri has eaten today, the
 * usual greeting (streak, welcome back…) takes over the speech bubble.
 */
const STARTER_SEEN = "berripop.starterGiftSeen";

/** Counts the starter-gift card once per phone. */
function noteStarterShown() {
  try {
    if (window.localStorage.getItem(STARTER_SEEN) === "1") return;
    window.localStorage.setItem(STARTER_SEEN, "1");
  } catch {
    return;
  }
  void trackAction("starter_gift_shown").catch(() => {});
}

export default function BerriHome({ view, onWorld, onChest, onFeed, fullMessage, covered = false }: { view: View; onWorld: () => void; onChest?: (from?: string) => void; onFeed: (meal: Meal) => void; fullMessage?: string; covered?: boolean }) {
  const { d, t } = useI18n();
  const b = d.berriHome;
  const appetite = useAppetite(view);
  const world = useMemo(() => deriveWorld(view, view.snapshot.progress.moments), [view]);
  const eaten = new Set(appetite.mealsToday);
  const full = eaten.size >= MEALS_PER_DAY;
  const bites = eaten.size;

  // A new bite since the member last looked: once nothing covers Today any more, Berri eats it
  // (the "eat" pose: Berri munches a star; "Yum!", and the new dot lights up).
  const [feeding, setFeeding] = useState(false);
  const sprout = view.snapshot.berriGrowth?.stage === "sprout";
  const [replay, setReplay] = useState(0);
  // The popup where Berri catches a star treat, once per new bite.
  const [treat, setTreat] = useState(false);
  const [feedOpen, setFeedOpen] = useState(false);
  useEffect(() => {
    if (covered) return;
    const seen = seenBites(view.today);
    markSeen(view.today, bites);
    if (bites <= seen) return;
    setFeeding(true);
    setTreat(true);
    setReplay(r => r + 1);
    hapticSuccess();
  }, [covered, bites, view.today]);
  // What Berri wears from the treasure chest; the party-hat pose already has its own hat, so then plain joy instead.
  const wear = wornHeadItem(view.snapshot.wardrobe);
  const picked: BerriPose = feeding ? "eat" : POSE[appetite.hunger];
  const pose: BerriPose = wear && picked === "celebrate" ? "joy" : picked;
  const floating = pose === "calm";
  // Berri's starter gift: a hint before the first feeding ever, then a card until the first thing is picked.
  const w = view.snapshot.wardrobe;
  const cheapest = Math.min(...Object.values(PRICES));
  const starterCard = !!w && w.starter && w.owned.length === 0 && w.balance >= cheapest;
  const starterHint = !!w && !w.starter;
  useEffect(() => { if (starterCard) noteStarterShown(); }, [starterCard]);
  // The home-screen widget (iPhone app only) shows the same Berri, worked out by the date from here.
  const lastActive = useMemo(() => [...view.facts.myActiveDates].filter(x => x <= view.today).sort().pop() ?? null, [view.facts.myActiveDates, view.today]);
  useEffect(() => {
    const fed = appetite.daysSinceFed;
    widgetUpdate({
      date: view.today,
      lastFed: fed === null ? null : addDays(view.today, -fed),
      bites,
      streak: view.streak.current,
      lastActive,
      wear,
      text: b.hunger,
    });
  }, [view.today, appetite.daysSinceFed, bites, view.streak, lastActive, wear, b.hunger]);
  useEffect(() => {
    if (!feeding) return;
    const t = window.setTimeout(() => setFeeding(false), sprout ? SPROUT_EAT_MS : FEED_MS);
    return () => window.clearTimeout(t);
  }, [feeding, replay, sprout]);

  // Growing up: the seed and Tiny Berri play as whole scenes in the member's backdrop.
  const stageClip = view.snapshot.berriGrowth ? stageScene(view.snapshot.berriGrowth.stage, pose, world.scene) : null;

  return (
    <section className={`card berri-home is-${appetite.hunger} ${feeding ? "is-feeding" : ""}`} aria-labelledby="berri-home-title">
      <GrowthStrip growth={view.snapshot.berriGrowth} />
      <button type="button" className="berri-home-world" onClick={onWorld} aria-label={b.open}>
        <WorldScene world={world} label={d.innerWorld.homeBody} compact backdrop={stageClip} mood={MOOD[appetite.hunger]} berri={<BerriStill key={`${pose}-${replay}`} pose={pose} wear={wear} art={view.snapshot.berriGrowth ? stageArt(view.snapshot.berriGrowth.stage, pose) : null} className={`world-berri-video${floating ? " is-floating" : ""}`} />} />
        <span className="berri-home-open pill">{b.open} <ArrowRight size={14} aria-hidden /></span>
      </button>
      <h2 id="berri-home-title" className="sr-only">{b.eyebrow}</h2>
      <BerripopSpeechBubble tail="top">
        {feeding ? b.yum : appetite.hunger === "full" && fullMessage ? fullMessage : b.hunger[appetite.hunger]}
        {!feeding && !full && (
          <button type="button" className="btn btn--primary btn--sm berri-feed-cta" onClick={() => setFeedOpen(true)}>
            <Star size={15} fill="currentColor" aria-hidden /> {b.feedCta}
          </button>
        )}
      </BerripopSpeechBubble>
      {feedOpen && (
        <Sheet title={b.feedLabel} kicker={b.feedKicker} onClose={() => setFeedOpen(false)}>
          <div className="berri-feed-menu">
            {(["question", "checkin", "moment"] as const).map(meal => {
              const Icon = eaten.has(meal) ? Check : ICON[meal];
              return (
                <button key={meal} type="button" className={`berri-feed-option ${eaten.has(meal) ? "is-eaten" : ""}`} disabled={eaten.has(meal)} onClick={() => { setFeedOpen(false); onFeed(meal); }}>
                  <span className="berri-feed-option-icon"><Icon size={20} strokeWidth={2.4} aria-hidden /></span>
                  <span className="berri-feed-option-text"><strong>{b.meals[meal]}</strong><span>{eaten.has(meal) ? t(b.eaten, { meal: b.meals[meal] }) : b.feedHints[meal]}</span></span>
                  {!eaten.has(meal) && <ArrowRight size={18} aria-hidden />}
                </button>
              );
            })}
          </div>
        </Sheet>
      )}
      {/* Today's bites and the treasure chest together: every bite is a star for the chest. */}
      <button type="button" className="berri-bites" onClick={() => onChest?.("home")} disabled={!onChest} aria-label={`${full ? b.bitesFull : t(b.bites, { n: bites, total: MEALS_PER_DAY })}. ${b.chest}`}>
        <span className="berri-bites-stars" aria-hidden>
          {Array.from({ length: MEALS_PER_DAY }, (_, i) => (
            <i key={i} className={`${i < bites ? "is-on" : ""} ${feeding && i === bites - 1 ? "is-new" : ""}`}>
              <Star size={18} strokeWidth={2.2} fill={i < bites ? "currentColor" : "none"} />
            </i>
          ))}
        </span>
        <span className="berri-bites-text" aria-live="polite">
          <strong>{full ? b.bitesFull : t(b.bites, { n: bites, total: MEALS_PER_DAY })}</strong>
          <span>{starterHint ? b.starter.hint : b.bitesHint}</span>
        </span>
        {onChest && (
          <span className="berri-bites-chest">
            <Gift size={16} strokeWidth={2.4} aria-hidden /> {view.snapshot.wardrobe?.balance ?? 0} <ArrowRight size={15} aria-hidden />
          </span>
        )}
      </button>
      {starterCard && onChest && (
        <div className="berri-starter">
          <p className="berri-starter-title">{t(b.starter.title, { n: STARTER_STARS })}</p>
          <p className="berri-starter-body">{b.starter.body}</p>
          <button type="button" className="btn btn--primary" onClick={() => onChest("starter")}>{b.starter.cta}</button>
        </div>
      )}
      {w?.surprise && <SurpriseBox today={view.today} surprise={w.surprise} />}
      <details className="berri-home-how">
        <summary><Info size={15} aria-hidden /> {b.howTitle}</summary>
        <ul>{[b.intro, ...b.how].map(line => <li key={line}>{line}</li>)}</ul>
      </details>
      {treat && <BerriTreat clip={sprout ? stageScene("sprout", "eat", world.scene) : null} onDone={() => setTreat(false)} />}
    </section>
  );
}
