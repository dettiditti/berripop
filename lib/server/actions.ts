"use server";

import { cookies, headers } from "next/headers";
import { currentUser } from "@clerk/nextjs/server";
import { appOrigin } from "../billing/origin";
import { isPaidPlan, type BillingInterval, type PaidPlanId } from "../billing/plans";
import { isBuyerRegion, type BuyerRegion } from "../billing/sales";
import { castVote, gameNews, gameState, hostGame, reactToResult, startGame, type GameReply } from "./games";
import type { CounterLook } from "@/lib/circle/look";
import type { ActionResult, AnswerContext, QuestionRef, RewardDTO } from "../domain/types";
import { isLocale, LOCALE_COOKIE } from "../i18n/config";
import { makeI18n } from "../i18n/format";
import { track, trackDaily, type FunnelEvent } from "./analytics";
import type { AssessmentResult } from "../assessment/types";
import * as account from "./account";
import * as assessment from "./assessment";
import * as billing from "./billing";
import * as checkin from "./checkin";
import * as habitsService from "./habits";
import type { CheckinInput } from "../checkin/checkin";
import * as growth from "./growth";
import * as journal from "./journal";
import * as berriKnows from "./berriKnows";
import * as attribution from "./attribution";
import * as dailyQuestion from "./dailyQuestion";
import { circleToday } from "../domain/rules";
import { isNativeApp } from "../native";
import type { Source } from "../attribution";
import type { BerriKnowsDTO } from "../berriKnows";
import * as thought from "./thought";
import type { ThoughtResult, ThoughtSessionDTO, ThoughtState } from "../thought/types";
import * as relationship from "./relationship";
import { PREMIUM_FEATURES, type ReflectionTeaser, type RelationshipReflection, type RelationshipResult, type RelationshipState, type SummaryRecordDTO, type TranslationRecordDTO, type TriggerRecordDTO } from "../relationship/types";
import * as legal from "./legal";
import { loadMilestoneCounts } from "./milestones";
import type { MilestoneCounts } from "../milestones";
import type { JournalResult } from "../journal/types";
import * as goalJourney from "./goalJourney";
import * as personal from "./personal";
import * as push from "./push";
import * as emailReminders from "./emailReminders";
import * as advent from "./advent";
import * as berriGrowth from "./berriGrowth";
import type { PushPrefs } from "../push/schedule";
import { getMemberProfile, setMemberProfile } from "./profile";
import type { MemberProfile } from "../profile/model";
import * as service from "./service";
import { closeNote, keepNote, noteBox, notesState, removeKeptNote, sendNote } from "./notes";
import { requireUserId } from "./session";
import { startPremiumTrial } from "./trial";
import { recordApplePurchase, type AppleResult } from "./apple";
import { APPLE_PRODUCT_IDS } from "../billing/apple";
import { setShare, shareState, type ShareResult, type ShareState } from "./share";
import { appAccountToken } from "../billing/apple-token";
import { joinWaitlist } from "./waitlist";
import { nativeSignIn, type NativeSignInResult } from "./nativeSignIn";
import { readWaitlist, type WaitlistError, type WaitlistInput } from "../waitlist";

/** Server actions: authenticate the caller, then delegate to the circle, growth or billing services. */

async function origin() {
  return appOrigin(process.env, await headers());
}

async function locale(): Promise<"hu" | "en"> {
  const v = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(v) ? v : "hu";
}

/* ---------- Goals, AI and billing ---------- */

export async function createGoalAction(input: { title: string; details: string; source: string }): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" };
  return growth.createGoal(userId, input);
}

export async function updateGoalAction(goalId: string, input: { title: string; details: string }): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" };
  return growth.updateGoal(userId, goalId, input);
}

export async function setGoalStatusAction(goalId: string, status: "active" | "paused"): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" };
  return growth.setGoalStatus(userId, goalId, status === "active" ? "active" : "paused");
}

export async function deleteGoalAction(goalId: string): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" };
  return growth.deleteGoal(userId, goalId);
}

export async function aiFollowUpAction(input: { circleId: string | null; questionRef: QuestionRef; answerText: string }) {
  const userId = await requireUserId();
  if (!userId) return { ok: false as const, error: "unauthorized" as const };
  return growth.aiFollowUp(userId, { ...input, locale: await locale() });
}

export async function weeklySummaryAction(circleId: string | null) {
  const userId = await requireUserId();
  if (!userId) return { ok: false as const, error: "unauthorized" as const };
  return growth.weeklySummary(userId, { circleId, locale: await locale() });
}

export async function startCheckoutAction(interval: BillingInterval, plan: PaidPlanId = "premium", region: BuyerRegion = "home") {
  const userId = await requireUserId();
  if (!userId) return { ok: false as const, error: "unauthorized" as const };
  if ((interval !== "month" && interval !== "year") || !isPaidPlan(plan) || !isBuyerRegion(region)) return { ok: false as const, error: "invalid" as const };
  // No payment before the current Terms are accepted (the pricing page sits outside the in-app gate).
  if ((await legal.getLegalStatus(userId)).terms !== "granted") return { ok: false as const, error: "terms_required" as const };
  const user = await currentUser();
  return billing.createCheckoutSession(userId, plan, interval, await origin(), { email: user?.primaryEmailAddress?.emailAddress, locale: await locale(), region });
}

