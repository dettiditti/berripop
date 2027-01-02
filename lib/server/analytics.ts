import "server-only";
import { sql } from "drizzle-orm";
import { getDb } from "../db";
import { funnelEvents } from "../db/schema";
import { CIRCLE_TIME_ZONE } from "../domain/rules";
import { APPLE_OUTCOMES, STORE_UNAVAILABLE } from "../billing/purchaseOutcome";

/**
 * Privacy-safe product and subscription funnel tracking. Only an allowlisted
 * event name and plan facts are stored: never answers, reflections, goals or
 * AI text. See docs/analytics.md for what each event means and how retention
 * is read from them.
 */
export const FUNNEL_EVENTS = [
  "signup_completed",
  // Sign-up page, before an account exists: anonymous, no user id (components/auth/SignUpTracker.tsx).
  "signup_page_viewed",
  "signup_form_started",
  "signup_submitted",
  "signup_social_clicked",
  "signup_verify_viewed",
  "signup_error_shown",
  // Which part of the form the error belongs to (context: field name only, never the message or what was typed).
  "signup_error_field",
  // Landing page: a tap on an App Store link, anonymous like the sign-up steps (context: which link).
  "app_store_clicked",
  // Website mini test (/teszt), before an account exists: anonymous (context: the link tag, e.g. tiktok).
  "mini_test_started",
  "mini_test_completed",
  "mini_test_signup_clicked",
  // Where a new member came from: the link tag kept until sign-up (signup_ref), and their own
  // answer to "Honnan hallottál rólunk?" (heard_from, or "skipped"). Context: a source name only (lib/attribution.ts).
  "signup_ref",
  "heard_from",
  // Advent calendar: a window opened (no day, no content).
  "advent_window_opened",
  // Berri growing up (lib/berriGrowth): the one-time choice of an earlier member (context: keep or restart),
  // and a new stage seen (context: the stage).
  "berri_growth_chosen",
  "berri_grew",
  // Berri's treasure chest: opened (context: from where), a thing picked (context: its catalogue id,
  // ":first" for the member's first), the starter-gift card seen, and the daily surprise opened (context: star or shower).
  "chest_opened",
  "berri_item_picked",
  "starter_gift_shown",
  "surprise_opened",
  // iPhone app reminders: the "Shall I remind you?" sheet after the path is ready (context: this phone's
  // permission when it was due, which decides whether it shows), the answer, and what iOS and saving the
  // token did (also from the Settings switch, "settings_" prefix). Once a day: this phone's permission.
  "reminder_prompt_checked",
  "reminder_prompt_answered",
  "push_permission_result",
  "push_state",
  // Light or dark: a choice made (context: the choice), and once a day the theme in use on this device.
  "theme_chosen",
  "theme_in_use",
  // iPhone app 1.2+: the lock in use (once a day), a shortcut or the note widget tapped, an app icon picked.
  "app_lock",
  "shortcut_opened",
  "app_icon_chosen",
  // The circle: which kind it is (context), a counter added (never its name or day; context: the circle's or their own); the counter widget set up; Apple's rating window asked for;
  // journal entries written without internet that arrived later.
  "circle_kind_set",
  "circle_kind_kept",
  "partner_answer_opened",
  "counter_added",
  "counter_widget_set",
  "review_native_asked",
  "offline_entry_saved",
  "first_goal_created",
  "first_entry_saved",
  "first_reflection_received",
  "assessment_started",
  "assessment_plan_ready",
  "path_accepted",
  "note_sent",
  "note_replied",
  "note_kept",
  // The circle games: started and played to the end (context: vote or pair; never a question or a vote).
  "game_started",
  "game_finished",
  // Inviting a partner: the sheet seen (context: prompt or home), the link sent (shared or copied), put off;
  // and the 3-day gift when they join (context: inviter or invited).
  "partner_invite_shown",
  "partner_invite_sent",
  "partner_invite_dismissed",
  "couple_gift_given",
  // One subscription for two: a paying member gave Premium to someone in their circle (no names).
  "premium_shared",
  "goal_journey_built",
  "goal_journey_rebuilt",
  "pricing_viewed",
  "upgrade_prompt_shown",
  "upgrade_prompt_dismissed",
  "checkout_started",
  "checkout_completed",
  "checkout_canceled",
  "subscription_canceled",
  "plan_changed",
  "ai_allowance_reached",
  "premium_feature_requested",
  // Product events (activation and retention).
  "app_opened",
  "path_chosen",
  "circle_created",
  "circle_joined",
  "assessment_skipped",
  "daily_answered",
  "journey_day_completed",
  "journey_finished",
  "today_step_started",
  "weekly_recap_viewed",
  // Journal save flow (event names only, never text).
  "journal_draft_started",
  "journal_draft_autosaved",
  "journal_final_save_clicked",
  "journal_final_save_succeeded",
  "journal_final_save_failed",
  "journal_editor_closed_with_draft",
  "journal_ai_reflection_requested",
  // Berripop's AI follow-up question chosen in the answer flow (context: where).
  "journal_question_selected",
  // Gondolatboncoló (event names only, never text).
  "thought_dissector_opened",
  "thought_dissector_started",
  "thought_dissector_viewpoint_completed",
  "thought_dissector_message_sent",
  "thought_dissector_completed",
  "thought_dissector_abandoned",
  "thought_dissector_saved_to_journal",
  "thought_dissector_quota_exhausted",
  "thought_dissector_premium_clicked",
  // App Store purchases (plan and environment only).
  "apple_purchase_started",
  "apple_purchase_recorded",
  "apple_purchase_failed",
  // How a purchase in the iPhone app ended, and why the plan list could not be shown (lib/billing/purchaseOutcome.ts).
  "apple_purchase_result",
  "apple_store_unavailable",
  // Pricing and allowances (plan, interval and a context only; never content).
  "trial_started",
  "trial_completed",
  "feature_paywall_viewed",
  "plan_selected",
  "free_quota_exhausted",
  "ai_cost_cap_reached",
  // Kapcsolati világ (event names and a feature context only; never answers or results).
  "relationship_module_opened",
  "love_language_test_started",
  "love_language_test_completed",
  "attachment_test_started",
  "attachment_test_completed",
  "snapshot_test_started",
  "snapshot_test_completed",
  "premium_feature_previewed",
  "trial_offer_seen",
  "premium_paywall_viewed",
  "premium_checkout_started",
  "premium_subscription_completed",
  // "Nyugodj meg Berrivel" (lib/calm): opened (context: home or checkin), a breathing session finished (context: pattern), a sound started (context: sound).
  "calm_opened",
  "calm_breath_completed",
  "calm_sound_started",
  // Daily habits (lib/habits): the picked set saved (context: how many), one ticked (context: popup or card),
  // all of the day's done (context: how many), and the first-visit-of-the-day popup seen or put off.
  "habits_set",
  "habit_checked",
  "habits_all_done",
  "habits_popup_seen",
  "habits_popup_later",
  // The one-time "what's new" popup for existing members (lib/whatsNew): shown, and what was picked (habits, calm or later).
  // The App Store review card on Today (lib/reviewAsk): shown, the link tapped, put off.
  "review_ask_shown",
  "review_ask_clicked",
  "review_ask_dismissed",
  "whats_new_seen",
  "whats_new_action",
  // A new member's first-day list on Today (lib/domain/dayOne): a step tapped (context: journey, journal
  // or reminder), and all of it done.
  "day_one_step",
  "day_one_completed",
] as const;
export type FunnelEvent = (typeof FUNNEL_EVENTS)[number];

