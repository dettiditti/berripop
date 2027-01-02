"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { isKindQuestion, journeyNodes, XP_RULES } from "@/lib/content";
import type { AnswerContext, QuestionRef, RewardDTO, Snapshot } from "@/lib/domain/types";
import { assessmentOpen } from "@/lib/domain/next";
import { buildView } from "@/lib/domain/view";
import { setLocale, useI18n } from "@/lib/i18n/client";
import { isLocale } from "@/lib/i18n/config";
import { isNativeApp } from "@/lib/native";
import { clearStart } from "@/lib/onboarding/start";
import { doneToday, type DayOneReminder } from "@/lib/domain/dayOne";
import { deriveWorld } from "@/lib/world";
import { termsPrompt, type LegalStatus } from "@/lib/legal/records";
import type { AssessmentState } from "@/lib/assessment/types";
import type { JournalState } from "@/lib/journal/types";
import {
  aiFollowUpAction, appOpenedAction, trackAction, trackDeviceStateAction, buildGoalJourneyAction, translateGoalJourneyAction, getAssessmentAction, getJournalAction, getLegalStatusAction, getMilestonesAction, getSnapshotAction, importMomentsAction, saveAnswerAction,
  savePersonalAnswerAction, setAsideDailyAction, shareAnswerAction,
  getEmailReminderAction, switchCircleAction,
} from "@/lib/server/actions";
import { clearDeviceMoments, readDeviceMoments } from "@/lib/store";
import AccountMenu from "./AccountMenu";
import { AiConsentProvider, useAiConsent } from "./AiConsent";
import AssessmentFlow from "./assessment/AssessmentFlow";
import StartOffer, { startOfferDue } from "./billing/StartOffer";
import NotesLayer from "./notes/NotesLayer";
import BottomNavigation, { TABS, type Tab } from "./BottomNavigation";
import BerripopCelebration, { type NextStep } from "./berripop/BerripopCelebration";
import Splash, { SplashBerri } from "./Splash";
import { winterLookActive } from "@/lib/advent";
import { QuestionComposer, Toast } from "./Modals";
import { canShare } from "@/lib/billing/share";
import PartnerInvite from "./PartnerInvite";
import { markPartnerAsk, partnerAskDue, partnerAskSeen } from "@/lib/partnerAsk";
import Onboarding from "./Onboarding";
import QuestFlow, { type Draft } from "./QuestFlow";
import QuestionDetail from "./QuestionDetail";
import { lookBackFor } from "@/lib/questions/lookBack";
import { bankQuestion } from "@/lib/questions/bank";
import { questionText } from "@/lib/i18n/content";
import ReminderPrompt, { askedBefore } from "./ReminderPrompt";
import EmailReminderPrompt from "./EmailReminderPrompt";
import PushTimeZoneSync from "./PushTimeZoneSync";
import ScenePrompt from "./ScenePrompt";
import TermsGate from "./TermsGate";
import Welcome from "./Welcome";
import CircleScreen from "./screens/CircleScreen";
import ExploreScreen from "./screens/ExploreScreen";
import HomeScreen from "./screens/HomeScreen";
import InnerWorldScreen from "./screens/InnerWorldScreen";
import RelationshipScreen from "./relationship/RelationshipScreen";
import JournalScreen from "./journal/JournalScreen";
import JournalGate from "./device/JournalGate";
import DraftSync from "./device/DraftSync";
import CounterWidgetSync from "./circle/CounterWidgetSync";
import { claimRounds, roundsToday } from "@/lib/circle/roundSeen";
import CalmSheet from "./calm/CalmSheet";
import { openPlace } from "@/lib/device/open";
import JourneyScreen from "./screens/JourneyScreen";
import ProfileScreen from "./screens/ProfileScreen";
import CircleSetup from "./CircleSetup";
import TogetherInvite from "./circle/TogetherInvite";
import { TOGETHER_COPY } from "@/lib/togetherScreen";
import { openFold } from "@/lib/openFold";
import NewCircle from "./circle/NewCircle";
import type { GoalsData } from "./journey/GoalsSection";
import { startMode } from "@/lib/journey/trail";
import SelfScreen from "./screens/SelfScreen";
import type { ExploreStart, RelStart } from "@/lib/selfScreen";
import type { JourneyMode } from "./screens/types";
import { useRun } from "./useRun";
import Celebration, { type CelebrationItem } from "./Celebration";
import StreakWelcome from "./StreakWelcome";
import WidgetTip from "./WidgetTip";
import DarkTip from "./DarkTip";
import { darkTipDue, darkTipSeen } from "@/lib/darkTip";
import { useAppetite } from "./world/BerriHome";
import { deviceLock, hasWidget, homeScreen, pushPermission } from "@/lib/nativeBridge";
import { readThemePref } from "@/lib/theme";
import { widgetTipDone, widgetTipDue, widgetTipLater } from "@/lib/widgetTip";
import { wornHeadItem } from "@/lib/wardrobe";
import { claimStreakWelcome, streakWelcomeKind, type StreakWelcomeKind } from "@/lib/streakWelcome";
import { OfferContext } from "./billing/UpgradePrompt";
import { reportTransactions } from "./billing/AppStorePaywall";
import { appStore, removeListener } from "@/lib/nativeBridge";
import { celebratedKey, freshlyReached, readCelebrated, writeCelebrated, type CelebrationKind } from "@/lib/celebrate";
import { achievementDefs } from "@/lib/domain/rules";
import { milestonesFrom, type MilestoneCounts, type MilestoneId } from "@/lib/milestones";
import { rememberMember } from "@/lib/onboarding/returning";
import type { BadgeId } from "@/lib/progress";