/** Starts the one-time 4-day trial (no card, no renewal). */
/** `source`: where the trial was started from (a test result's one-tap card), for attribution only. */
/** Website only: in the iPhone app the trial is the App Store's own free trial on the annual plan. */
export async function startTrialAction(source?: string) {
  const userId = await requireUserId();
  if (!userId) return { ok: false as const, error: "unauthorized" as const };
  if (isNativeApp((await headers()).get("user-agent"))) return { ok: false as const, error: "in_app" as const };
  if ((await legal.getLegalStatus(userId)).terms !== "granted") return { ok: false as const, error: "terms_required" as const };
  return startPremiumTrial(userId, new Date(), typeof source === "string" && (RELATIONSHIP_CONTEXTS.has(source) || source === "start") ? source : undefined);
}

/** One subscription for two: who the member's plan also covers (null without a plan of their own). */
export async function premiumShareAction(): Promise<ShareState | null> {
  const userId = await requireUserId();
  return userId ? shareState(userId) : null;
}

/** Gives Premium to one person from the member's circles, or takes it back (null). */
export async function setPremiumShareAction(partnerId: string | null): Promise<ShareResult | { ok: false; error: "unauthorized" }> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" };
  return setShare(userId, partnerId);
}

/** Premium ⇄ Premium Plus for a member who already pays (Stripe Customer Portal confirmation). */
export async function changePlanAction(plan: PaidPlanId) {
  const userId = await requireUserId();
  if (!userId) return { ok: false as const, error: "unauthorized" as const };
  if (!isPaidPlan(plan)) return { ok: false as const, error: "invalid" as const };
  return billing.createPlanChangeSession(userId, plan, await origin(), await locale());
}

/** Success page: asks Stripe (server-side) whether this user's checkout really completed. */
export async function confirmCheckoutAction(sessionId: string) {
  const userId = await requireUserId();
  if (!userId) return { state: "invalid" as const, plan: "free" as const };
  const { state, entitlements } = await billing.confirmCheckout(userId, sessionId);
  return { state, plan: entitlements.plan };
}

export async function openBillingPortalAction() {
  const userId = await requireUserId();
  if (!userId) return { ok: false as const, error: "unauthorized" as const };
  return billing.createPortalSession(userId, await origin(), await locale());
}

/* ---------- App Store purchases (inside the iPhone app) ---------- */

/** What the in-app store needs: the product ids and this account's purchase token (no personal data in it). */
export async function appleStoreSetupAction() {
  const userId = await requireUserId();
  if (!userId) return null;
  return { token: appAccountToken(userId), products: APPLE_PRODUCT_IDS };
}

/** A purchase or restore from the app: Apple's signed transaction, verified on the server before anything is stored. */
export async function recordApplePurchaseAction(signedTransaction: string): Promise<AppleResult | { ok: false; error: "unauthorized" }> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" };
  return recordApplePurchase(userId, signedTransaction);
}

/** Client-side funnel events: a fixed allowlist, no free text. */
const CLIENT_EVENTS = new Set<string>([
  "shortcut_opened", "app_icon_chosen", "counter_widget_set", "review_native_asked",
  "pricing_viewed", "upgrade_prompt_shown", "upgrade_prompt_dismissed", "checkout_canceled", "premium_feature_requested",
  "today_step_started", "weekly_recap_viewed",
  "partner_invite_shown", "partner_invite_sent", "partner_invite_dismissed",
  "calm_opened", "calm_breath_completed", "calm_sound_started",
  "review_ask_shown", "review_ask_clicked", "review_ask_dismissed",
  "habits_popup_seen", "habits_popup_later", "whats_new_seen", "whats_new_action",
  // Journal save flow; draft_started and final_save_succeeded are recorded by the server only.
  "journal_draft_autosaved", "journal_final_save_clicked", "journal_final_save_failed", "journal_editor_closed_with_draft", "journal_ai_reflection_requested",
  "journal_question_selected",
  "apple_purchase_started", "apple_purchase_failed", "apple_purchase_result", "apple_store_unavailable",
  "feature_paywall_viewed",
  // Sign-up page steps, sent before sign-in (so without a user id).
  "signup_page_viewed", "signup_form_started", "signup_submitted", "signup_social_clicked", "signup_verify_viewed", "signup_error_shown", "signup_error_field",
  // Landing page App Store links, also before sign-in.
  "app_store_clicked",
  // Website mini test, before sign-in.
  "mini_test_started", "mini_test_completed", "mini_test_signup_clicked",
  // iPhone reminder sheet and permission; theme choice.
  "reminder_prompt_checked", "reminder_prompt_answered", "push_permission_result", "theme_chosen",
  // Berri growing up: a new stage seen (berri_growth_chosen is recorded by the server only).
  "berri_grew",
  // Berri's treasure chest and daily surprise (berri_item_picked is recorded by the server only).
  "chest_opened", "starter_gift_shown", "surprise_opened",
  // A new member's first-day list on Today.
  "day_one_step", "day_one_completed",
  // "Kik vagytok egymásnak?" on Today: rather leave it as it is (circle_kind_set is recorded by the server only).
  "circle_kind_kept",
  "partner_answer_opened",
]);
export async function trackAction(event: string, context?: string): Promise<void> {
  if (!CLIENT_EVENTS.has(event)) return;
  const userId = await requireUserId();
  await track(userId, event as FunnelEvent, { context });
}