const CONTEXTS = new Set([
  "goals", "ai", "summary", "circles", "pricing", "profile", "journal", "start", "path",
  "shared", "copied", "inviter", "invited",
  "personal", "circle", "daily", "journey", "goal", "assessment", "building", "rest", "thought",
  "sandbox", "production", "app", "settings", "converted", "not_converted",
  "google", "apple", "social",
  // Which App Store link on the landing page (app_store_clicked).
  "landing_strip", "landing_phone", "mini_test",
  // Sign-up form error fields (signup_error_field); "app_" prefix in the iPhone app.
  "password", "email", "code", "form", "other", "app_password", "app_email", "app_code", "app_form", "app_other",
  // Kapcsolati világ features (PREMIUM_FEATURES in lib/relationship/types.ts).
  // The trial's last-day offer on Today (upgrade_prompt_shown / _dismissed).
  "trial_ending",
  // The same last-day offer for a member with a saved love-language or attachment result.
  "trial_keep",
  // "Nyugodj meg Berrivel": where it was opened, the breathing patterns and sounds (lib/calm), and its Premium offer ("calm").
  "home", "checkin", "calm", "box", "sleep", "quick", "rain", "sea", "fire", "night",
  // Daily habits: where one was ticked, and how many habits (habits_set, habits_all_done).
  "popup", "card", "habits", "whats_new", "later", "0", "1", "2", "3", "4", "5", "6", "7", "8",
  "relationship", "love_detail", "attachment_detail", "reflection", "trigger", "translator", "growth",
  // Push permission and reminder answers (reminder_prompt_*, push_permission_result, push_state).
  "reminder",
  "prompt", "granted", "denied", "unavailable", "asked_before", "yes", "no", "saved", "no_token", "save_failed", "error",
  "settings_saved", "settings_denied", "settings_no_token", "settings_save_failed", "settings_error",
  // Sources (signup_ref, heard_from, mini_test_*): lib/attribution.ts. "other" is listed above.
  "tiktok", "instagram", "facebook", "friend", "appstore", "google", "skipped", "direct",
  // What a circle is (circle_kind_set; "partner" also serves other events, "other" is listed above).
  "partner", "parent", "siblings", "friends", "family",
  // The circle games (game_started, game_finished).
  "vote", "pair",
  // App lock (app_lock) and shortcuts (shortcut_opened, calm_opened).
  "own", "off", "app", "note", "calm", "shortcut", "circle",
  // Theme (theme_chosen, theme_in_use).
  "light", "dark", "system", "system_light", "system_dark",
  // App Store purchase outcomes and server rejections (apple_purchase_result, apple_store_unavailable, apple_purchase_failed).
  ...APPLE_OUTCOMES, ...STORE_UNAVAILABLE, "invalid", "unknown_product",
]);
export const isTrackContext = (c: string | undefined) => !!c && CONTEXTS.has(c);

