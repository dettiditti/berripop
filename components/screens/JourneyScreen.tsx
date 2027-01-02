"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Check, Clock, Info, PartyPopper, RefreshCw, Sparkles, Sprout, Trophy, Users } from "lucide-react";
import { chapterNodes, chapterOf, chapterWeeks, journeyNodes } from "@/lib/content";
import { didJourneyDay, journeyDaysOf, type JourneyStopState } from "@/lib/domain/rules";
import { HOME_COPY } from "@/lib/homeLayout";
import { useI18n } from "@/lib/i18n/client";
import { questionText, weekText, stopTitle } from "@/lib/i18n/content";
import { goalNodes, goalQuestion, goalRef } from "@/lib/journey/goal";
import { openFold } from "@/lib/openFold";
import { currentWeek, openWeeks, TRAIL_COPY } from "@/lib/journey/trail";
import AchievementBadge from "../AchievementBadge";
import CirclePicker from "../circle/CirclePicker";
import GoalsSection, { type GoalsData } from "../journey/GoalsSection";
import Trail, { type TrailDef } from "../journey/Trail";
import { Sheet } from "../Modals";
import WeeklyRecap from "../WeeklyRecap";
import XPProgress from "../XPProgress";
import type { ScreenProps } from "./types";

/**
 * Utam: the week's trail with today's stop, the member's goals and their
 * progress in one place. "Saját" is the journey built from the goals, or the
 * built-in one without a circle; "Közös" is the built-in journey the chosen
 * circle walks together.
 */