/** A plan picked on the pricing page or in the App Store list (before any payment). */
export async function trackPlanSelectedAction(plan: string, interval: string, context?: string): Promise<void> {
  if (!isPaidPlan(plan) || (interval !== "month" && interval !== "year")) return;
  const userId = await requireUserId();
  await track(userId, "plan_selected", { plan, interval, context });
}

/** Once per member per local day: the base of the retention numbers (docs/analytics.md). */
export async function appOpenedAction(): Promise<void> {
  const userId = await requireUserId();
  if (userId) await trackDaily(userId, "app_opened");
}

/** Once per member per local day: this device's push permission (iPhone app) or theme in use. */
export async function trackDeviceStateAction(event: "push_state" | "theme_in_use" | "app_lock", context: string): Promise<void> {
  if (event !== "push_state" && event !== "theme_in_use" && event !== "app_lock") return;
  const userId = await requireUserId();
  if (userId) await trackDaily(userId, event, { context });
}

/* ---------- Circles ---------- */

export async function getSnapshotAction(circleId?: string | null): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" } as const;
  return service.getSnapshot(userId, circleId);
}

export async function setDisplayNameAction(name: string): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" } as const;
  return service.setDisplayName(userId, name);
}

/** The optional age range and gender, for the Settings card. */
export async function getProfileAction(): Promise<{ ok: true; profile: MemberProfile } | { ok: false; error: "unauthorized" }> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" };
  return { ok: true, profile: await getMemberProfile(userId) };
}

/** Saves the optional age range and gender (null clears one). Only shapes the tone of AI answers. */
export async function setProfileAction(patch: { ageRange?: string | null; gender?: string | null }): Promise<{ ok: true; profile: MemberProfile } | { ok: false; error: "unauthorized" }> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" };
  return { ok: true, profile: await setMemberProfile(userId, patch) };
}

export async function setSceneAction(scene: string): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" } as const;
  return service.setScene(userId, scene);
}

export async function buyBerriItemAction(itemId: string): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" } as const;
  return service.buyItem(userId, itemId);
}

export async function equipBerriItemAction(itemId: string, on: boolean): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" } as const;
  return service.equipItem(userId, itemId, on === true);
}

export async function dismissScenePromptAction(): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" } as const;
  return service.dismissScenePrompt(userId);
}

export async function createCircleAction(name: string): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" } as const;
  return service.createCircle(userId, name);
}

export async function joinCircleAction(code: string): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" } as const;
  return service.joinCircle(userId, code);
}

export async function switchCircleAction(circleId: string): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" } as const;
  return service.switchCircle(userId, circleId);
}

export async function renameCircleAction(circleId: string, name: string): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" } as const;
  return service.renameCircle(userId, circleId, name);
}

export async function setOwnCounterAction(patch: { addDate?: { title: string; date: string }; removeDate?: string; look?: { id: string } & CounterLook }, circleId?: string): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" } as const;
  return service.setOwnCounter(userId, patch, circleId);
}

export async function setCircleDetailsAction(circleId: string, patch: { kind?: string | null; label?: string; addDate?: { title: string; date: string }; removeDate?: string; look?: { id: string } & CounterLook }): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" } as const;
  return service.setCircleDetails(userId, circleId, patch);
}

export async function regenerateInviteAction(circleId: string): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" } as const;
  return service.regenerateInvite(userId, circleId);
}

export async function removeMemberAction(circleId: string, memberId: string): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" } as const;
  return service.removeMember(userId, circleId, memberId);
}

export async function leaveCircleAction(circleId: string): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" } as const;
  return service.leaveCircle(userId, circleId);
}

export async function deleteCircleAction(circleId: string): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" } as const;
  return service.deleteCircle(userId, circleId);
}

export async function createQuestionAction(circleId: string, text: string, category: string, addToCircle: boolean): Promise<ActionResult<QuestionRef>> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" } as const;
  return service.createQuestion(userId, circleId, text, category, addToCircle);
}

export async function addQuestionToCircleAction(circleId: string, ref: QuestionRef): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" } as const;
  return service.addQuestionToCircle(userId, circleId, ref);
}

export async function toggleSavedAction(circleId: string | null, ref: QuestionRef): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" } as const;
  return service.toggleSaved(userId, circleId, ref);
}

export async function saveAnswerAction(input: {
  circleId: string;
  questionRef: QuestionRef;
  text: string;
  reflection: string;
  reflectionPrompt: string;
  share: boolean;
  context: AnswerContext;
}): Promise<ActionResult<RewardDTO>> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" } as const;
  return service.saveAnswer(userId, input);
}

export async function shareAnswerAction(answerId: string, share: boolean): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" } as const;
  return service.shareAnswer(userId, answerId, share);
}

export async function deleteAnswerAction(answerId: string): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" } as const;
  return service.deleteAnswer(userId, answerId);
}

/* ---------- Own path (with or without a circle) ---------- */

export async function savePersonalAnswerAction(input: {
  questionRef: QuestionRef;
  text: string;
  reflection: string;
  reflectionPrompt: string;
  context: AnswerContext;
}): Promise<ActionResult<RewardDTO>> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" } as const;
  return personal.savePersonalAnswer(userId, input);
}

