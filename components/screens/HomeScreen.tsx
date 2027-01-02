"use client";

import { useEffect, useState } from "react";
import { ArrowRight, CalendarHeart, Check, Clock, Compass, HeartHandshake, Lightbulb, Lock, NotebookPen, Sparkles, Sprout, UserPlus, Users } from "lucide-react";
import { chapterNodes, chapterOf, journeyNodes } from "@/lib/content";
import { berripopSays, type MessageKey } from "@/lib/berripop-messages";
import { pathStartsToday, recommendNext } from "@/lib/domain/next";
import { didJourneyDay } from "@/lib/domain/rules";
import type { View } from "@/lib/domain/view";
import { useI18n } from "@/lib/i18n/client";
import type { AccountDTO } from "@/lib/domain/types";
import { questionText, stopTitle } from "@/lib/i18n/content";
import { getRelationshipStateAction, trackAction } from "@/lib/server/actions";
import { goalNodes, goalRef } from "@/lib/journey/goal";
import type { Meal } from "@/lib/berriHunger";
import { prefersReducedMotion } from "@/lib/motion";
import AchievementBadge from "../AchievementBadge";
import AdventCard from "../AdventCard";
import BerriGrowth from "../world/BerriGrowth";
import UpgradePrompt from "../billing/UpgradePrompt";
import { trialEndingWhen } from "@/lib/billing/trialEnding";
import MiniTestContinue from "../relationship/MiniTestContinue";
import HeardFrom from "../HeardFrom";
import TomorrowTeaser from "../TomorrowTeaser";
import { doneToday, inFirstDays, isFirstDay } from "@/lib/domain/dayOne";
import DayOneCard, { type DayOnePath } from "../DayOneCard";
import { isNativeApp } from "@/lib/native";
import RelationshipHomeCard from "../relationship/RelationshipHomeCard";
import CalmButton from "../calm/CalmButton";
import { HabitsCard, HabitsPopup } from "../habits/Habits";
import WhatsNew from "../habits/WhatsNew";
import ReviewAsk from "../ReviewAsk";
import { HOME_GROUPS, todayCount } from "@/lib/homeLayout";
import CheckinCard from "../checkin/CheckinCard";
import Feed from "../Feed";
import AnswerArrived from "../circle/AnswerArrived";
import CirclePicker from "../circle/CirclePicker";
import CircleKindAsk from "../circle/CircleKindAsk";
import StarChip from "../StarChip";
import ThemeToggle from "../ThemeToggle";
import StreakIndicator from "../StreakIndicator";
import ThemeGlyph from "../world/ThemeGlyph";
import BerriHome from "../world/BerriHome";
import WeeklyRecap from "../WeeklyRecap";
import XPProgress from "../XPProgress";
import GiftCard from "../GiftCard";
import PremiumShare from "../billing/PremiumShare";
import { canShare } from "@/lib/billing/share";
import { useNotes } from "../notes/NotesLayer";
import type { ScreenProps } from "./types";

/** Chooses Berripop's line from real state only. */
function greetingKey(view: View): MessageKey {
  const { facts, streak, circle } = view;
  if (facts.journeyDone >= journeyNodes.length) return "greeting.journeyDone";
  if (facts.answered === 0) return "greeting.first";
  if (streak.welcomeBack) return "greeting.welcomeBack";
  if (circle && circle.members.length > 1 && circle.daily.completedBy.length === circle.members.length) return "circle.together";
  if (streak.current >= 3 && streak.activeToday) return "greeting.streak";
  if (view.dailyDoneByMe) return "greeting.done";
  if (streak.restedYesterday) return "greeting.restDay";
  return "greeting.ready";
}

function Avatar({ name, tone = "purple", done }: { name: string; tone?: string; done?: boolean }) {
  return (
    <span className={`avatar avatar--sm tone-${tone} ${done ? "is-done" : ""}`} title={name}>
      {name[0]?.toUpperCase() ?? "?"}
      {done && <i className="avatar-check"><Check size={9} strokeWidth={4} /></i>}
    </span>
  );
}