export default function JourneyScreen({ view, run, notify, go, startQuest, openQuestion, onNewCircle, journeyMode, openJourney, buildJourney, journeyBuilding, journeyTranslating, goals, showGoals = false }: ScreenProps & {
  goals: GoalsData;
  /** Opened for the goals ("Céljaim"): they are scrolled into view. */
  showGoals?: boolean;
}) {
  const { d, t, num, plural, locale } = useI18n();
  const l = locale === "en" ? "en" : "hu";
  const c = TRAIL_COPY[l];
  const h = HOME_COPY[l];
  const j = d.journey;
  const { circle, goalJourney, goalState } = view;
  const shared = !!circle && journeyMode === "shared";
  const goalMode = !shared && !!goalJourney && !!goalState;
  // In a circle the built-in journey is the circle's: "Saját" is empty until the member has one from their goals.
  const ownEmpty = !!circle && !shared && !goalMode;
  const [stop, setStop] = useState<number | null>(null);
  const [addRequest, setAddRequest] = useState(0);
  useEffect(() => {
    if (!showGoals) return;
    const frame = window.requestAnimationFrame(() => document.getElementById("path-goals")?.scrollIntoView({ block: "start" }));
    return () => window.cancelAnimationFrame(frame);
  }, [showGoals]);

  const def: TrailDef = goalMode
    ? {
        done: goalJourney.done,
        state: goalState,
        title: day => goalJourney.days.find(x => x.day === day)?.title ?? t(j.day, { n: day }),
        week: w => {
          const wk = goalJourney.weeks.find(x => x.week === w);
          return { theme: wk?.theme ?? t(j.weekLabel, { n: w }), tagline: wk?.tagline ?? "", topics: [] };
        },
        shared: false,
        goal: true,
      }
    : { done: view.myJourney, state: view.journey, title: day => stopTitle(view, day, d), week: w => weekText(d, w), shared, goal: false };

  const next = def.state.next;
  const allDone = !goalMode && !next;
  const goalDone = goalMode && !next;
  // The week with today's stop opens; the others can be paged to. A pick belongs to one journey.
  const journeyKey = goalMode ? goalJourney.id : shared ? circle!.id : "built-in";
  const [picked, setPicked] = useState<{ key: string; week: number } | null>(null);
  const week = picked?.key === journeyKey ? picked.week : currentWeek(goalMode ? goalNodes : journeyNodes, next?.day);
  const chapter = goalMode ? 1 : chapterOf(journeyNodes.find(n => n.week === week)!.day);
  const nodes = goalMode ? goalNodes : chapterNodes(chapter);
  const doneCount = nodes.filter(n => def.done[n.day]).length;
  const weeksDone = (goalMode ? [1, 2, 3] : chapterWeeks(chapter)).filter(w => nodes.filter(n => n.week === w).every(n => def.done[n.day])).length;

  function open(day: number, state: JourneyStopState) {
    if (state === "tomorrow") notify(j.toastTomorrow);
    else if (state === "locked") notify(t(j.toastLocked, { day }));
    else setStop(day);
  }
  const startDay = (day: number) => (goalMode ? startQuest(goalRef(goalJourney.id, day), { kind: "goal", day }) : startQuest(view.journeyRef(day), { kind: "journey", day }));
  const busy = journeyBuilding || (goalMode && journeyTranslating);

  return (
    <div className="stack">
      <header className="page-head">
        <div>
          <span className="eyebrow">{goalMode ? j.eyebrowGoals : shared && circle.members.length > 1 ? j.eyebrowShared : j.eyebrowYours}</span>
          <h1>{j.title}</h1>
        </div>
      </header>

      {circle && (
        <div className="chip-row" role="tablist" aria-label={j.title}>
          {(["own", "shared"] as const).map(m => (
            <button key={m} type="button" role="tab" aria-selected={(m === "shared") === shared} className={`chip ${(m === "shared") === shared ? "is-active" : ""}`} onClick={() => { setStop(null); openJourney(m); }}>
              {m === "own" ? c.own : c.shared}
            </button>
          ))}
        </div>
      )}
      {shared && <CirclePicker view={view} run={run} onNew={onNewCircle} />}

      {busy ? (
        <section className="card journey-nudge stack-sm" aria-live="polite">
          <span className="eyebrow"><Sparkles size={13} /> {j.eyebrowGoals}</span>
          <p>{journeyBuilding ? j.building : j.translating}</p>
        </section>
      ) : goalDone ? (
        <section className="card journey-nudge stack-sm">
          <span className="eyebrow"><PartyPopper size={13} /> {j.eyebrowGoals}</span>
          <h2>{j.goalNextTitle}</h2>
          <p className="muted">{j.goalNextBody}</p>
          <button className="btn btn--primary btn--sm" onClick={buildJourney}>{j.goalNextCta} <ArrowRight size={16} /></button>
        </section>
      ) : allDone && !ownEmpty ? (
        <section className="card journey-nudge stack-sm">
          <span className="eyebrow"><PartyPopper size={13} /> {j.title}</span>
          <h2>{j.allDoneTitle}</h2>
          <p className="muted">{j.allDoneBody}</p>
        </section>
      ) : null}

      {ownEmpty ? <p className="muted">{c.ownEmpty}</p> : (
        <>
          <Trail view={view} def={def} week={week} weeks={openWeeks(goalMode, chapterOf(next?.day ?? journeyNodes.length))} onWeek={w => setPicked({ key: journeyKey, week: w })} onOpen={open}>
          {next && def.state.stateOf(next.day) === "current" && (
            <button type="button" className="btn btn--primary btn--block trail-cta" onClick={() => startDay(next.day)}>{t(d.dashboard.journeyStart, { n: next.day })} <ArrowRight size={18} /></button>
          )}
          </Trail>
        </>
      )}

      {/* The shared journey of the chosen circle: who is where. */}
      {shared && circle.members.length > 1 && (
        <section className="card card--tight journey-walkers" aria-labelledby="journey-walkers-title">
          <h2 id="journey-walkers-title">{t(j.walkersTitle, { circle: circle.name })}</h2>
          <ul>
            {circle.members.map(m => (
              <li key={m.id}>
                <span className="avatar tone-purple" aria-hidden>{(m.name || d.common.you)[0]?.toUpperCase()}</span>
                <strong>{m.isMe ? d.common.you : m.name || d.common.you}</strong>
                <span>{plural(j.walkersDone, journeyDaysOf(circle, m.id))}</span>
              </li>
            ))}
          </ul>
          {view.snapshot.circles.length > 1 && <p className="muted">{j.walkersNote}</p>}
        </section>
      )}

      {!shared && (
        <GoalsSection goals={goals} run={run} notify={notify} addRequest={addRequest} empty={circle ? undefined : j.noGoalsBody}>
          {busy ? null : goalMode && goalJourney.outdated ? (
            <section className="card journey-nudge stack-sm">
              <h3>{j.outdatedTitle}</h3>
              <p className="muted">{j.outdatedBody}</p>
              <button className="btn btn--ghost btn--sm" onClick={buildJourney}><RefreshCw size={15} /> {j.outdatedCta}</button>
            </section>
          ) : goalJourney || goals.account.goals.length === 0 ? null : view.snapshot.progress.canBuildJourney ? (
            <section className="card journey-nudge stack-sm">
              <span className="eyebrow"><Sparkles size={13} /> {j.eyebrowGoals}</span>
              <h3>{j.buildTitle}</h3>
              <p className="muted">{circle ? j.buildBodyCircle : j.buildBody}</p>
              <button className="btn btn--primary btn--sm" onClick={buildJourney}>{j.buildCta} <ArrowRight size={16} /></button>
            </section>
          ) : (
            <section className="card journey-nudge stack-sm">
              <h3>{j.noGoalsTitle}</h3>
              <p className="muted">{j.noGoalsBody}</p>
              <button className="btn btn--primary btn--sm" onClick={() => setAddRequest(n => n + 1)}><Sprout size={15} /> {j.noGoalsCta}</button>
            </section>
          )}
        </GoalsSection>
      )}

      <section id="path-progress" className="home-group" aria-labelledby="path-progress-title">
        <div className="home-group-head"><h2 id="path-progress-title">{h.progress}</h2></div>
        <section className="card progress-card">
          <XPProgress xp={view.xp} label={`${d.dashboard.myXp} · ${num(view.xp)} XP`} />
          {!ownEmpty && (
            <div className="journey-summary">
              <div><strong className="tabular">{num(doneCount)}</strong><span>{j.stopsDone}</span></div>
              {shared ? (
                <div><strong className="tabular">{num(view.facts.sharedDays)}</strong><span>{j.doneTogether}</span></div>
              ) : (
                <div><strong className="tabular">{num(weeksDone)}</strong><span>{j.weeksDone}</span></div>
              )}
              <div><strong className="tabular">{num(nodes.length - doneCount)}</strong><span>{j.toGo}</span></div>
            </div>
          )}
          {view.nextAchievement && (
            <div className="home-next-badge">
              <span className="shared-progress-label">{d.home.upNext}</span>
              <AchievementBadge def={view.nextAchievement.def} unlocked={false} current={view.nextAchievement.current} />
            </div>
          )}
          <button type="button" className="self-row path-badges" onClick={() => { go("profile"); openFold("profile-badges"); }}>
            <span className="self-row-icon" aria-hidden><Trophy size={20} /></span>
            <span><strong>{c.badges}</strong><small className="muted">{c.badgesSub}</small></span>
            <ArrowRight size={17} aria-hidden />
          </button>
        </section>
        <WeeklyRecap view={view} />
      </section>

      <details className="card journey-rules">
        <summary><Info size={16} /> {j.rulesTitle}</summary>
        <ul>
          <li>{j.intro}</li>
          <li>{j.rulesIndividual}</li>
          {goalMode ? <li>{j.rulesGoal}</li> : shared ? <li>{j.rulesShared}</li> : <li>{j.rulesOwn}</li>}
          <li>{j.rulesPace}</li>
        </ul>
      </details>

      {stop && (goalMode ? <GoalStop day={stop} {...{ view, startQuest, openQuestion }} onClose={() => setStop(null)} /> : <SharedStop day={stop} {...{ view, startQuest, openQuestion }} onClose={() => setStop(null)} />)}
    </div>
  );
}