/** Sets today's daily question aside ("Most nem volt ilyen" / "Inkább mást kérek") and returns the light one instead. */
export async function setAsideDailyAction(input: { questionRef: QuestionRef; outcome: "not_this_time" | "swapped" }): Promise<ActionResult<{ questionRef: QuestionRef; context: AnswerContext }>> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" } as const;
  return personal.setAsideDaily(userId, input);
}

/** Builds (or, when the goals changed, rebuilds) the member's own journey from their goals. One AI call. */
export async function buildGoalJourneyAction(): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" } as const;
  return goalJourney.buildGoalJourney(userId, await locale());
}

/** After a language switch: the member's own journey follows the new language. One AI call, not counted in the allowance. */
export async function translateGoalJourneyAction(): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" } as const;
  return goalJourney.translateGoalJourney(userId, await locale());
}

export async function deletePersonalAnswerAction(answerId: string): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" } as const;
  return personal.deletePersonalAnswer(userId, answerId);
}

export async function addMomentAction(input: personal.MomentInput): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" } as const;
  return personal.addMoment(userId, input);
}

export async function deleteMomentAction(momentId: string): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" } as const;
  return personal.deleteMoment(userId, momentId);
}

export async function saveCheckinAction(input: CheckinInput): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" } as const;
  return checkin.saveCheckin(userId, input);
}

/** "Think it through together" on today's check-in (an AI request the member starts). */
export async function thinkTogetherAction(): Promise<ActionResult<{ safety: boolean }>> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" } as const;
  return checkin.thinkTogether(userId, await locale());
}

export async function deleteCheckinAction(): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" } as const;
  return checkin.deleteCheckin(userId);
}

/** Replaces the member's daily habits (ready-list keys and, with Premium, own words). */
export async function saveHabitsAction(picks: unknown): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" } as const;
  return habitsService.saveHabits(userId, picks);
}

/** Ticks or unticks one of today's habits; `from` is where (popup or card), for analytics only. */
export async function checkHabitAction(habitId: string, done: boolean, from?: string): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" } as const;
  if (typeof habitId !== "string" || typeof done !== "boolean") return { ok: false, error: "invalid" } as const;
  return habitsService.checkHabit(userId, habitId, done, from);
}

/** Moves moments saved on this device to the member's account (once). */
export async function importMomentsAction(items: unknown): Promise<ActionResult<number>> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" } as const;
  return personal.importMoments(userId, items);
}

export async function toggleReactionAction(answerId: string, emoji: string): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" } as const;
  return service.toggleReaction(userId, answerId, emoji);
}
export async function startPersonalPathAction(): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" } as const;
  return service.startPersonalPath(userId);
}

export async function setLocaleAction(locale: string): Promise<{ ok: boolean }> {
  const userId = await requireUserId();
  if (!userId) return { ok: false };
  return service.setLocale(userId, locale);
}

export async function previewInviteAction(code: string): Promise<{ ok: true; name: string; members: number; alreadyMember: boolean } | { ok: false; error: string }> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" };
  return service.previewInvite(userId, code);
}

/* ---------- Gondolatboncoló (owner-only; off unless THOUGHT_DISSECTOR_ENABLED=1) ---------- */

const noThoughtUser = { ok: false, error: "unauthorized" } as const;

export async function getThoughtStateAction(): Promise<{ ok: true; state: ThoughtState } | typeof noThoughtUser> {
  const userId = await requireUserId();
  if (!userId) return noThoughtUser;
  return { ok: true, state: await thought.loadThoughtState(userId) };
}

export async function startThoughtAction(input: { startKey: string; problem: string; journalEntryId?: string | null }): Promise<ThoughtResult<ThoughtSessionDTO>> {
  const userId = await requireUserId();
  if (!userId) return noThoughtUser;
  return thought.startThought(userId, input, await locale());
}

export async function replyThoughtAction(id: string, input: { answer?: string; skip?: boolean }): Promise<ThoughtResult<ThoughtSessionDTO>> {
  const userId = await requireUserId();
  if (!userId) return noThoughtUser;
  return thought.replyThought(userId, id, input, await locale());
}

export async function summarizeThoughtAction(id: string): Promise<ThoughtResult<ThoughtSessionDTO>> {
  const userId = await requireUserId();
  if (!userId) return noThoughtUser;
  return thought.summarizeThought(userId, id, await locale());
}

export async function continueThoughtAction(id: string): Promise<ThoughtResult<ThoughtSessionDTO>> {
  const userId = await requireUserId();
  if (!userId) return noThoughtUser;
  return thought.continueThought(userId, id);
}

export async function getThoughtAction(id: string): Promise<ThoughtResult<ThoughtSessionDTO>> {
  const userId = await requireUserId();
  if (!userId) return noThoughtUser;
  return thought.getThought(userId, id);
}

export async function deleteThoughtAction(id: string): Promise<ThoughtResult> {
  const userId = await requireUserId();
  if (!userId) return noThoughtUser;
  return thought.deleteThought(userId, id);
}

