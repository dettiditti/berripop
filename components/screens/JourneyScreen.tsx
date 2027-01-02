"use client";

import { useState } from "react";
import { ArrowDown, ArrowRight, Check, Clock, Info, Lock, PartyPopper, RefreshCw, Sparkles, Sprout, Trophy, Users } from "lucide-react";
import { CHAPTERS, chapterNodes, chapterOf, chapterWeeks, journeyNodes } from "@/lib/content";
import { didJourneyDay, journeyDaysOf, type JourneyStopState } from "@/lib/domain/rules";
import { useI18n } from "@/lib/i18n/client";
import { questionText, weekText, stopTitle } from "@/lib/i18n/content";
import { goalNodes, goalQuestion } from "@/lib/journey/goal";
import { HOME_COPY } from "@/lib/homeLayout";
import { prefersReducedMotion } from "@/lib/motion";
import AchievementBadge from "../AchievementBadge";
import WeeklyRecap from "../WeeklyRecap";
import XPProgress from "../XPProgress";
import CirclePicker from "../circle/CirclePicker";
import JourneyMap, { type JourneyMapDef } from "../JourneyMap";
import { Sheet } from "../Modals";
import type { ScreenProps } from "./types";

/**
 * Utazás: the member's own journey, built from their goals when they have
 * one, otherwise the built-in journey. In a circle, "shared" mode shows the
 * built-in journey the circle walks together.
 */