const TONES = ["purple", "coral", "mint", "sky", "sun"];

/** Today ("Ma"): one recommended step first, the other options in one row, then progress and the circle. */
export default function HomeScreen({ view, run, notify, go, startQuest, openQuestion, onInvite, onNewCircle, openJourney, assessmentStatus, openAssessment, journeyBuilding, writeInJournal, covered, relationshipEnabled, dayOneReminder = "na", askReminder }: ScreenProps) {
  const { d, t, num, plural, locale } = useI18n();
  const h = d.dashboard;
  const td = d.today;
  const { circle } = view;
  const key = greetingKey(view);
  const daily = view.dailyQuestion;
  const members = circle?.members ?? [];
  const notes = useNotes();
  // Members who shared today's answer that this member has not answered yet (its words stay locked).
  const waiting = view.dailyRef ? view.sharedFor(view.dailyRef).filter(a => a.locked) : [];
  const together = members.length > 1;
  const memberTone = (id: string) => TONES[members.findIndex(m => m.id === id) % TONES.length];
  const step = recommendNext(view, assessmentStatus, journeyBuilding);
  const firstPathDay = pathStartsToday(view, assessmentStatus);
  const goalTitles = view.snapshot.account.goals.filter(g => g.status === "active").map(g => g.title);
  // Which recommended step people actually start (event name and step kind only).
  const started = () => void trackAction("today_step_started", step.kind).catch(() => {});

  // The journey Today follows: the member's own goal journey when there is one, otherwise the built-in one.
  const goal = view.goalJourney;
  const own = goal && view.goalState ? { state: view.goalState, done: goal.done, title: (n: number) => goal.days.find(x => x.day === n)?.title ?? "" } : null;
  const jState = own?.state ?? view.journey;
  const jNext = jState.next;
  // Progress within the current chapter (a goal journey is one chapter of 21 days).
  const chapter = own ? 1 : chapterOf(jNext?.day ?? journeyNodes.length);
  const jNodes = own ? goalNodes : chapterNodes(chapter);
  const jDone = jNodes.filter(n => (own?.done ?? view.myJourney)[n.day]).length;
  const startJourneyDay = (day: number) =>
    own ? startQuest(goalRef(goal!.id, day), { kind: "goal", day }) : startQuest(view.journeyRef(day), { kind: "journey", day });

  // Feeding Berri: today's question (or the next journey day), the check-in card, or a moment in the inner world.
  const toCheckin = () => document.getElementById("home-checkin")?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
  // Tomorrow's stop once today's is done: something to come back for.
  // A day done today with an easier question: its own, deeper question is offered, never required.
  const doneTodayDay = own ? null : journeyNodes.find(n => view.myJourney[n.day] === view.today)?.day ?? null;
  const deeperRef = doneTodayDay ? view.deeperFor(doneTodayDay) : null;
  const deeperQ = deeperRef ? view.question(deeperRef) : null;
  const tomorrow = jNext && jState.doneToday ? { day: jNext.day, title: own ? own.title(jNext.day) : stopTitle(view, jNext.day, d) } : null;
  // The treasure chest lives in the inner world: go there and bring it into view once it is on screen.
  const openChest = (from = "chip") => {
    void trackAction("chest_opened", from).catch(() => {});
    go("world");
    scrollToId("chest");
  };
  const feed = (meal: Meal) => {
    if (meal === "checkin") return toCheckin();
    if (meal === "moment") return go("world");
    if (view.dailyRef && !view.dailyDoneByMe) return startQuest(view.dailyRef, { kind: "daily" });
    if (jNext && !jState.doneToday) return startJourneyDay(jNext.day);
    if (view.dailyRef) return openQuestion(view.dailyRef);
    go("journal");
  };

  // A new member's first day: one step on the path (or making the path), a journal line, a reminder.
  const firstDay = isFirstDay(view);
  const dayOnePath: DayOnePath = jState.doneToday || view.dailyDoneByMe ? { state: "done" }
    : step.kind === "building" ? { state: "building" }
    : step.kind === "assessment" ? { state: "todo", label: "plan", start: openAssessment }
    : step.kind === "goal" || step.kind === "journey" ? { state: "todo", label: "path", start: () => startJourneyDay(step.day) }
    : step.kind === "daily" && view.dailyRef ? { state: "todo", label: "path", start: () => startQuest(view.dailyRef!, { kind: "daily" }) }
    : { state: "done" };
  // Read after mounting, so the server render and the first paint agree.
  const [native, setNative] = useState(false);
  useEffect(() => setNative(isNativeApp(navigator.userAgent)), []);

  const g = HOME_GROUPS[locale === "en" ? "en" : "hu"];
  const habits = view.snapshot.progress.habits ?? [];
  const todo = todayCount(doneToday(view), !!view.snapshot.progress.checkin, habits);

  return (
    <div className="stack">
      <header className="page-head home-head">
        <div>
          <span className="eyebrow">{td.eyebrow}</span>
          <h1>{view.snapshot.me.name ? t(td.titleNamed, { name: view.snapshot.me.name }) : td.title}</h1>
        </div>
        <div className="home-chips"><ThemeToggle /><StreakIndicator streak={view.streak} /><StarChip wardrobe={view.snapshot.wardrobe} onOpen={() => openChest()} /></div>
      </header>

      {/* News from the other person comes before everything else, and only until it is opened. */}
      <CirclePicker view={view} run={run} onNew={onNewCircle} />
      <AnswerArrived key={circle?.id} view={view} run={run} onOpen={openQuestion} />
      {/* December's main event: always first on Today, and it pops up on the first visit of the day. */}
      <AdventCard today={view.today} run={run} notify={notify} writeInJournal={writeInJournal} onWorld={() => go("world")} popup />
      <BerriGrowth growth={view.snapshot.berriGrowth} run={run} notify={notify} />

      {canShare(view.snapshot.account.entitlements) && <PremiumShare nudgeFor={view.me.id} notify={notify} onInvite={onInvite} />}
      <GiftCard account={view.snapshot.account} />
      <TrialEnding account={view.snapshot.account} />

      <BerriHome view={view} covered={!!covered} onWorld={() => go("world")} onChest={openChest} onFeed={feed} fullMessage={berripopSays(d, key, view.today, { n: view.streak.current })} />

      {firstDay && (
        <DayOneCard
          memberId={view.me.id}
          today={view.today}
          path={dayOnePath}
          journalDone={!!view.snapshot.progress.journaledToday}
          onJournal={writeInJournal}
          reminder={askReminder ? dayOneReminder : "na"}
          onReminder={() => askReminder?.()}
          native={native}
        />
      )}

      <WhatsNew activeDates={view.facts.myActiveDates} today={view.today} habits={habits} account={view.snapshot.account} run={run} />
      <HabitsPopup habits={habits} account={view.snapshot.account} today={view.today} run={run} name={view.snapshot.me.name} holdIntro={firstDay} />

      <section className="home-group" aria-labelledby="home-today-title">
        <div className="home-group-head"><h2 id="home-today-title">{g.today}</h2><span className="pill">{g.todayCount(todo.done, todo.total)}</span></div>
        <section className="quest-card" aria-labelledby="next-title">
          {step.kind === "daily" && daily && view.dailyRef ? (
            <>
              <span className="eyebrow"><ThemeGlyph theme={daily.theme} size={14} /> {circle ? h.dailyEyebrow : td.ownDailyEyebrow} · {d.themes[daily.theme].name}</span>
              <h2 id="next-title" className="quest-card-question-text">{questionText(daily, d)}</h2>
              {circle && (
                <div className="participation">
                  <div className="member-stack">
                    {members.map(m => <Avatar key={m.id} name={m.name || d.common.you} tone={memberTone(m.id)} done={circle.daily.completedBy.includes(m.id)} />)}
                  </div>
                  <span>{t(h.participation, { done: circle.daily.completedBy.length, total: members.length })}</span>
                </div>
              )}
              {waiting.length > 0 && <p className="waiting-for-you">{waiting.length === 1 ? t(h.waitingForYou, { name: view.memberName(waiting[0].authorId) }) : t(h.waitingForYouMany, { n: waiting.length })}</p>}
              <div className="quest-card-meta">
                <span className="pill"><Clock size={14} /> {plural(d.common.minutesShort, daily.minutes)}</span>
                <span className="pill"><Lock size={14} /> {d.home.quest.privateByDefault}</span>
              </div>
              <button className="btn btn--white btn--lg btn--block" onClick={() => { started(); startQuest(view.dailyRef!, { kind: "daily" }); }}>{h.answer} <ArrowRight size={20} /></button>
            </>
          ) : step.kind === "assessment" ? (
            <>
              <span className="eyebrow"><Compass size={14} /> {td.nextEyebrow}</span>
              <h2 id="next-title">{td.assessmentTitle}</h2>
              <p>{td.assessmentBody}</p>
              <button className="btn btn--white btn--lg btn--block" onClick={() => { started(); openAssessment(); }}>{step.resume ? td.assessmentResume : td.assessmentStart} <ArrowRight size={20} /></button>
            </>
          ) : step.kind === "building" ? (
            <>
              <span className="eyebrow"><Sparkles size={14} /> {d.journey.eyebrowGoals}</span>
              <h2 id="next-title" aria-live="polite">{td.buildingTitle}</h2>
              <p>{td.buildingBody}</p>
              <span className="building-bar" aria-hidden="true"><span /></span>
              {goalTitles.length > 0 && (
                <div className="building-goals">
                  <span className="shared-progress-label">{td.buildingGoals}</span>
                  <ul>{goalTitles.map(g => <li key={g}><Sprout size={14} /> {g}</li>)}</ul>
                </div>
              )}
              <span className="shared-progress-label">{td.buildingMeanwhile}</span>
              <div className="sheet-actions">
                <button className="btn btn--white" onClick={toCheckin}><HeartHandshake size={16} /> {td.buildingCheckin}</button>
                <button className="btn btn--white" onClick={() => go("world")}><Sparkles size={16} /> {td.restWorld}</button>
              </div>
            </>
          ) : step.kind === "goal" || step.kind === "journey" ? (
            <>
              <span className="eyebrow">
                {step.kind === "goal" ? <Sprout size={14} /> : <Compass size={14} />} {step.kind === "goal" ? d.journey.eyebrowGoals : together ? h.journeyEyebrow : td.journeyEyebrow} · {t(d.journey.day, { n: step.day })}
              </span>
              <h2 id="next-title">{step.kind === "goal" ? goal?.days.find(x => x.day === step.day)?.title : stopTitle(view, step.day, d)}</h2>
              {step.kind === "goal" && step.day === 1 && firstPathDay && <p>{td.firstStopBody}</p>}
              {step.kind === "journey" && together && circle && (
                <p className="journey-members">{t(h.journeyMembers, { done: members.filter(m => didJourneyDay(circle, m.id, step.day)).length, total: members.length })}</p>
              )}
              <button className="btn btn--white btn--lg btn--block" onClick={() => { started(); if (step.kind === "goal") startQuest(goalRef(goal!.id, step.day), { kind: "goal", day: step.day }); else startQuest(view.journeyRef(step.day), { kind: "journey", day: step.day }); }}>
                {t(h.journeyStart, { n: step.day })} <ArrowRight size={20} />
              </button>
            </>
          ) : (
            <>
              <span className="eyebrow"><Check size={14} strokeWidth={3} /> {td.eyebrow}</span>
              <h2 id="next-title">{td.restTitle}</h2>
              {tomorrow ? (
                <div className="tomorrow-preview">
                  <span className="tomorrow-preview-icon"><CalendarHeart size={18} /></span>
                  <span>
                    <span className="shared-progress-label">{t(td.tomorrowLabel, { n: tomorrow.day })}</span>
                    <strong>{tomorrow.title}</strong>
                  </span>
                </div>
              ) : null}
              <p>{tomorrow ? td.restBodyTomorrow : td.restBody}</p>
              {deeperRef && deeperQ && (
                <div className="deeper-offer">
                  <span className="shared-progress-label">{td.deeperLabel}</span>
                  <strong>{questionText(deeperQ, d)}</strong>
                  <button className="btn btn--white btn--sm" onClick={() => startQuest(deeperRef, { kind: "bonus" })}>{td.deeperCta} <ArrowRight size={16} /></button>
                </div>
              )}
              <div className="sheet-actions">
                <button className="btn btn--white" onClick={() => go("journal")}><NotebookPen size={16} /> {td.restJournal}</button>
                <button className="btn btn--white" onClick={() => go("world")}><Sparkles size={16} /> {td.restWorld}</button>
              </div>
            </>
          )}
        </section>

        {circle && !firstDay && <CircleKindAsk key={circle.id} circle={circle} run={run} notify={notify} />}

        <div id="home-checkin" className="home-checkin-anchor">
          <CheckinCard checkin={view.snapshot.progress.checkin} run={run} notify={notify} onJournal={writeInJournal} />
        </div>

        <HabitsCard habits={habits} account={view.snapshot.account} today={view.today} run={run} />
      </section>

      {/* One card for right now: only the first of these that has something to say is shown (the rest render nothing or are hidden by CSS). */}
      <div className="home-now">
        {relationshipEnabled && <MiniTestContinue onOpen={() => go("relationship")} />}
        {!view.circle && doneToday(view) && inFirstDays(view) && <TomorrowTeaser />}
        <HeardFrom notify={notify} />
        <ReviewAsk activeDates={view.facts.myActiveDates} doneToday={doneToday(view)} today={view.today} />
      </div>

      <section className="home-group" aria-labelledby="home-tools-title">
        <div className="home-group-head"><h2 id="home-tools-title">{g.tools}</h2></div>
        <nav className="home-tools" aria-label={g.tools}>
          <CalmButton from="home" tile />
          <button type="button" className="card home-tool lift" onClick={() => go("journal")}><NotebookPen size={20} aria-hidden /> {td.choiceJournal}</button>
          <button type="button" className="card home-tool lift" onClick={() => go("goals")}><Sprout size={20} aria-hidden /> {d.navigation.goals}</button>
          <button type="button" className="card home-tool lift" onClick={() => go("self")}><Lightbulb size={20} aria-hidden /> {d.navigation.self}</button>
        </nav>
      </section>

      <section className="home-group" aria-labelledby="home-growth-title">
        <div className="home-group-head"><h2 id="home-growth-title">{g.growth}</h2></div>
        <button type="button" className="card home-journey lift" onClick={() => openJourney(own ? "own" : circle ? "shared" : "own")}>
          <span className="eyebrow">{own ? <><Sprout size={13} /> {d.journey.eyebrowGoals}</> : <><Compass size={13} /> {t(d.journey.chapterLabel, { n: chapter })} · {d.journey.chapters[chapter - 1]}</>}</span>
          <span className="home-journey-row">
            <strong>{jNext ? (own ? own.title(jNext.day) : stopTitle(view, jNext.day, d)) : h.journeyDone}</strong>
            <small className="muted">{t(td.journeyProgress, { done: jDone, total: jNodes.length })}</small>
          </span>
          <span className="bar bar--thin tone-mint"><span style={{ width: `${(jDone / jNodes.length) * 100}%` }} /></span>
        </button>

        {relationshipEnabled && <RelationshipHomeCard onOpen={() => go("relationship")} />}

        <section className="card progress-card">
          <span className="eyebrow">{td.progressTitle}</span>
          <XPProgress xp={view.xp} label={`${h.myXp} · ${num(view.xp)} XP`} />
          {view.nextAchievement && (
            <div className="home-next-badge">
              <span className="shared-progress-label">{d.home.upNext}</span>
              <AchievementBadge def={view.nextAchievement.def} unlocked={false} current={view.nextAchievement.current} />
            </div>
          )}
        </section>

        <WeeklyRecap view={view} />

      </section>

      {circle ? (
        <section className="card together-card stack-sm" aria-labelledby="together-title">
          <span className="eyebrow"><Users size={13} /> {d.navigation.circle}</span>
          <div className="together-card-head">
            <h2 id="together-title">{circle.name}</h2>
            <div className="member-stack" aria-label={members.map(m => m.name).join(", ")}>
              {members.map(m => <Avatar key={m.id} name={m.name || d.common.you} tone={memberTone(m.id)} />)}
              <button className="avatar avatar--sm avatar--add" onClick={onInvite} aria-label={h.invite}><UserPlus size={14} /></button>
            </div>
          </div>
          {step.kind !== "daily" && together && <p className="muted">{t(td.dailyCircle, { done: circle.daily.completedBy.length, total: members.length })}</p>}
          {!together && <p className="muted">{h.soloHint}</p>}
          <div className="shared-progress">
            <span className="shared-progress-icon"><Sparkles size={18} /></span>
            <div className="shared-progress-body">
              <span className="shared-progress-label">{h.circleXp}</span>
              <strong>{num(circle.xp.circle)} XP</strong>
              {!together ? <small className="muted">{h.soloMilestones}</small> : view.nextMilestone ? (
                <>
                  <small className="muted">{h.nextMilestone}: {d.gamification.milestones[view.nextMilestone.id].title}</small>
                  <div className="bar bar--thin tone-coral"><span style={{ width: `${(view.nextMilestone.current / view.nextMilestone.target) * 100}%` }} /></div>
                </>
              ) : <small className="muted">{h.allMilestones}</small>}
            </div>
          </div>
          {circle.feed.length > 0 && <Feed view={view} events={circle.feed.slice(0, 3)} onOpen={openQuestion} />}
          {!together && <button type="button" className="btn btn--coral btn--block" onClick={onInvite}><UserPlus size={16} /> {d.partnerInvite.cta}</button>}
          {notes.canSend && <button type="button" className="btn btn--primary btn--block" onClick={() => notes.openComposer()}>💌 {d.notes.sendCta}</button>}
          <button type="button" className="btn btn--text btn--block" onClick={() => go("circle")}>{td.togetherOpen} <ArrowRight size={16} /></button>
        </section>
      ) : (
        <section className="card together-card stack-sm" aria-labelledby="together-title">
          <span className="eyebrow"><Users size={13} /> {d.navigation.circle}</span>
          <h2 id="together-title">{td.togetherTitle}</h2>
          <p className="muted">{td.togetherBody}</p>
          <button className="btn btn--coral btn--block" onClick={onInvite}><UserPlus size={16} /> {d.partnerInvite.cta}</button>
          <button className="btn btn--text btn--sm" onClick={() => go("circle")}>{d.partnerInvite.haveCode}</button>
        </section>
      )}
    </div>
  );
}