export async function saveThoughtToJournalAction(id: string, parts: { summary?: boolean; map?: boolean; transcript?: boolean }): Promise<ThoughtResult<{ entryId: string }>> {
  const userId = await requireUserId();
  if (!userId) return noThoughtUser;
  return thought.saveThoughtToJournal(userId, id, parts, await locale());
}

export async function thoughtPatternsAction(optIn: boolean): Promise<ThoughtResult<string[]>> {
  const userId = await requireUserId();
  if (!userId) return noThoughtUser;
  return thought.thoughtPatterns(userId, optIn, await locale());
}

export async function thoughtEventAction(event: string): Promise<void> {
  const userId = await requireUserId();
  if (userId) await thought.thoughtClientEvent(userId, event);
}

/* ---------- Daily journal (owner-only) ---------- */

const noUser = { ok: false, error: "unauthorized" } as const;

export async function getJournalAction(): Promise<JournalResult> {
  const userId = await requireUserId();
  if (!userId) return noUser;
  return { ok: true, state: await journal.loadJournal(userId) };
}

export async function saveJournalEntryAction(input: { id?: string | null; newId?: string; body: string; status: "draft" | "saved" }): Promise<JournalResult<string>> {
  const userId = await requireUserId();
  if (!userId) return noUser;
  return journal.saveEntry(userId, { id: input.id, newId: input.newId, body: input.body, status: input.status });
}

/** A journal text written in the iPhone app without internet. */
export async function syncPhoneEntryAction(draft: { id: string; text: string; date: string; done: boolean; at: number }): Promise<JournalResult<string>> {
  const userId = await requireUserId();
  if (!userId) return noUser;
  return journal.syncPhoneEntry(userId, draft);
}

/** Counts for the member's own milestones on Profile (numbers only). */
export async function getMilestonesAction(): Promise<MilestoneCounts | null> {
  const userId = await requireUserId();
  if (!userId) return null;
  return loadMilestoneCounts(userId);
}

export async function setEntryMoodAction(entryId: string, mood: string | null): Promise<JournalResult> {
  const userId = await requireUserId();
  if (!userId) return noUser;
  return journal.setEntryMood(userId, entryId, mood);
}

export async function deleteJournalEntryAction(entryId: string): Promise<JournalResult> {
  const userId = await requireUserId();
  if (!userId) return noUser;
  return journal.deleteEntry(userId, entryId);
}

/** The member's approved "Amit Berri rólad tud" list goes along unless they switched it off there. */
export async function reflectOnEntryAction(entryId: string, mode: string = "reflect"): Promise<JournalResult<{ reflectionId: string; safety: boolean }>> {
  const userId = await requireUserId();
  if (!userId) return noUser;
  return journal.reflectOnEntry(userId, entryId, await locale(), mode);
}

export async function reflectionFeedbackAction(reflectionId: string, feedback: "helpful" | "not_helpful", correction?: string): Promise<JournalResult> {
  const userId = await requireUserId();
  if (!userId) return noUser;
  return journal.reflectionFeedback(userId, reflectionId, feedback === "helpful" ? "helpful" : "not_helpful", correction);
}

export async function saveInsightAction(input: { kind: string; text: string; goalId?: string | null; sourceEntryId?: string | null; origin: "user" | "ai_suggested" }): Promise<JournalResult> {
  const userId = await requireUserId();
  if (!userId) return noUser;
  return journal.saveInsight(userId, input);
}

export async function updateInsightAction(insightId: string, text: string): Promise<JournalResult> {
  const userId = await requireUserId();
  if (!userId) return noUser;
  return journal.updateInsight(userId, insightId, text);
}

export async function deleteInsightAction(insightId: string): Promise<JournalResult> {
  const userId = await requireUserId();
  if (!userId) return noUser;
  return journal.deleteInsight(userId, insightId);
}

export async function weeklyJournalAction() {
  const userId = await requireUserId();
  if (!userId) return noUser;
  return journal.weeklyJournal(userId, await locale());
}

/* ---------- "Amit Berri rólad tud" ---------- */

export async function berriKnowsAction(): Promise<{ ok: true; knows: BerriKnowsDTO } | { ok: false }> {
  const userId = await requireUserId();
  if (!userId) return { ok: false };
  return { ok: true, knows: await berriKnows.loadBerriKnows(userId) };
}

/** The one switch on the list: may AI reflections use it? */
export async function setBerriMemoryAction(on: boolean): Promise<{ ok: true; knows: BerriKnowsDTO } | { ok: false }> {
  const userId = await requireUserId();
  if (!userId) return { ok: false };
  if (!(await berriKnows.setBerriMemory(userId, on === true))) return { ok: false };
  return { ok: true, knows: await berriKnows.loadBerriKnows(userId) };
}

export async function exportJournalAction() {
  const userId = await requireUserId();
  if (!userId) return null;
  return journal.exportJournal(userId);
}

export async function deleteAllJournalAction(): Promise<JournalResult> {
  const userId = await requireUserId();
  if (!userId) return noUser;
  return journal.deleteAllJournal(userId);
}

/* ---------- My Path assessment (owner-only) ---------- */

export async function getAssessmentAction(): Promise<AssessmentResult> {
  const userId = await requireUserId();
  if (!userId) return noUser;
  return { ok: true, state: await assessment.loadAssessmentState(userId) };
}

export async function startAssessmentAction(): Promise<AssessmentResult> {
  const userId = await requireUserId();
  if (!userId) return noUser;
  return assessment.startAssessment(userId);
}