type StopProps = Pick<ScreenProps, "view" | "startQuest" | "openQuestion"> & { day: number; onClose: () => void };

function GoalStop({ view, day, startQuest, openQuestion, onClose }: StopProps) {
  const { d, t } = useI18n();
  const j = d.journey;
  const gj = view.goalJourney!;
  const gd = gj.days.find(x => x.day === day);
  if (!gd) return null;
  const q = goalQuestion(gj.id, gd);
  const done = !!gj.done[day];
  return (
    <Sheet kicker={`${t(j.day, { n: day })} · ${d.themes[gd.theme].name}`} title={gd.title} onClose={onClose}>
      <p className="muted">{gd.kind === "challenge" ? j.instructions.challenge : j.instructions.quest}</p>
      <p className="stop-question">{gd.prompt}</p>
      {done && <p className="tag tag--mint"><Check size={13} strokeWidth={3} /> {d.dashboard.memberDone}</p>}
      <div className="sheet-actions">
        {view.answerFor(q.id) && <button className="btn btn--ghost" onClick={() => { onClose(); openQuestion(q.id); }}>{j.open}</button>}
        <button className="btn btn--primary" onClick={() => { onClose(); startQuest(q.id, { kind: "goal", day }); }}>
          {done ? j.revisit : j.start} <ArrowRight size={16} />
        </button>
      </div>
    </Sheet>
  );
}

