"use client";

import { useEffect, useState } from "react";
import { ArrowRight, CalendarHeart, Check, Clock, Compass, HeartHandshake, Lock, NotebookPen, Sparkles, Sprout } from "lucide-react";
import { journeyNodes } from "@/lib/content";
import { berripopSays, type MessageKey } from "@/lib/berripop-messages";
import { pathStartsToday, recommendNext } from "@/lib/domain/next";
import { didJourneyDay } from "@/lib/domain/rules";
import type { View } from "@/lib/domain/view";
import { useI18n } from "@/lib/i18n/client";
import type { AccountDTO } from "@/lib/domain/types";
import { questionText, stopTitle } from "@/lib/i18n/content";
import { getRelationshipStateAction, trackAction } from "@/lib/server/actions";
import { goalRef } from "@/lib/journey/goal";
import type { Meal } from "@/lib/berriHunger";
import { prefersReducedMotion } from "@/lib/motion";
import { openFold } from "@/lib/openFold";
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
import { HabitsCard, HabitsPopup } from "../habits/Habits";
import WhatsNew from "../habits/WhatsNew";
import ReviewAsk from "../ReviewAsk";
import { HOME_COPY, todaySteps } from "@/lib/homeLayout";
import CheckinCard from "../checkin/CheckinCard";
import GameNotice from "../games/GameNotice";
import AnswerArrived from "../circle/AnswerArrived";
import CirclePicker from "../circle/CirclePicker";
import CounterStrip from "../circle/CounterStrip";
import CircleKindAsk from "../circle/CircleKindAsk";
import ThemeToggle from "../ThemeToggle";
import ThemeGlyph from "../world/ThemeGlyph";
import BerriHome from "../world/BerriHome";
import GiftCard from "../GiftCard";
import PremiumShare from "../billing/PremiumShare";
import { canShare } from "@/lib/billing/share";
import { DayStep } from "../home/StepRow";
import HomeCards from "../home/HomeCards";
import type { ExploreStart, RelStart } from "@/lib/selfScreen";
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

/** Today ("Ma"): Berri's world, the day's three steps, then two picture cards. Progress lives on Utam, the circle on Együtt. */
export default function HomeScreen({ view, run, notify, go, startQuest, openQuestion, onInvite, onNewCircle, openGame, assessmentStatus, openAssessment, journeyBuilding, writeInJournal, covered, relationshipEnabled, dayOneReminder = "na", askReminder, openRelationship, openQuestions }: ScreenProps & { openRelationship: (start: RelStart) => void; openQuestions: (start: ExploreStart) => void }) {
  const { d, t, plural, locale } = useI18n();
  const h = d.dashboard;
  const td = d.today;
  const { circle } = view;
  const key = greetingKey(view);
  const daily = view.dailyQuestion;
  const members = circle?.members ?? [];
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
  const startJourneyDay = (day: number) =>
    own ? startQuest(goalRef(goal!.id, day), { kind: "goal", day }) : startQuest(view.journeyRef(day), { kind: "journey", day });

  // Feeding Berri: today's question (or the next journey day), the check-in card, or a moment in the inner world.
  const [checkinRequest, setCheckinRequest] = useState(0);
  const toCheckin = () => {
    setCheckinRequest(n => n + 1);
    document.getElementById("home-checkin")?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
  };
  // Tomorrow's stop once today's is done: something to come back for.
  // A day done today with an easier question: its own, deeper question is offered, never required.
  const doneTodayDay = own ? null : journeyNodes.find(n => view.myJourney[n.day] === view.today)?.day ?? null;
  const deeperRef = doneTodayDay ? view.deeperFor(doneTodayDay) : null;
  const deeperQ = deeperRef ? view.question(deeperRef) : null;
  const tomorrow = jNext && jState.doneToday ? { day: jNext.day, title: own ? own.title(jNext.day) : stopTitle(view, jNext.day, d) } : null;
  // The treasure chest lives in the inner world: go there and bring it into view once it is on screen.
  const openChest = (from = "home") => {
    void trackAction("chest_opened", from).catch(() => {});
    go("world");
    openFold("chest");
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

  const g = HOME_COPY[locale === "en" ? "en" : "hu"];
  const habits = view.snapshot.progress.habits ?? [];
  const todo = todaySteps(doneToday(view), !!view.snapshot.progress.checkin, habits);

  return (
    <div className="stack">
      <header className="page-head home-head">
        <div>
          <span className="eyebrow">{td.eyebrow}</span>
          <h1>{view.snapshot.me.name ? t(td.titleNamed, { name: view.snapshot.me.name }) : td.title}</h1>
        </div>
        <div className="home-chips"><ThemeToggle /></div>
      </header>

      {/* December's main event: always first on Today, and it pops up on the first visit of the day. */}
      <AdventCard today={view.today} run={run} notify={notify} writeInJournal={writeInJournal} onWorld={() => go("world")} popup />
      <BerriGrowth growth={view.snapshot.berriGrowth} run={run} notify={notify} />

      {/* At most one thing above Berri (CSS shows the first): news from the other person, then what is due about the plan. Each can be closed. */}
      <div className="home-notices">
        <AnswerArrived key={circle?.id} view={view} run={run} onOpen={openQuestion} />
        {openGame && <GameNotice loaded={view.snapshot.gameNews} onOpen={openGame} />}
        <TrialEnding account={view.snapshot.account} />
        {canShare(view.snapshot.account.entitlements) && <PremiumShare nudgeFor={view.me.id} notify={notify} onInvite={onInvite} />}
        <GiftCard account={view.snapshot.account} memberId={view.me.id} />
      </div>

      <BerriHome view={view} covered={!!covered} onWorld={() => go("world")} onChest={openChest} onFeed={feed} fullMessage={berripopSays(d, key, view.today, { n: view.streak.current })} />

      {/* Right above what it changes: the circle's counters and its question of the day. */}
      <CirclePicker small view={view} run={run} onNew={onNewCircle} />
      <CounterStrip circle={circle ?? null} own={view.snapshot.counters} today={view.today} onOpen={mine => { go(mine ? "profile" : "circle"); openFold(mine ? "profile-counters" : "circle-counters"); }} />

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
        <div className="home-group-head"><h2 id="home-today-title">{g.steps}</h2><span className="pill">{g.stepsCount(todo.done, todo.total)}</span></div>
        <ol className="day-steps">
        <DayStep done={todo.main}>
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

        </DayStep>
        <DayStep id="home-checkin" done={todo.checkin}>
          <CheckinCard checkin={view.snapshot.progress.checkin} run={run} notify={notify} onJournal={writeInJournal} openRequest={checkinRequest} />
        </DayStep>
        <DayStep done={todo.habits}>
          <HabitsCard habits={habits} account={view.snapshot.account} today={view.today} run={run} />
        </DayStep>
        </ol>
      </section>

      {circle && !firstDay && <CircleKindAsk key={`kind-${circle.id}`} circle={circle} run={run} notify={notify} />}

      {/* One card for right now: only the first of these that has something to say is shown (the rest render nothing or are hidden by CSS). */}
      <div className="home-now">
        {relationshipEnabled && <MiniTestContinue onOpen={() => go("relationship")} />}
        {!view.circle && doneToday(view) && inFirstDays(view) && <TomorrowTeaser />}
        <HeardFrom notify={notify} />
        <ReviewAsk activeDates={view.facts.myActiveDates} doneToday={doneToday(view)} today={view.today} />
      </div>

      <HomeCards memberId={view.me.id} relationshipEnabled={relationshipEnabled} openRelationship={openRelationship} openQuestions={openQuestions} />
    </div>
  );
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