export async function saveAssessmentAnswersAction(answers: unknown, step: number): Promise<AssessmentResult> {
  const userId = await requireUserId();
  if (!userId) return noUser;
  return assessment.saveAnswers(userId, answers, step);
}

export async function requestAssessmentFollowupAction(): Promise<AssessmentResult> {
  const userId = await requireUserId();
  if (!userId) return noUser;
  return assessment.requestFollowup(userId, await locale());
}

export async function answerAssessmentFollowupAction(index: number, answer: string): Promise<AssessmentResult> {
  const userId = await requireUserId();
  if (!userId) return noUser;
  return assessment.answerFollowup(userId, index, String(answer ?? ""));
}

export async function generatePathPlanAction(): Promise<AssessmentResult> {
  const userId = await requireUserId();
  if (!userId) return noUser;
  return assessment.generatePlan(userId, await locale());
}

export async function acceptPathPlanAction(plan: unknown): Promise<AssessmentResult> {
  const userId = await requireUserId();
  if (!userId) return noUser;
  return assessment.acceptPlan(userId, plan);
}

export async function skipAssessmentAction(): Promise<AssessmentResult> {
  const userId = await requireUserId();
  if (!userId) return noUser;
  return assessment.skipAssessment(userId);
}

export async function setPathStepDoneAction(stepId: string, done: boolean): Promise<AssessmentResult> {
  const userId = await requireUserId();
  if (!userId) return noUser;
  return assessment.setStepDone(userId, stepId, done === true);
}

/* ---------- Terms acceptance and AI consent ---------- */

export async function getLegalStatusAction(): Promise<legal.LegalStatus | null> {
  const userId = await requireUserId();
  if (!userId) return null;
  return legal.getLegalStatus(userId);
}

/** The client sends the Terms version it showed; a stale one is refused. */
export async function acceptTermsAction(version: string) {
  const userId = await requireUserId();
  if (!userId) return { ok: false as const, error: "unauthorized" as const };
  return legal.acceptTerms(userId, String(version));
}

export async function setAiConsentAction(granted: boolean, version: string) {
  const userId = await requireUserId();
  if (!userId) return { ok: false as const, error: "unauthorized" as const };
  return legal.setAiConsent(userId, granted === true, String(version));
}

/* ---------- Daily reminder (iPhone app) ---------- */

/** `on`: whether this phone gets the daily reminder after the call. */
export async function setPushReminderAction(token: string, on: boolean, timeZone?: string): Promise<{ ok: boolean; on: boolean }> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, on: false };
  const ok = on ? await push.savePushDevice(userId, token, timeZone) : await push.removePushDevice(userId, token);
  return { ok, on: ok ? on : !on };
}

/* ---------- Advent calendar ---------- */

/** This December's opened windows, or null outside December. */
export async function getAdventAction(): Promise<advent.AdventState | null> {
  const userId = await requireUserId();
  if (!userId) return null;
  return advent.loadAdvent(userId);
}

/**
 * Opens one window (today's or a missed one); its star and any gift are counted
 * on the server. Returns the fresh snapshot too, so the star count and Berri's
 * world update at once.
 */
export async function openAdventWindowAction(day: number): Promise<ActionResult<{ state: advent.AdventState; gift: string | null; fresh: boolean }>> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" } as const;
  const r = await advent.openWindow(userId, Number(day));
  if (!r.ok) return { ok: false, error: "invalid" } as const;
  const snap = await service.getSnapshot(userId);
  if (!snap.ok) return snap;
  return { ok: true, snapshot: snap.snapshot, data: { state: r.state, gift: r.gift, fresh: r.fresh } };
}

/* ---------- Berri growing up ---------- */

/** The one-time choice of a member from before growing up: keep today's Berri or raise Berri from a seed. */
export async function chooseBerriGrowthAction(choice: "keep" | "restart"): Promise<ActionResult<null>> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" } as const;
  if (choice !== "keep" && choice !== "restart") return { ok: false, error: "invalid" } as const;
  await berriGrowth.chooseBerriGrowth(userId, choice);
  await track(userId, "berri_growth_chosen", { context: choice });
  const snap = await service.getSnapshot(userId);
  if (!snap.ok) return snap;
  return { ok: true, snapshot: snap.snapshot, data: null };
}

/* ---------- Email reminder (opt-in) ---------- */

/** "on", "off", or "unasked" (never said yes or no: the popup may offer it). */
export async function getEmailReminderAction(): Promise<{ ok: boolean; state: emailReminders.EmailReminderState }> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, state: "off" };
  return { ok: true, state: await emailReminders.getEmailReminderState(userId) };
}

/** The member's own yes or no, from the popup or Settings. */
export async function setEmailReminderAction(on: boolean, context: "popup" | "settings"): Promise<{ ok: boolean; state: emailReminders.EmailReminderState }> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, state: "off" };
  const where = context === "popup" ? "popup" : "settings";
  return { ok: true, state: await emailReminders.setEmailReminders(userId, on === true, where) };
}

/** On app launch: updates the time zone of this phone if it is registered. */
export async function refreshPushTimeZoneAction(token: string, timeZone: string): Promise<void> {
  const userId = await requireUserId();
  if (userId) await push.refreshPushTimeZone(userId, token, timeZone);
}