export async function track(userId: string | null, event: FunnelEvent, props: { plan?: string; interval?: string; context?: string } = {}) {
  try {
    await getDb().insert(funnelEvents).values({
      userId,
      event,
      plan: props.plan ?? null,
      interval: props.interval === "month" || props.interval === "year" ? props.interval : null,
      context: props.context && CONTEXTS.has(props.context) ? props.context : null,
    });
  } catch {
    // Analytics must never break the product.
  }
}

/**
 * Called when a member's subscription starts: if they started a checkout from
 * a Kapcsolati világ paywall in the last 7 days, the subscription is credited
 * to that feature (premium_subscription_completed, with the feature as context).
 */
export async function trackRelationshipConversion(userId: string, props: { plan?: string; interval?: string } = {}) {
  try {
    const res = await getDb().execute(sql`
      select context from funnel_events
      where user_id = ${userId} and event = 'premium_checkout_started' and created_at > now() - interval '7 days'
      order by created_at desc limit 1`);
    const context = (res.rows[0] as { context?: unknown } | undefined)?.context;
    if (typeof context === "string") await track(userId, "premium_subscription_completed", { ...props, context });
  } catch {
    // Analytics must never break the product.
  }
}

/** Records the event at most once per member per local day (e.g. app_opened, for retention). */
export async function trackDaily(userId: string, event: FunnelEvent, props: { context?: string } = {}) {
  const context = props.context && CONTEXTS.has(props.context) ? props.context : null;
  try {
    await getDb().execute(sql`
      insert into funnel_events (user_id, event, context)
      select ${userId}, ${event}, ${context}
      where not exists (
        select 1 from funnel_events
        where user_id = ${userId} and event = ${event}
          and (created_at at time zone ${CIRCLE_TIME_ZONE})::date = (now() at time zone ${CIRCLE_TIME_ZONE})::date)`);
  } catch {
    // Analytics must never break the product.
  }
}