/** Brings a part of the screen just opened into view, once it is there. */
function scrollToId(id: string) {
  let tries = 0;
  const find = () => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
    else if (++tries < 20) window.requestAnimationFrame(find);
  };
  window.requestAnimationFrame(find);
}

/**
 * In the trial's last 24 hours: when it ends and how to keep Premium (the
 * App Store plans in the iPhone app, the website's checkout elsewhere). It
 * can be dismissed; nothing renews or is charged if the member does nothing.
 */
function TrialEnding({ account }: { account: AccountDTO }) {
  const { locale } = useI18n();
  const ent = account.entitlements;
  // Read the clock after mounting, so the server and the first paint agree.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => setNow(Date.now()), []);
  const when = now === null ? null : trialEndingWhen(ent.tier === "trial" ? ent.trial.endsAt : null, now, locale);
  // A member with a saved love-language or attachment result is told those analyses are what they keep.
  const [hasAnalysis, setHasAnalysis] = useState<boolean | null>(null);
  useEffect(() => {
    if (!when || hasAnalysis !== null) return;
    getRelationshipStateAction()
      .then(r => setHasAnalysis(r.ok && !!(r.state.loveLanguage || r.state.attachment)))
      .catch(() => setHasAnalysis(false));
  }, [when, hasAnalysis]);
  if (!when || hasAnalysis === null) return null;
  return <UpgradePrompt kind={hasAnalysis ? "trial_keep" : "trial_ending"} timely vars={{ when }} />;
}