function SharedStop({ view, day, startQuest, openQuestion, onClose }: StopProps) {
  const { d, t } = useI18n();
  const j = d.journey;
  const { circle } = view;
  const node = journeyNodes.find(n => n.day === day);
  // The question this member answered the day with (an easier stand-in, or the first journey's), or gets today.
  const ref = node ? view.journeyRef(node.day) : undefined;
  const deeperRef = node ? view.deeperFor(node.day) : null;
  const question = ref ? view.question(ref) : null;
  if (!node || !ref || !question) return null;
  return (
    <Sheet kicker={`${t(j.day, { n: node.day })} · ${d.themes[question.theme].name}`} title={stopTitle(view, node.day, d)} onClose={onClose}>
      <p className="muted">{node.kind === "challenge" ? j.instructions.challenge : j.instructions.quest}</p>
      <p className="stop-question">{questionText(question, d)}</p>
      {circle && <div className="stop-members">
        <span className="field-label">{j.whoDone}</span>
        <ul>
          {circle.members.map(m => {
            const done = didJourneyDay(circle, m.id, node.day);
            return (
              <li key={m.id} className={done ? "is-done" : ""}>
                {done ? <Check size={14} strokeWidth={3} /> : <Clock size={14} />}
                <span>{m.name || d.common.you}{m.isMe ? ` (${d.common.you})` : ""}</span>
                <small>{done ? d.dashboard.memberDone : d.dashboard.memberNotYet}</small>
              </li>
            );
          })}
        </ul>
        {circle.sharedJourney[node.day] ? (
          <p className="tag tag--sun"><Users size={13} /> {j.doneTogether}</p>
        ) : circle.members.length < 2 ? <p className="muted">{j.soloShared}</p> : null}
      </div>}
      {!circle && view.myJourney[node.day] && <p className="tag tag--mint"><Check size={13} strokeWidth={3} /> {d.dashboard.memberDone}</p>}
      <div className="sheet-actions">
        <button className="btn btn--ghost" onClick={() => { onClose(); openQuestion(ref); }}>{j.open}</button>
        {deeperRef && <button className="btn btn--ghost" onClick={() => { onClose(); startQuest(deeperRef, { kind: "bonus" }); }}>{d.today.deeperLabel}</button>}
        <button className="btn btn--primary" onClick={() => { onClose(); startQuest(ref, { kind: "journey", day: node.day }); }}>
          {view.myJourney[node.day] ? j.revisit : j.start} <ArrowRight size={16} />
        </button>
      </div>
    </Sheet>
  );
}