/** This phone's notification choices, or null when they are off on it. */
export async function pushPrefsAction(token: string): Promise<PushPrefs | null> {
  const userId = await requireUserId();
  if (!userId) return null;
  return push.getPushPrefs(userId, token);
}

export async function setPushPrefsAction(token: string, patch: Partial<PushPrefs>): Promise<PushPrefs | null> {
  const userId = await requireUserId();
  if (!userId) return null;
  return push.setPushPrefs(userId, token, patch);
}

/** Settings: a test notification to this phone right now. */
export async function sendTestPushAction(token: string): Promise<{ sent: boolean; code?: string }> {
  const userId = await requireUserId();
  if (!userId) return { sent: false, code: "signed_out" };
  const s = makeI18n(await locale()).d.settings;
  return push.sendTestPush(userId, token, { title: "Berripop", body: s.notifyTestBody });
}

/* ---------- Account: export and deletion ---------- */

export async function exportAccountAction() {
  const userId = await requireUserId();
  if (!userId) return null;
  return account.exportAccount(userId);
}

/**
 * Deletes the signed-in member's data, then their Clerk login. The confirmation
 * word and the subscription rule are checked on the server.
 */
export async function deleteAccountAction(confirmation: string): Promise<{ ok: true; loginDeleted: boolean } | { ok: false; error: account.DeleteError }> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "unauthorized" };
  return account.deleteAccountAndLogin(userId, confirmation);
}

/* ---------- Phone-app waitlist (landing page, no sign-in) ---------- */

/** Saves a landing-page sign-up for the phone-app launch notice. Needs the consent box ticked. */
export async function joinAppWaitlistAction(input: WaitlistInput): Promise<{ ok: true } | { ok: false; error: WaitlistError | "server" }> {
  const r = readWaitlist(input);
  if (!r.ok) return r.error === "bot" ? { ok: true } : { ok: false, error: r.error };
  try {
    await joinWaitlist(r.entry);
    return { ok: true };
  } catch {
    console.error("waitlist: save failed");
    return { ok: false, error: "server" };
  }
}

/**
 * Sign in with Apple or Google in the iPhone app: checks the app's identity
 * token on the server and returns a one-time Clerk sign-in ticket (lib/server/nativeSignIn).
 */
export async function nativeSignInAction(provider: "apple" | "google", idToken: string, firstName?: string, lastName?: string): Promise<NativeSignInResult> {
  if (provider !== "apple" && provider !== "google") return { ok: false, code: "bad_provider" };
  return nativeSignIn(provider, idToken, firstName, lastName);
}

/* ---------- Kapcsolati világ ---------- */

const noRelUser = { ok: false, error: "unauthorized" } as const;

/** The module's state; also counts the visit (relationship_module_opened, once a day). */
export async function getRelationshipStateAction(opts: { opened?: boolean } = {}): Promise<{ ok: true; state: RelationshipState } | typeof noRelUser> {
  const userId = await requireUserId();
  if (!userId) return noRelUser;
  const state = await relationship.loadRelationshipState(userId);
  if (opts.opened && state.enabled) await trackDaily(userId, "relationship_module_opened", { context: "relationship" });
  return { ok: true, state };
}

export async function saveLoveLanguageAction(input: { receive: string[]; give: string[] }): Promise<RelationshipResult<{ id: string }>> {
  const userId = await requireUserId();
  if (!userId) return noRelUser;
  const r = await relationship.saveLoveLanguage(userId, input);
  if (r.ok) await track(userId, "love_language_test_completed", { context: "relationship" });
  return r;
}

export async function saveAttachmentAction(input: { answers: number[] }): Promise<RelationshipResult<{ id: string }>> {
  const userId = await requireUserId();
  if (!userId) return noRelUser;
  const r = await relationship.saveAttachment(userId, input);
  if (r.ok) await track(userId, "attachment_test_completed", { context: "relationship" });
  return r;
}

/** Kapcsolati pillanatkép. Tracked as completed only: never the answers, the result or whether safety mode is on. */
export async function saveSnapshotAction(input: { answers: number[]; safety: number[]; thenNow: string[] }): Promise<RelationshipResult<{ id: string }>> {
  const userId = await requireUserId();
  if (!userId) return noRelUser;
  const r = await relationship.saveSnapshot(userId, input);
  if (r.ok) await track(userId, "snapshot_test_completed", { context: "relationship" });
  return r;
}

export async function relationshipReflectionAction(recordId: string): Promise<RelationshipResult<RelationshipReflection | ReflectionTeaser>> {
  const userId = await requireUserId();
  if (!userId) return noRelUser;
  return relationship.reflectOnResult(userId, recordId, await locale());
}

export async function analyzeTriggerAction(input: { situation: string; feelings: string[]; thought: string; reactions: string[]; reactionNote: string }): Promise<RelationshipResult<TriggerRecordDTO>> {
  const userId = await requireUserId();
  if (!userId) return noRelUser;
  return relationship.analyzeTrigger(userId, input, await locale());
}

export async function translateSentenceAction(input: { original: string; who: string | null }): Promise<RelationshipResult<TranslationRecordDTO>> {
  const userId = await requireUserId();
  if (!userId) return noRelUser;
  return relationship.translateSentence(userId, input, await locale());
}