/** `relationshipEnabled`: the Kapcsolati világ is switched on (RELATIONSHIP_WORLD_ENABLED, decided on the server). */
export default function KozosApp({ relationshipEnabled = false }: { relationshipEnabled?: boolean } = {}) {
  const { isLoaded, isSignedIn } = useAuth();
  const { locale, d } = useI18n();

  // Keep <html lang> and the tab title in the chosen language.
  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = d.meta.title;
  }, [locale, d]);

  // Signed out inside the phone app (e.g. just after signing out): keep the
  // splash while the server sends the visitor to the app's own welcome.
  if (isLoaded && !isSignedIn && typeof navigator !== "undefined" && isNativeApp(navigator.userAgent)) return <Splash label={d.common.loading} />;
  return !isLoaded ? <Splash label={d.common.loading} /> : isSignedIn ? <SignedInApp relationshipEnabled={relationshipEnabled} /> : <Welcome />;
}

function SignedInApp({ relationshipEnabled }: { relationshipEnabled: boolean }) {
  const { d, locale } = useI18n();
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [failed, setFailed] = useState(false);
  const [legal, setLegal] = useState<LegalStatus | null>(null);
  const localeApplied = useRef(false);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const [r, status] = await Promise.all([getSnapshotAction(), getLegalStatusAction()]);
      if (r.ok && status) {
        setSnapshot(r.snapshot);
        setLegal(status);
      } else setFailed(true);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // The phone app's next signed-out start opens the sign-in page (components/AppStart).
  useEffect(() => { if (isNativeApp(navigator.userAgent)) rememberMember(); }, []);

  // A signed-in member's saved language wins over this device's setting (applied once per load).
  useEffect(() => {
    if (!localeApplied.current && snapshot) {
      localeApplied.current = true;
      const saved = snapshot.me.locale;
      if (isLocale(saved) && saved !== locale) setLocale(saved);
    }
  }, [snapshot, locale]);

  if (failed) {
    return (
      <div className="splash">
        <SplashBerri />
        <p className="muted splash-msg">{d.auth.loadError}</p>
        <button className="btn btn--primary" onClick={load}>{d.auth.retry}</button>
      </div>
    );
  }
  if (!snapshot || !legal) return <Splash label={d.auth.loadingData} />;
  const newMember = !snapshot.circle && !snapshot.me.personalPath;
  const prompt = termsPrompt(legal.terms, newMember);
  const accepted = () => setLegal({ ...legal, terms: "granted" });
  if (newMember) return <div className="app app--onboarding"><Onboarding name={snapshot.me.name} onSnapshot={setSnapshot} terms={prompt === "onboarding" ? { version: legal.termsVersion, onAccepted: accepted } : null} /></div>;
  return (
    <AiConsentProvider initial={legal}>
      <AppShell snapshot={snapshot} setSnapshot={setSnapshot} relationshipEnabled={relationshipEnabled} />
      {prompt === "dialog" && <TermsGate version={legal.termsVersion} context="update" onAccepted={accepted} />}
    </AiConsentProvider>
  );
}

type ActiveQuest = { ref: QuestionRef; context: AnswerContext };

/**
 * The one app every member uses, with or without a circle: Today, goals,
 * journal, journey, inner world and explore are personal; the circle
 * ("Közös út") is the shared layer on top.
 */
