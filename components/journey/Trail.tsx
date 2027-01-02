"use client";

import type { ReactNode } from "react";
import { ArrowLeft, ArrowRight, Check, Gift, Trophy, Users } from "lucide-react";
import { chapterOf, journeyNodes } from "@/lib/content";
import { didJourneyDay, type journeyStateFor, type JourneyStopState } from "@/lib/domain/rules";
import type { View } from "@/lib/domain/view";
import { useI18n } from "@/lib/i18n/client";
import { TRAIL_COPY, TRAIL_HEIGHT, trailCurve, trailPoint } from "@/lib/journey/trail";
import { BerriStill } from "../berripop/BerriVideo";

/** Which journey to draw: the built-in one (with circle members) or the member's goal journey. */
export type TrailDef = {
  done: Record<number, string>;
  state: ReturnType<typeof journeyStateFor>;
  title: (day: number) => string;
  week: (week: number) => { theme: string; tagline: string; topics: string[] };
  /** Show circle members' progress and shared days (built-in journey in a circle). */
  shared: boolean;
  /** The member's own goal journey: it has no chapters. */
  goal: boolean;
};

/**
 * One week of the journey as a coloured trail from the bottom up, with Berri
 * on today's stop. Each stop shows the member's own state and, on the circle's
 * journey, how many members finished it and a badge once the whole circle has.
 */
export default function Trail({ view, def, week, weeks, onWeek, onOpen, children }: {
  view: View; def: TrailDef; week: number; weeks: number[]; onWeek: (week: number) => void; onOpen: (day: number, state: JourneyStopState) => void;
  /** Under the week's words, above the trail: starting today's stop. */
  children?: ReactNode;
}) {
  const { d, t, locale } = useI18n();
  const c = TRAIL_COPY[locale === "en" ? "en" : "hu"];
  const j = d.journey;
  const circle = def.shared ? view.circle : null;
  const total = circle?.members.length ?? 1;
  const text = def.week(week);
  const nodes = journeyNodes.filter(n => n.week === week);
  const chapter = chapterOf(nodes[0].day);
  const weekDone = nodes.every(n => def.done[n.day]);
  const sharedWeekDone = !!circle && nodes.every(n => circle.sharedJourney[n.day]);
  // Days done within the 21 this week belongs to.
  const span = journeyNodes.filter(n => chapterOf(n.day) === chapter);
  const spanDone = span.filter(n => def.done[n.day]).length;
  const at = weeks.indexOf(week);
  const lit = (i: number) => (i < 6 ? !!def.done[nodes[i + 1].day] : weekDone);
  const trophy = trailPoint(7);

  return (
    <section className="trail" aria-label={t(j.weekAria, { n: week, theme: text.theme })}>
      <header className="trail-head">
        <div className="trail-nav">
          <button type="button" className="trail-arrow" aria-label={c.prev} disabled={at <= 0} onClick={() => onWeek(weeks[at - 1])}><ArrowLeft size={18} /></button>
          <span className="eyebrow">{def.goal ? j.eyebrowGoals : t(j.chapterLabel, { n: chapter })} · {t(j.weekLabel, { n: week })}</span>
          <button type="button" className="trail-arrow" aria-label={c.next} disabled={at >= weeks.length - 1} onClick={() => onWeek(weeks[at + 1])}><ArrowRight size={18} /></button>
        </div>
        <h2>{text.theme}</h2>
        {text.tagline && <p>{text.tagline}</p>}
        {text.topics.length > 0 && <p className="trail-topics">{text.topics.join(" · ")}</p>}
        <span className="bar bar--thin tone-mint"><span style={{ width: `${(spanDone / span.length) * 100}%` }} /></span>
        <small>{c.done(spanDone, span.length)}</small>
        {children}
      </header>

      <div className="trail-path" style={{ height: TRAIL_HEIGHT }}>
        <svg viewBox={`0 0 100 ${TRAIL_HEIGHT}`} preserveAspectRatio="none" className="trail-art" aria-hidden>
          <path className="trail-hill trail-hill--back" d={`M0 ${TRAIL_HEIGHT - 76} Q25 ${TRAIL_HEIGHT - 122} 52 ${TRAIL_HEIGHT - 88} T100 ${TRAIL_HEIGHT - 104} V${TRAIL_HEIGHT} H0Z`} />
          <path className="trail-hill" d={`M0 ${TRAIL_HEIGHT - 40} Q32 ${TRAIL_HEIGHT - 76} 62 ${TRAIL_HEIGHT - 46} T100 ${TRAIL_HEIGHT - 56} V${TRAIL_HEIGHT} H0Z`} />
          {nodes.map((n, i) => <path key={n.id} className="trail-line" d={trailCurve(i)} />)}
          {nodes.map((n, i) => lit(i) && <path key={n.id} className="trail-line is-lit" d={trailCurve(i)} />)}
        </svg>

        <ol>
          {nodes.map((n, i) => {
            const state = def.state.stateOf(n.day);
            const p = trailPoint(i);
            const here = state === "current" || state === "tomorrow";
            const membersDone = circle ? circle.members.filter(m => didJourneyDay(circle, m.id, n.day)).length : 0;
            const together = !!circle?.sharedJourney[n.day];
            const title = def.title(n.day);
            return (
              <li key={n.id} style={{ left: `${p.x}%`, top: p.y }} className={here ? "is-here" : undefined}>
                {here && <BerriStill pose={state === "current" ? "hi" : "calm"} className="trail-berri" />}
                <button
                  type="button"
                  className={`trail-stop is-${state} ${n.kind === "challenge" ? "is-challenge" : ""} ${together ? "is-together" : ""}`}
                  onClick={() => onOpen(n.day, state)}
                  aria-label={`${t(j.nodeAria[state], { day: n.day, topic: title })}${total > 1 ? `. ${t(d.dashboard.journeyMembers, { done: membersDone, total })}` : ""}${together ? `. ${j.doneTogether}` : ""}`}
                >
                  {state === "done" ? <Check size={22} strokeWidth={3.4} /> : n.kind === "challenge" ? <Gift size={here ? 28 : 22} strokeWidth={2.6} /> : n.day}
                  {together && <span className="together-badge" aria-hidden><Users size={11} strokeWidth={3} /></span>}
                </button>
                {here ? (
                  <button type="button" tabIndex={-1} aria-hidden className={`trail-bubble ${p.x > 50 ? "on-left" : "on-right"}`} onClick={() => onOpen(n.day, state)}>
                    <small>{state === "current" ? c.today : c.tomorrow} · {t(j.day, { n: n.day })}{total > 1 && membersDone > 0 ? ` · ${membersDone}/${total}` : ""}</small>
                    <strong>{title}</strong>
                  </button>
                ) : total > 1 && membersDone > 0 && !together ? <small className="trail-count" aria-hidden>{membersDone}/{total}</small> : null}
              </li>
            );
          })}
          <li style={{ left: `${trophy.x}%`, top: trophy.y }}>
            <span className={`trail-trophy ${sharedWeekDone ? "is-done" : weekDone ? "is-mine" : ""}`}>
              <Trophy size={20} strokeWidth={2.6} aria-hidden />
              {sharedWeekDone && week <= 3 ? d.gamification.milestones[`shared-week-${week}` as "shared-week-1"].done : weekDone ? t(j.weekDone, { n: week }) : t(j.milestone, { theme: text.theme })}
            </span>
          </li>
        </ol>
      </div>
    </section>
  );
}