export default function JourneyScreen({ view, run, notify, go, startQuest, openQuestion, onNewCircle, journeyMode, openJourney, buildJourney, journeyBuilding, journeyTranslating }: ScreenProps) {
  const { d, t, num, plural, locale } = useI18n();
  const j = d.journey;
  const h = HOME_COPY[locale === "en" ? "en" : "hu"];
  const { circle, goalJourney, goalState } = view;
  const [stop, setStop] = useState<number | null>(null);
  const goalMode = !!goalJourney && !!goalState && !(circle && journeyMode === "shared");
  // The built-in journey comes in chapters; the one with today's stop opens, earlier ones can be revisited.
  const openChapter = chapterOf(view.journey.next?.day ?? journeyNodes.length);
  // Picked by hand, in this circle: another circle opens at its own chapter.
  const [picked, setPicked] = useState<{ circle?: string; n: number } | null>(null);
  const chapter = picked && picked.circle === circle?.id ? picked.n : openChapter;
  const allDone = !view.journey.next;
  const goalDone = goalMode && !goalState.next;

  const def: JourneyMapDef = goalMode
    ? {
        done: goalJourney.done,
        state: goalState,
        title: day => goalJourney.days.find(x => x.day === day)?.title ?? t(j.day, { n: day }),
        week: w => {
          const wk = goalJourney.weeks.find(x => x.week === w);
          return { theme: wk?.theme ?? t(j.weekLabel, { n: w }), tagline: wk?.tagline ?? "", topics: [] };
        },
        shared: false,
      }
    : { done: view.myJourney, state: view.journey, title: day => stopTitle(view, day, d), week: w => weekText(d, w), shared: !!circle, weeks: chapterWeeks(chapter) };

  const nodes = goalMode ? goalNodes : chapterNodes(chapter);
  const doneCount = nodes.filter(n => def.done[n.day]).length;
  const weeksDone = (goalMode ? [1, 2, 3] : chapterWeeks(chapter)).filter(w => nodes.filter(n => n.week === w).every(n => def.done[n.day])).length;

  function open(day: number, state: JourneyStopState) {
    if (state === "tomorrow") notify(j.toastTomorrow);
    else if (state === "locked") notify(t(j.toastLocked, { day }));
    else setStop(day);
  }

  return (
    <div className="stack">
      <header className="page-head">
        <div>
          <span className="eyebrow">{goalMode ? j.eyebrowGoals : circle && circle.members.length > 1 ? j.eyebrowShared : j.eyebrowYours}</span>
          <h1>{j.title}</h1>
          <p>{goalMode ? t(j.goalIntro, { goals: goalJourney.goals.join(" · ") }) : j.intro}</p>
        </div>
      </header>

      <button type="button" className="card card--tight path-goals-link lift" onClick={() => go("goals")}>
        <span aria-hidden><Sprout size={20} /></span> <strong>{d.navigation.goals}</strong> <ArrowRight size={17} aria-hidden />
      </button>
      <button type="button" className="card card--tight path-goals-link path-goals-link--sun lift" onClick={() => document.getElementById("path-progress")?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" })}>
        <span aria-hidden><Trophy size={20} /></span> <strong>{h.progress}<small className="muted">{h.progressSub}</small></strong> <ArrowDown size={17} aria-hidden />
      </button>

      {circle && goalJourney && (
        <div className="segmented" role="tablist" aria-label={j.title}>
          {(["own", "shared"] as const).map(m => (
            <button key={m} role="tab" aria-selected={(m === "own") === goalMode} className={`segmented-option ${(m === "own") === goalMode ? "is-active" : ""}`} onClick={() => { setStop(null); openJourney(m); }}>
              {m === "own" ? <Sprout size={15} /> : <Users size={15} />} {m === "own" ? j.modeOwn : j.modeShared}
            </button>
          ))}
        </div>
      )}

      {/* The shared journey of the chosen circle: who is where. */}
      {!goalMode && circle && <CirclePicker view={view} run={run} onNew={onNewCircle} />}
      {!goalMode && circle && circle.members.length > 1 && (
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

      {!goalMode && (
        <div className="segmented segmented--3" role="tablist" aria-label={j.chaptersAria}>
          {Array.from({ length: CHAPTERS }, (_, i) => i + 1).map(c => (
            <button
              key={c} role="tab" aria-selected={c === chapter} disabled={c > openChapter}
              title={c > openChapter ? t(j.chapterLocked, { n: c }) : undefined}
              className={`segmented-option ${c === chapter ? "is-active" : ""}`}
              onClick={() => { setStop(null); setPicked({ circle: circle?.id, n: c }); }}
            >
              {c > openChapter && <Lock size={13} />} {t(j.chapterLabel, { n: c })}
            </button>
          ))}
        </div>
      )}

      {journeyBuilding || (goalMode && journeyTranslating) ? (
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
      ) : goalMode && goalJourney.outdated ? (
        <section className="card journey-nudge stack-sm">
          <h2>{j.outdatedTitle}</h2>
          <p className="muted">{j.outdatedBody}</p>
          <button className="btn btn--ghost btn--sm" onClick={buildJourney}><RefreshCw size={15} /> {j.outdatedCta}</button>
        </section>
      ) : !goalJourney && journeyMode !== "shared" ? (
        view.snapshot.progress.canBuildJourney ? (
          <section className="card journey-nudge stack-sm">
            <span className="eyebrow"><Sparkles size={13} /> {j.eyebrowGoals}</span>
            <h2>{j.buildTitle}</h2>
            <p className="muted">{circle ? j.buildBodyCircle : j.buildBody}</p>
            <button className="btn btn--primary btn--sm" onClick={buildJourney}>{j.buildCta} <ArrowRight size={16} /></button>
          </section>
        ) : (
          <section className="card journey-nudge stack-sm">
            <h2>{j.noGoalsTitle}</h2>
            <p className="muted">{j.noGoalsBody}</p>
            <button className="btn btn--ghost btn--sm" onClick={() => go("goals")}><Sprout size={15} /> {j.noGoalsCta}</button>
          </section>
        )
      ) : null}

      {!goalMode && allDone && (
        <section className="card journey-nudge stack-sm">
          <span className="eyebrow"><PartyPopper size={13} /> {j.title}</span>
          <h2>{j.allDoneTitle}</h2>
          <p className="muted">{j.allDoneBody}</p>
        </section>
      )}

      {!goalMode && <h2 className="journey-chapter-title">{t(j.chapterLabel, { n: chapter })} · {j.chapters[chapter - 1]}</h2>}
      <div className="card card--tight journey-summary">
        <div><strong className="tabular">{num(doneCount)}</strong><span>{j.stopsDone}</span></div>
        {def.shared && circle ? (
          <div><strong className="tabular">{num(view.facts.sharedDays)}</strong><span>{j.doneTogether}</span></div>
        ) : (
          <div><strong className="tabular">{num(weeksDone)}</strong><span>{j.weeksDone}</span></div>
        )}
        <div><strong className="tabular">{num(nodes.length - doneCount)}</strong><span>{j.toGo}</span></div>
      </div>
      <details className="card journey-rules">
        <summary><Info size={16} /> {j.rulesTitle}</summary>
        <ul>
          <li>{j.rulesIndividual}</li>
          {goalMode ? <li>{j.rulesGoal}</li> : def.shared ? <li>{j.rulesShared}</li> : <li>{j.rulesOwn}</li>}
          <li>{j.rulesPace}</li>
        </ul>
      </details>
      <JourneyMap view={view} def={def} onOpen={open} />

      <section id="path-progress" className="home-group" aria-labelledby="path-progress-title">
        <div className="home-group-head"><h2 id="path-progress-title">{h.progress}</h2></div>
        <section className="card progress-card">
          <XPProgress xp={view.xp} label={`${d.dashboard.myXp} · ${num(view.xp)} XP`} />
          {view.nextAchievement && (
            <div className="home-next-badge">
              <span className="shared-progress-label">{d.home.upNext}</span>
              <AchievementBadge def={view.nextAchievement.def} unlocked={false} current={view.nextAchievement.current} />
            </div>
          )}
        </section>
        <WeeklyRecap view={view} />
      </section>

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