function AppShell({ snapshot, setSnapshot, relationshipEnabled }: { snapshot: Snapshot; setSnapshot: (s: Snapshot) => void; relationshipEnabled: boolean }) {
  const { d, locale } = useI18n();
  // `?tab=profile` (e.g. returning from the billing portal) opens that tab.
  const [tab, setTab] = useState<Tab>(() => {
    const wanted = new URLSearchParams(window.location.search).get("tab");
    return TABS.find(x => x === wanted) ?? "home";
  });
  // What a card on Önismeret opens inside the relationship module or the question bank (null: their own first screen).
  const [relStart, setRelStart] = useState<RelStart | null>(null);
  const [exploreStart, setExploreStart] = useState<ExploreStart | null>(null);
  const [quest, setQuest] = useState<ActiveQuest | null>(null);
  const [detail, setDetail] = useState<QuestionRef | null>(null);
  const [reward, setReward] = useState<RewardDTO | null>(null);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  // The invite sheet: opened by the member ("home") or offered once after a step is done ("prompt").
  const [newCircle, setNewCircle] = useState(false);
  const [inviteOpen, setInviteOpen] = useState<"prompt" | "home" | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);

  const [journal, setJournal] = useState<JournalState | null>(null);
  const [starter, setStarter] = useState<{ prompt: string; id: number } | null>(null);
  const [reflectRequest, setReflectRequest] = useState<{ entryId: string; id: number } | null>(null);
  const [assessment, setAssessment] = useState<AssessmentState | null>(null);
  const [assessing, setAssessing] = useState(false);
  // Which side of Utam is open; until picked, it follows what the member has (lib/journey/trail).
  const [pickedMode, setJourneyMode] = useState<JourneyMode | null>(null);
  const [journeyBuilding, setJourneyBuilding] = useState(false);
  const [journeyTranslating, setJourneyTranslating] = useState(false);
  const [askReminder, setAskReminder] = useState(false);
  // The calm Premium offer right after the start questions (once per device; after the reminder prompt in the app).
  const [startOffer, setStartOffer] = useState(false);
  // "Amit Berri rólad tud" sheet on the Profile tab (also opened from the journal).
  const [berriKnowsOpen, setBerriKnowsOpen] = useState(false);

  const view = useMemo(() => buildView(snapshot, d.common.you), [snapshot, d.common.you]);
  // December: a wintry light and slow snow behind everything (the advent calendar's month).
  const winter = winterLookActive(view.today);
  const circle = view.circle;
  const journeyMode: JourneyMode = tab === "goals" ? "own" : pickedMode ?? startMode(!!circle, !!view.goalJourney);

  const notify = useCallback((message: string) => {
    const id = Date.now();
    setToast({ id, message });
    window.setTimeout(() => setToast(cur => (cur?.id === id ? null : cur)), 2600);
  }, []);
  const run = useRun(setSnapshot, notify);
  const withAiConsent = useAiConsent();

  // Personal milestone counts: read-only, reloaded whenever something may have moved them.
  const [milestoneCounts, setMilestoneCounts] = useState<MilestoneCounts | null | undefined>(undefined);
  const journalCount = journal?.entries.length ?? -1;
  useEffect(() => {
    let live = true;
    getMilestonesAction().then(r => { if (live) setMilestoneCounts(cur => r ?? (cur === undefined ? null : cur)); }).catch(() => { if (live) setMilestoneCounts(cur => (cur === undefined ? null : cur)); });
    return () => { live = false; };
  }, [view.xp, journalCount, tab]);

  // One-time full-screen celebrations for newly reached badges and milestones (remembered per device).
  const [celebrations, setCelebrations] = useState<CelebrationItem[]>([]);
  const rewardBadges = useRef<Set<string>>(new Set());
  const badgeIds = useMemo(() => achievementDefs.filter(a => view.achievementIds.has(a.id)).map(a => a.id), [view.achievementIds]);
  const reachedMilestones = useMemo(
    () => (milestoneCounts ? milestonesFrom(milestoneCounts, view.streak.best).filter(m => m.done).map(m => m.id) : null),
    [milestoneCounts, view.streak.best],
  );
  const meId = view.me.id;
  useEffect(() => {
    const check = (kind: CelebrationKind, ids: string[]) => {
      const key = celebratedKey(meId, kind);
      const { fresh, next } = freshlyReached(readCelebrated(key), ids);
      writeCelebrated(key, next);
      return fresh;
    };
    const fresh: CelebrationItem[] = [
      ...check("badge", badgeIds).map(id => ({ kind: "badge" as const, id: id as BadgeId })),
      ...(reachedMilestones ? check("milestone", reachedMilestones).map(id => ({ kind: "milestone" as const, id: id as MilestoneId })) : []),
    ];
    if (fresh.length) setCelebrations(q => [...q, ...fresh]);
  }, [meId, badgeIds, reachedMilestones]);
  // A counter's round day (100 days, an anniversary, the awaited day): celebrated once on the day, on each phone.
  const ownCounters = snapshot.counters;
  useEffect(() => {
    const fresh = claimRounds(roundsToday(circle ?? null, ownCounters ?? [], view.today), view.today);
    if (fresh.length) setCelebrations(q => [...q, ...fresh.map(r => ({ kind: "round" as const, ...r }))]);
  }, [circle, ownCounters, view.today]);
  // Badges the answer celebration already shows are not shown a second time.
  useEffect(() => { reward?.newAchievements.forEach(id => rewardBadges.current.add(id)); }, [reward]);
  const nextCelebration = celebrations.find(c => !(c.kind === "badge" && rewardBadges.current.has(c.id)));
  useEffect(() => {
    if (celebrations.length && !nextCelebration) setCelebrations([]);
  }, [celebrations, nextCelebration]);
  const finishCelebration = useCallback(() => {
    setCelebrations(q => {
      const i = q.findIndex(c => !(c.kind === "badge" && rewardBadges.current.has(c.id)));
      return i < 0 ? [] : q.filter((_, j) => j !== i);
    });
  }, []);

  // Once a day, the first time Today is free: Berri greets the member with their spark (or a welcome back).
  const [streakWelcome, setStreakWelcome] = useState<StreakWelcomeKind | null>(null);
  // Opened from a shortcut on the app icon or the note widget.
  const [calmOpen, setCalmOpen] = useState(false);
  const [gameRequest, setGameRequest] = useState(0);
  const gameOpened = useCallback(() => setGameRequest(0), []);
  const [noteRequest, setNoteRequest] = useState<number | null>(null);
  const todayFree = tab === "home" && !newCircle && !calmOpen && !askReminder && !startOffer && !quest && !reward && !detail && !nextCelebration && !inviteOpen && !composerOpen;
  // In the iPhone app, on a later visit (never right after the greeting): Berri can live on the Home Screen too.
  const [widgetTip, setWidgetTip] = useState(false);
  // Once per device, also on a later visit: the dark theme is here (before the widget tip).
  const [darkTip, setDarkTip] = useState(false);
  const tipChecked = useRef(false);
  const scenePicked = snapshot.me.scenePicked;
  useEffect(() => {
    if (!todayFree) return;
    if (claimStreakWelcome(meId, view.today)) {
      tipChecked.current = true;
      setStreakWelcome(streakWelcomeKind(view.streak));
      return;
    }
    if (tipChecked.current) return;
    tipChecked.current = true;
    if (scenePicked && darkTipDue()) setDarkTip(true);
    else if (scenePicked && hasWidget() && widgetTipDue(meId, view.today)) setWidgetTip(true);
  }, [todayFree, meId, view.today, view.streak, scenePicked]);
  const closeStreakWelcome = useCallback(() => setStreakWelcome(null), []);

  // Website only: offer the email reminder once per account ("unasked" = never said yes or no).
  // A new member sees it once they have done something today or on an earlier day, not in the middle of their first steps.
  const [emailAsk, setEmailAsk] = useState<"unknown" | "ask" | "done">("unknown");
  useEffect(() => {
    if (isNativeApp(navigator.userAgent)) return setEmailAsk("done");
    getEmailReminderAction().then(r => setEmailAsk(r.ok && r.state === "unasked" ? "ask" : "done")).catch(() => setEmailAsk("done"));
  }, []);
  const settledIn = [...view.facts.myActiveDates].some(day => day < view.today) || doneToday(view);
  // Asked for from the first-day list on Today: shown right away, also on the very first visit.
  const [emailAskNow, setEmailAskNow] = useState(false);
  const showEmailAsk = emailAsk === "ask" && (emailAskNow || (todayFree && settledIn && scenePicked && !streakWelcome && !widgetTip && !darkTip));
  // iPhone app: "Shall I remind you tomorrow?" right after the first thing done (an answer, a check-in,
  // a journal entry), once per phone, when nothing else is open. Accepting a path still offers it too.
  const reminderOffered = useRef(false);
  const didSomething = doneToday(view);
  useEffect(() => {
    if (reminderOffered.current || !didSomething || !todayFree || streakWelcome || widgetTip || darkTip || !scenePicked) return;
    if (!isNativeApp(navigator.userAgent) || askedBefore()) return;
    reminderOffered.current = true;
    setAskReminder(true);
  }, [didSomething, todayFree, streakWelcome, widgetTip, darkTip, scenePicked]);
  // The first-day list's reminder step: the iPhone permission (asked once per phone) or the website's email reminder.
  const [inApp, setInApp] = useState<boolean | null>(null);
  useEffect(() => setInApp(isNativeApp(navigator.userAgent)), []);
  const [phoneReminder, setPhoneReminder] = useState<DayOneReminder>("unknown");
  useEffect(() => {
    if (!inApp || askReminder) return;
    if (askedBefore()) return setPhoneReminder("done");
    let live = true;
    pushPermission()
      .then(p => { if (live) setPhoneReminder(p === "prompt" ? "ask" : p === "unavailable" ? "na" : "done"); })
      .catch(() => { if (live) setPhoneReminder("na"); });
    return () => { live = false; };
  }, [inApp, askReminder]);
  // Once per member: "bring your partner", after a step is done. Never right behind another
  // question of ours: if a reminder or an offer was shown on this visit's step, it waits for the next visit.
  const askedElse = useRef(false);
  useEffect(() => { 
    const reminderShown = askReminder && phoneReminder !== "done" && phoneReminder !== "na";
    if (didSomething && (reminderShown || startOffer || showEmailAsk)) askedElse.current = true;
  }, [didSomething, askReminder, phoneReminder, startOffer, showEmailAsk]);
  const circleSize = circle?.members.length ?? 0;
  useEffect(() => {
    if (askedElse.current || !todayFree || showEmailAsk || streakWelcome || widgetTip || darkTip || !scenePicked) return;
    if (!partnerAskDue({ didSomething, circleSize }) || partnerAskSeen(meId)) return;
    if (inApp === null || (inApp && phoneReminder !== "done" && phoneReminder !== "na")) return;
    markPartnerAsk(meId);
    setInviteOpen("prompt");
  }, [didSomething, circleSize, todayFree, showEmailAsk, streakWelcome, widgetTip, darkTip, scenePicked, meId, inApp, phoneReminder]);
  const dayOneReminder: DayOneReminder = inApp === null ? "unknown" : inApp ? phoneReminder
    : emailAsk === "ask" ? "ask" : emailAsk === "done" ? "done" : "unknown";
  const offerReminder = useCallback(() => {
    if (isNativeApp(navigator.userAgent)) setAskReminder(true);
    else setEmailAskNow(true);
  }, []);
  const closeDarkTip = useCallback(() => { darkTipSeen(); setDarkTip(false); }, []);
  const tipDone = useCallback(() => { widgetTipDone(meId); setWidgetTip(false); }, [meId]);
  const tipLater = useCallback(() => { widgetTipLater(meId, view.today); setWidgetTip(false); }, [meId, view.today]);
  const appetite = useAppetite(view);

  // iPhone app 1.2+: long press on the icon ("Napló írása", "Cetli a páromnak", "Légzés Berrivel") and the note widget.
  const tabNow = useRef(tab);
  useEffect(() => { tabNow.current = tab; }, [tab]);
  const inCircleNow = useRef(!!circle);
  useEffect(() => { inCircleNow.current = !!circle; }, [circle]);
  const assessingNow = useRef(assessing);
  useEffect(() => { assessingNow.current = assessing; }, [assessing]);
  useEffect(() => {
    const handle = homeScreen()?.addListener("open", r => {
      const place = openPlace(r, Date.now());
      if (!place || assessingNow.current) return;
      void trackAction("shortcut_opened", place).catch(() => {});
      tipChecked.current = true;
      setStreakWelcome(null);
      setQuest(null); // the draft is kept
      setDetail(null);
      setCalmOpen(false);
      if (place === "journal") {
        // An entry already open in the journal stays as it is.
        if (tabNow.current !== "journal") { setStarter({ prompt: "", id: r.at }); setTab("journal"); window.scrollTo({ top: 0 }); }
      } else {
        if (place === "circle") { if (tabNow.current !== "journal") { setTab(inCircleNow.current ? "circle" : "profile"); openFold(inCircleNow.current ? "circle-counters" : "profile-counters"); } return; }
        if (tabNow.current !== "journal") setTab("home");
        if (place === "calm") setCalmOpen(true);
        else setNoteRequest(r.at);
      }
    });
    return () => removeListener(handle);
  }, []);
  // The phone's lock speaks the member's language, and once a day which lock is in use is counted.
  useEffect(() => {
    const c = d.deviceLock;
    deviceLock()?.state({ text: { title: c.coverTitle, button: c.unlock, reason: c.reason } })
      .then(s => trackDeviceStateAction("app_lock", s.mode)).catch(() => {});
  }, [d.deviceLock]);
  const openInvite = useCallback(() => setInviteOpen("home"), []);

  const refresh = useCallback(async () => {
    const r = await getSnapshotAction().catch(() => null);
    if (r?.ok) setSnapshot(r.snapshot);
  }, [setSnapshot]);

  // Back in the app (it stays open in the background): the circle's news and the
  // new day show by themselves. Not while a question is being answered.
  const answering = !!quest;
  useEffect(() => {
    let last = Date.now();
    const back = () => {
      if (document.visibilityState !== "visible" || answering || Date.now() - last < 15_000) return;
      last = Date.now();
      void refresh();
    };
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, [refresh, answering]);

  // iPhone app: Apple's current subscriptions (and renewals, Ask to Buy approvals,
  // refunds while the app is open) are sent to the server, which verifies them.
  useEffect(() => {
    const store = appStore();
    if (!store) return;
    let live = true;
    const sync = (list: string[]) => {
      if (!list.length) return;
      void reportTransactions(list).then(r => { if (live && r.stored) void refresh(); });
    };
    store.current().then(r => sync(r.transactions)).catch(() => {});
    const handle = store.addListener("transaction", v => sync(v.jws ? [v.jws] : []));
    return () => {
      live = false;
      removeListener(handle);
    };
  }, [refresh]);

  // Texts written without internet arrived: an open journal loads again.
  const [journalRound, setJournalRound] = useState(0);
  const onDraftsSent = useCallback((s: JournalState) => { setJournal(s); setJournalRound(n => n + 1); }, []);

  // First steps need the journal (entries, reflections) even before the journal is opened.
  useEffect(() => {
    getJournalAction().then(r => { if (r.ok) setJournal(r.state); }).catch(() => {});
  }, []);

  // A new member starts on Today with the short daily question; the assessment is offered there.
  // One already under way reopens where the member left off (without a circle, until accepted or skipped).
  const hasCircle = !!circle;
  useEffect(() => {
    getAssessmentAction().then(r => {
      if (!r.ok) return;
      setAssessment(r.state);
      const status = r.state.assessment?.status;
      if (status && assessmentOpen(hasCircle, status)) setAssessing(true);
    }).catch(() => {});
    // Only on first load: joining a circle later shouldn't reopen it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Opening the assessment before its state has loaded (a slow or failed first load) loads it first,
  // so the button never silently does nothing; one already accepted or skipped is not reopened.
  const openAssessment = () => {
    if (assessment) return setAssessing(true);
    getAssessmentAction().then(r => {
      if (!r.ok) return notify(d.auth.error);
      setAssessment(r.state);
      if (assessmentOpen(hasCircle, r.state.assessment?.status ?? null)) setAssessing(true);
    }).catch(() => notify(d.auth.error));
  };

  // Answers from the phone app's first questions are only needed until onboarding; never kept after.
  useEffect(() => { clearStart(); }, []);

  // Counted once a day on the server (retention); never blocks the app.
  useEffect(() => { appOpenedAction().catch(() => {}); }, []);

  // Also once a day: the theme in use here and, in the iPhone app, this phone's push permission (no content).
  useEffect(() => {
    const pref = readThemePref();
    const dark = document.documentElement.getAttribute("data-theme") === "dark";
    trackDeviceStateAction("theme_in_use", pref === "system" ? (dark ? "system_dark" : "system_light") : pref).catch(() => {});
    if (isNativeApp(navigator.userAgent)) pushPermission().then(p => trackDeviceStateAction("push_state", p)).catch(() => {});
  }, []);

  // Inner World moments saved on this device move to the account once.
  useEffect(() => {
    const device = readDeviceMoments();
    if (!device.length) return;
    importMomentsAction(device).then(r => {
      if (!r.ok) return;
      clearDeviceMoments();
      setSnapshot(r.snapshot);
    }).catch(() => {});
  }, [setSnapshot]);

  const go = useCallback((next: Tab) => {
    if (next !== "journal") { setStarter(null); setReflectRequest(null); }
    setRelStart(null);
    setExploreStart(null);
    setTab(next);
    window.scrollTo({ top: 0 });
    // Steps and journal entries earn XP outside the snapshot: pick it up when moving on.
    refresh();
  }, [refresh]);

  // The member's own journey is written once, in the language of the day it was built:
  // after a language switch Berri translates it (once per journey and language on this device visit).
  const goalJourneyId = snapshot.progress.goalJourney?.id;
  const goalJourneyLocale = snapshot.progress.goalJourney?.locale;
  const translateTried = useRef(new Set<string>());
  useEffect(() => {
    if (!goalJourneyId || !goalJourneyLocale || goalJourneyLocale === locale) return;
    const key = `${goalJourneyId}:${locale}`;
    if (translateTried.current.has(key)) return;
    translateTried.current.add(key);
    // Not tied to this effect run: a re-render meanwhile must not leave the notice on or drop the result.
    setJourneyTranslating(true);
    translateGoalJourneyAction()
      .then(r => { if (r.ok) setSnapshot(r.snapshot); })
      .catch(() => {})
      .finally(() => setJourneyTranslating(false));
  }, [goalJourneyId, goalJourneyLocale, locale, setSnapshot]);

  const openJourney = useCallback((mode: JourneyMode) => {
    setJourneyMode(mode);
    go("journey");
  }, [go]);

  async function buildJourney(quiet = false) {
    if (journeyBuilding) return;
    setJourneyBuilding(true);
    try {
      if (quiet) {
        const r = await buildGoalJourneyAction().catch(() => null);
        // Said even when the member is elsewhere (Berri's world, the check-in): the first stop is waiting.
        if (r?.ok) { setSnapshot(r.snapshot); notify(d.journey.builtReady); }
        // No goals or no AI consent stay quiet; a failed build is said, so they know they can retry.
        else if (!r || r.error === "ai_unavailable") notify(d.journey.buildFailed);
      } else {
        const r = await withAiConsent(() => buildGoalJourneyAction()).catch(() => undefined);
        if (r === undefined) return notify(d.auth.error);
        if (!r || !(await run(Promise.resolve(r)))) return;
        setJourneyMode("own");
        notify(d.journey.built);
      }
    } finally {
      setJourneyBuilding(false);
    }
  }

  async function finishAssessment(s: AssessmentState) {
    setAssessment(s);
    setAssessing(false);
    // One clear next step: Today recommends it (the journey being built, then its first stop).
    setTab("home");
    window.scrollTo({ top: 0 });
    // Accepting created goals: refresh so the snapshot has them.
    await refresh();
    // Then build the journey from those goals in the background (refused quietly if there are none).
    if (s.assessment?.status === "accepted") {
      // In the phone app, the moment the path is ready is when a reminder makes sense.
      if (isNativeApp(navigator.userAgent)) setAskReminder(true);
      if (startOfferDue(snapshot.account, isNativeApp(navigator.userAgent))) setStartOffer(true);
      buildJourney(true);
    }
  }

  function xpPreview(ref: QuestionRef, context: AnswerContext) {
    if (view.answerFor(ref)) return 0;
    if (context.kind === "daily") return view.dailyDoneByMe ? 0 : XP_RULES.daily;
    if (context.kind === "journey") {
      if (view.myJourney[context.day]) return 0;
      return XP_RULES.daily + (journeyNodes.find(n => n.day === context.day)?.kind === "challenge" ? XP_RULES.weekly : 0);
    }
    if (context.kind === "goal") {
      if (view.goalJourney?.done[context.day]) return 0;
      return XP_RULES.daily + (view.goalJourney?.days.find(x => x.day === context.day)?.kind === "challenge" ? XP_RULES.weekly : 0);
    }
    const bonusRef = circle ? `u:${view.me.id}:bonus:${view.today}` : `bonus:${view.today}`;
    const events = circle ? circle.xp.myEvents : snapshot.progress.xp.events;
    return events.some(e => e.ref === bonusRef) ? 0 : XP_RULES.bonus;
  }

  async function save(draft: Draft, share: boolean) {
    if (!quest) return;
    const fields = { questionRef: quest.ref, text: draft.text, reflection: draft.reflection, reflectionPrompt: draft.prompt, context: quest.context };
    // Goal journey days are the member's own, also in a circle (never shared there).
    const own = !circle || quest.context.kind === "goal";
    const r = await run(own ? savePersonalAnswerAction(fields) : saveAnswerAction({ ...fields, circleId: circle.id, share }));
    if (!r) return;
    const ref = quest.ref;
    setDrafts(prev => {
      const next = { ...prev };
      delete next[ref];
      return next;
    });
    setQuest(null);
    if (r.data) setReward(r.data);
  }

  /** "Most nem volt ilyen" / "Inkább mást kérek": a light question comes instead (in a circle, as a bonus). */
  async function setAside(outcome: "not_this_time" | "swapped") {
    if (!quest) return;
    const r = await run(setAsideDailyAction({ questionRef: quest.ref, outcome }));
    if (r?.data) setQuest({ ref: r.data.questionRef, context: r.data.context });
  }
  const canSetAside = !!quest && quest.context.kind === "daily" && (!!bankQuestion(quest.ref) || isKindQuestion(quest.ref)) && !view.answerFor(quest.ref) && !view.dailyDoneByMe;

  function nextStepFor(rw: RewardDTO): NextStep {
    const c = d.gamification.celebration;
    if (!circle && (assessment ? assessmentOpen(false, assessment.assessment?.status ?? null) : !view.goalJourney)) {
      return { label: d.today.assessmentTitle, onClick: () => { setReward(null); openAssessment(); } };
    }
    if (rw.weekCompleted || rw.newAchievements.length > 0) return { label: c.nextWorld, onClick: () => { setReward(null); go("world"); } };
    if (rw.context === "journey") return { label: c.nextJourney, onClick: () => { setReward(null); openJourney(circle ? "shared" : "own"); } };
    if (rw.context === "goal") return { label: c.nextJourney, onClick: () => { setReward(null); openJourney("own"); } };
    if (circle) return { label: c.nextReadTogether, onClick: () => { setReward(null); setDetail(rw.questionRef); } };
    return { label: c.nextJourney, onClick: () => { setReward(null); go("journey"); } };
  }

  const startQuest = (ref: QuestionRef, context: AnswerContext) => {
    setDetail(null);
    setQuest({ ref, context });
  };
  const writeInJournal = (prompt: string) => { setStarter({ prompt, id: Date.now() }); setTab("journal"); };
  const askFeedback = (entryId: string) => { setReflectRequest({ entryId, id: Date.now() }); setTab("journal"); };
  // From the line on Today: to that game's circle, with the game open.
  const openGame = async (circleId: string) => {
    if (circle?.id !== circleId && !(await run(switchCircleAction(circleId)))) return;
    setGameRequest(Date.now());
    go("circle");
  };
  const screenProps = {
    gameRequest, gameOpened, openGame: (id: string) => void openGame(id),
    view, run, notify, go, startQuest, openQuestion: setDetail, onInvite: () => setInviteOpen("home"), onNewCircle: () => setNewCircle(true),
    journeyMode, openJourney, buildJourney: () => buildJourney(), journeyBuilding, journeyTranslating,
    assessmentStatus: assessment ? assessment.assessment?.status ?? null : undefined, openAssessment,
    writeInJournal, milestoneCounts, relationshipEnabled, berriKnowsOpen, setBerriKnowsOpen,
    covered: !!quest || !!reward || !!detail || !!streakWelcome || widgetTip,
    dayOneReminder, askReminder: offerReminder,
  };
  const goalsData: GoalsData = {
    account: snapshot.account, assessment, onAssessment: setAssessment, onResume: () => setAssessing(true),
    journal, onWrite: writeInJournal, onFeedback: askFeedback, onTogether: () => go("circle"),
  };
  const openers = {
    openRelationship: (start: RelStart) => { go("relationship"); setRelStart(start); },
    openQuestions: (start: ExploreStart) => { go("explore"); setExploreStart(start); },
  };
  const questQuestion = quest ? view.question(quest.ref) : null;
  // Look-back days show the member's own earlier answers (never analysed, never sent anywhere).
  const questLookBack = quest?.context.kind === "journey"
    ? lookBackFor(quest.context.day, day => {
        if (!view.myJourney[day]) return null;
        const ref = view.journeyRef(day);
        const answer = view.answerFor(ref);
        const q = view.question(ref);
        return answer && q ? { question: questionText(q, d), answer: answer.text } : null;
      })
    : undefined;
  const offerRules = useMemo(() => ({ activeDays: new Set(snapshot.progress.activeDates).size, account: snapshot.account, notify }), [snapshot.progress.activeDates, snapshot.account, notify]);

  if (assessing && assessment) {
    return (
      <OfferContext.Provider value={offerRules}>
        <div className={`app app--focus${winter ? " app--winter" : ""}`}>
          <div className="app-topbar"><AccountMenu /></div>
          <main className="screen">
            <AssessmentFlow state={assessment} account={snapshot.account} onState={setAssessment} onFinished={finishAssessment} />
          </main>
        </div>
      </OfferContext.Provider>
    );
  }

  return (
    <OfferContext.Provider value={offerRules}>
    <NotesLayer openRequest={noteRequest} onAlone={openInvite} circle={circle ?? null} account={snapshot.account} notify={notify} hold={askReminder || startOffer || !!quest || !!reward || !!nextCelebration || composerOpen || !!inviteOpen || newCircle}>
    <div className={`app${winter ? " app--winter" : ""}`}>
      <BottomNavigation active={tab} onChange={go} />
      <div className="app-topbar"><AccountMenu onProfile={() => go("profile")} active={tab === "profile"} /></div>
      <main className="screen" key={tab}>
        {tab === "home" && <HomeScreen {...screenProps} {...openers} />}
        {tab === "journal" && <JournalGate><JournalScreen reload={journalRound} account={snapshot.account} today={view.today} notify={notify} starter={starter} reflectRequest={reflectRequest} onJournalState={setJournal} onOpenBerriKnows={() => { setBerriKnowsOpen(true); setTab("profile"); window.scrollTo({ top: 0 }); }} /></JournalGate>}
        {(tab === "journey" || tab === "goals") && <JourneyScreen {...screenProps} goals={goalsData} showGoals={tab === "goals"} />}
        {tab === "world" && <InnerWorldScreen {...screenProps} />}
        {tab === "self" && (
          <SelfScreen
            view={view} go={go} relationshipEnabled={relationshipEnabled}
            {...openers}
          />
        )}
        {tab === "relationship" && (relationshipEnabled ? <RelationshipScreen {...screenProps} start={relStart} /> : <HomeScreen {...screenProps} {...openers} />)}
        {tab === "explore" && <ExploreScreen {...screenProps} start={exploreStart} onCompose={() => setComposerOpen(true)} />}
        {tab === "circle" && (circle ? <CircleScreen {...screenProps} /> : <TogetherSetup onInvite={() => setInviteOpen("home")} onSnapshot={s => { setSnapshot(s); setTab("circle"); }} />)}
        {tab === "profile" && <ProfileScreen {...screenProps} />}
      </main>

      {detail && !quest && <QuestionDetail {...screenProps} questionRef={detail} onClose={() => setDetail(null)} />}

      {quest && questQuestion && (
        <QuestFlow
          key={quest.ref}
          question={questQuestion}
          context={quest.context}
          existing={view.answerFor(quest.ref)}
          draft={drafts[quest.ref]}
          circleNames={quest.context.kind === "goal" ? [] : view.otherNames}
          xp={xpPreview(quest.ref, quest.context)}
          onDraft={dr => setDrafts(prev => ({ ...prev, [quest.ref]: dr }))}
          onClose={() => setQuest(null)}
          onSave={save}
          lookBack={questLookBack}
          onSetAside={canSetAside ? setAside : undefined}
          ai={{
            account: snapshot.account,
            ask: async text => {
              const r = await withAiConsent(() => aiFollowUpAction({ circleId: circle?.id ?? null, questionRef: quest.ref, answerText: text }));
              if (!r) return null;
              if (r.ok) {
                setSnapshot(r.snapshot);
                return { question: r.question };
              }
              return { error: r.error };
            },
          }}
        />
      )}

      {reward && (
        <BerripopCelebration
          seed={view.today}
          reward={reward}
          next={nextStepFor(reward)}
          canShare={view.otherNames.length > 0}
          onShare={async () => {
            const answer = view.answerFor(reward.questionRef);
            if (!answer) return;
            if (await run(shareAnswerAction(answer.id, true))) {
              setReward({ ...reward, shared: true });
              notify(d.common.sharedToast);
            }
          }}
          onClose={() => { setReward(null); go("home"); }}
          onWorld={() => { setReward(null); go("world"); }}
          world={deriveWorld(view, view.snapshot.progress.moments)}
        />
      )}

      {inviteOpen && <PartnerInvite circle={circle ?? null} paying={canShare(snapshot.account.entitlements)} source={inviteOpen} run={run} notify={notify} onClose={() => setInviteOpen(null)} />}
      {newCircle && (
        <NewCircle
          account={snapshot.account} run={run} onClose={() => setNewCircle(false)}
          onCreated={() => { setNewCircle(false); go("circle"); setInviteOpen("home"); }}
          onJoined={() => { setNewCircle(false); go("home"); notify(d.invite.joined); }}
        />
      )}
      {composerOpen && circle && (
        <QuestionComposer
          circleId={circle.id}
          run={run}
          onClose={() => setComposerOpen(false)}
          onCreated={ref => {
            setComposerOpen(false);
            notify(d.questions.composer.added);
            setDetail(ref);
          }}
        />
      )}
      {calmOpen && <CalmSheet from="shortcut" onClose={() => setCalmOpen(false)} />}
      <PushTimeZoneSync />
      <CounterWidgetSync circle={circle ?? null} own={ownCounters} premium={snapshot.account.entitlements.tier !== "free"} today={view.today} />
      <DraftSync userId={view.me.id} notify={notify} onJournal={onDraftsSent} />
      {askReminder && <ReminderPrompt notify={notify} onClose={() => setAskReminder(false)} />}
      {startOffer && !askReminder && <StartOffer account={snapshot.account} notify={notify} onClose={() => setStartOffer(false)} />}
      {/* Once per account: "New: Berri can move!", on Today when nothing else is open. */}
      {!snapshot.me.scenePicked && todayFree && !streakWelcome && (
        <ScenePrompt current={snapshot.me.scene} run={run} notify={notify} />
      )}
      {streakWelcome && todayFree && (
        <StreakWelcome kind={streakWelcome} streak={view.streak} active={view.facts.myActiveDates} today={view.today} onDone={closeStreakWelcome} />
      )}
      {widgetTip && todayFree && !streakWelcome && (
        <WidgetTip streak={view.streak.current} bites={appetite.mealsToday.length} wear={wornHeadItem(snapshot.wardrobe)} onDone={tipDone} onLater={tipLater} />
      )}
      {darkTip && todayFree && !streakWelcome && <DarkTip onDone={closeDarkTip} />}
      {showEmailAsk && <EmailReminderPrompt notify={notify} onDone={() => setEmailAsk("done")} />}
      {toast && <Toast key={toast.id} message={toast.message} />}
      {nextCelebration && !quest && !reward && <Celebration key={`${nextCelebration.kind}:${nextCelebration.id}`} item={nextCelebration} onDone={finishCelebration} />}
    </div>
    </NotesLayer>
    </OfferContext.Provider>
  );
}

/** Együtt without a circle yet: invite somebody, join with a code or start a named circle. Everything personal stays as it is. */
function TogetherSetup({ onInvite, onSnapshot }: { onInvite: () => void; onSnapshot: (s: Snapshot) => void }) {
  const { locale } = useI18n();
  const c = TOGETHER_COPY[locale === "en" ? "en" : "hu"];
  const [more, setMore] = useState(false);
  return (
    <div className="stack">
      <header className="page-head"><div><span className="eyebrow">{c.aloneEyebrow}</span><h1>{c.aloneTitle}</h1></div></header>
      <TogetherInvite onInvite={onInvite}>
        {more ? <CircleSetup onSnapshot={onSnapshot} /> : <button type="button" className="btn btn--text btn--inline" onClick={() => setMore(true)}>{c.haveCode}</button>}
      </TogetherInvite>
    </div>
  );
}