/** The weekly growth summary, on request (Premium; at most one a week). */
export async function relationshipSummaryAction(): Promise<RelationshipResult<SummaryRecordDTO>> {
  const userId = await requireUserId();
  if (!userId) return noRelUser;
  return relationship.weeklySummary(userId, await locale());
}

export async function deleteRelationshipRecordAction(id: string): Promise<RelationshipResult> {
  const userId = await requireUserId();
  if (!userId) return noRelUser;
  return relationship.deleteRelationshipRecord(userId, id);
}

export async function deleteAllRelationshipAction(): Promise<RelationshipResult> {
  const userId = await requireUserId();
  if (!userId) return noRelUser;
  return relationship.deleteAllRelationship(userId);
}

const RELATIONSHIP_CLIENT_EVENTS = new Set<string>(["love_language_test_started", "attachment_test_started", "snapshot_test_started", "premium_feature_previewed", "premium_paywall_viewed", "premium_checkout_started", "trial_offer_seen"]);
const RELATIONSHIP_CONTEXTS = new Set<string>(PREMIUM_FEATURES);

/** Module events from the app: an allowlisted name and a feature context, never content. */
export async function relationshipEventAction(event: string, context: string = "relationship"): Promise<void> {
  if (!RELATIONSHIP_CLIENT_EVENTS.has(event) || !RELATIONSHIP_CONTEXTS.has(context)) return;
  const userId = await requireUserId();
  if (userId) await track(userId, event as FunnelEvent, { context });
}

/* ---------- Where members come from (lib/attribution.ts) ---------- */

/** The link tag kept in this browser before sign-up (?src=tiktok), credited once to the new account. */
export async function signupRefAction(src: string): Promise<void> {
  const userId = await requireUserId();
  if (!userId) return;
  await attribution.recordSignupRef(userId, src);
}

/** Whether Today should ask "Honnan hallottál rólunk?" (new account, not answered yet). */
export async function heardFromAskAction(): Promise<boolean> {
  const userId = await requireUserId();
  if (!userId) return false;
  return attribution.shouldAskHeardFrom(userId);
}

export async function heardFromAction(answer: Source | "skipped"): Promise<{ ok: boolean }> {
  const userId = await requireUserId();
  if (!userId) return { ok: false };
  return { ok: await attribution.recordHeardFrom(userId, answer) };
}

/* ---------- Day-1 hook: tomorrow's question, teased on Today ---------- */

/** Tomorrow's own daily question (reserved now, so it is the same tomorrow). Only the reference, never answers. */
export async function tomorrowQuestionAction(): Promise<{ ok: true; ref: string } | { ok: false }> {
  const userId = await requireUserId();
  if (!userId) return { ok: false };
  try {
    return { ok: true, ref: await dailyQuestion.tomorrowPersonalDaily(userId, circleToday()) };
  } catch {
    return { ok: false };
  }
}

/* ---------- Love notes (lib/server/notes) ---------- */

const signedOut = { ok: false as const, error: "unauthorized" as const };

export async function gameStateAction(circleId: string, device: { here?: string; left?: string } = {}) {
  const userId = await requireUserId();
  return userId ? gameState(userId, circleId, device) : null;
}

export async function gameNewsAction() {
  const userId = await requireUserId();
  return userId ? gameNews(userId) : [];
}

export async function startGameAction(input: { circleId: string; players: string[]; mode: string; category?: string | null }): Promise<GameReply> {
  const userId = await requireUserId();
  return userId ? startGame(userId, input) : { ok: false, error: "not_member" };
}

export async function castVoteAction(gameId: string, question: number, choice: string): Promise<GameReply> {
  const userId = await requireUserId();
  return userId ? castVote(userId, gameId, question, choice) : { ok: false, error: "not_member" };
}

export async function reactToResultAction(gameId: string, question: number, reaction: string): Promise<GameReply> {
  const userId = await requireUserId();
  return userId ? reactToResult(userId, gameId, question, reaction) : { ok: false, error: "not_member" };
}

export async function hostGameAction(gameId: string, action: { drop?: string; end?: boolean }): Promise<GameReply> {
  const userId = await requireUserId();
  return userId ? hostGame(userId, gameId, action) : { ok: false, error: "not_member" };
}

export async function notesStateAction() {
  const userId = await requireUserId();
  return userId ? notesState(userId) : null;
}

export async function sendNoteAction(input: { circleId: string; toId: string; text: string; color: string; emoji: string; reply?: boolean }) {
  const userId = await requireUserId();
  return userId ? sendNote(userId, input) : signedOut;
}

export async function closeNoteAction(noteId: string) {
  const userId = await requireUserId();
  return userId ? closeNote(userId, noteId) : null;
}

export async function keepNoteAction(noteId: string) {
  const userId = await requireUserId();
  if (!userId) return signedOut;
  const r = await keepNote(userId, noteId);
  if (r.ok) await track(userId, "note_kept");
  return r;
}

export async function noteBoxAction() {
  const userId = await requireUserId();
  return userId ? noteBox(userId) : [];
}

export async function removeKeptNoteAction(noteId: string) {
  const userId = await requireUserId();
  return userId ? removeKeptNote(userId, noteId) : [];
}
