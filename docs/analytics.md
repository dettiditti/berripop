# Analytics and retention

All product analytics live in one table, `funnel_events` (`lib/server/analytics.ts`).
A row holds only an **allowlisted event name**, an optional `plan`, `interval` and
`context` (also allowlisted), the member id and a timestamp. Answers, journal
entries, reflections, goals and AI text are never stored there. Deleting an account
sets `user_id` to null, so counts stay but the person is gone.

## Events

| Event | When | Context |
| --- | --- | --- |
| `app_opened` | App shell loads, **at most once per member per day** (Europe/Budapest) | – |
| `path_chosen` | First run: member starts on their own | `personal` |
| `partner_invite_shown` / `_sent` / `_dismissed` | The invite sheet: seen, the link sent, put off | `prompt`, `home`; sent: `shared`, `copied` |
| `premium_shared` | A paying member gave Premium to someone in their circle | |
| `couple_gift_given` | The 3-day couple gift was given on joining | `inviter`, `invited` |
| `circle_created` / `circle_joined` | A circle is created / a new member joins | `circle` |
| `assessment_started` / `assessment_plan_ready` / `path_accepted` / `assessment_skipped` | Assessment funnel | – / `assessment` |
| `goal_journey_built` / `goal_journey_rebuilt` | Goal journey generated | – |
| `daily_answered` | First answer to today's daily question (once per day) | `personal` or `circle` |
| `journey_day_completed` | A journey stop is completed for the first time | `journey` (built-in) or `goal` |
| `journey_finished` | A chapter is finished: day 21, 42 or 63 of the built-in journey, or day 21 of a goal journey | `journey` or `goal` |
| `today_step_started` | Member starts the step Today recommends | `daily`, `assessment`, `goal`, `journey`, `rest` |
| `weekly_recap_viewed` | Weekly recap opened | – |
| `first_entry_saved` / `first_reflection_received` | Journal activation | – |
| `journal_draft_started` | Server: a new journal draft was stored (once per entry) | – |
| `journal_draft_autosaved` | Editor: a draft autosaved (once per editor session) | – |
| `journal_final_save_clicked` / `journal_final_save_failed` | Editor: "save entry" pressed / the save failed (each once per editor session) | – |
| `journal_final_save_succeeded` | Server: an entry became saved (once per entry, only after the database stored it) | – |
| `journal_editor_closed_with_draft` | Editor closed with the text kept as an unfinished draft | – |
| `journal_ai_reflection_requested` | The member asked for an AI reflection on an entry | – |
| `journal_question_selected` | Berripop's AI follow-up question was chosen in the answer flow (once per question; choosing never asks the AI again) | `daily`, `journey` or `goal` |
| `thought_dissector_opened` | The Gondolatboncoló screen was opened | `thought` |
| `thought_dissector_started` | A session started: Berri's first reply arrived and one monthly session was used | `thought` |
| `thought_dissector_viewpoint_completed` | One viewpoint was finished (answered or skipped) | `thought` |
| `thought_dissector_message_sent` | The member sent an answer (never its text) | `thought` |
| `thought_dissector_completed` | The summary and thought map were made | `thought` |
| `thought_dissector_abandoned` | The member paused a session before the summary (it stays resumable) | `thought` |
| `thought_dissector_saved_to_journal` | The member saved the result into the journal | `thought` |
| `thought_dissector_quota_exhausted` | A start was refused because the monthly sessions were used up | `thought` |
| `thought_dissector_premium_clicked` | The Premium button in the Gondolatboncoló was pressed | `thought` |
| `signup_page_viewed` / `signup_form_started` / `signup_submitted` / `signup_verify_viewed` / `signup_error_shown` | Sign-up page, **before an account exists, so without a member id**; each once per browser tab (`components/auth/SignUpTracker.tsx`) | `app` in the iPhone app; `tiktok`, `instagram` or `facebook` in that app's built-in browser (`lib/inAppBrowser.ts`); else – |
| `app_store_clicked` | A tap on an App Store link on the landing page, **without a member id or cookie**; once per link per browser tab (`components/landing/AppDownload.tsx`) | `landing_strip` (the strip under the hero buttons) or `landing_phone` (the tag on the phone picture) |
| `reminder_prompt_checked` | iPhone app, right after the path is accepted: whether the "Shall I remind you tomorrow?" sheet could show (`components/ReminderPrompt.tsx`) | `prompt` (shown), `granted` / `denied` (iOS already answered, not shown), `unavailable` (no push plugin), `asked_before` (this phone was asked already) |
| `reminder_prompt_answered` | The member's answer on that sheet (a tap outside counts as no) | `yes` or `no` |
| `push_permission_result` | After a yes on the sheet, or switching reminders on in Settings: what iOS and saving the token did | `saved`, `denied` (iOS refused), `no_token` (iOS gave no token), `save_failed`, `error`; `settings_` prefix from Settings |
| `push_state` | Once a day per member, in the iPhone app: this phone's notification permission | `granted`, `denied`, `prompt` (never asked), `unavailable` |
| `app_lock` | iPhone app 1.2+, once a day per member (and with the first change that day): what this phone locks | `off`, `journal`, `app` |
| `shortcut_opened` | iPhone app 1.2+: a shortcut on the app icon or the note widget was tapped | `journal`, `note`, `calm`, `circle` |
| `app_icon_chosen` | iPhone app 1.2+: an app icon was picked in Profile | |
| `circle_kind_set` | A member said what their circle is | `partner`, `parent`, `siblings`, `friends`, `family`, `other` (never what they wrote) |
| `circle_kind_kept` | On Today's "Kik vagytok egymásnak?" card a member chose to leave it as it is | none |
| `partner_answer_opened` | On Today's "… is válaszolt" card a member opened the other's shared answer | none |
| `counter_added` | A counter was added (never its name or day) | `circle` (shared) or `own` |
| `counter_widget_set` | iPhone app 1.2+: the counter widget's counter or colour was changed | |
| `review_native_asked` | iPhone app 1.2+: Apple's own rating window was asked for (iOS decides whether it shows) | |
| `offline_entry_saved` | iPhone app 1.2+: a journal entry written without internet arrived | |
| `theme_chosen` | A theme picked in Settings, with the toggle on Today, or on the dark-theme tip | `light`, `dark` or `system` |
| `theme_in_use` | Once a day per member: the theme the app is drawn in | `light` / `dark` (chosen), `system_light` / `system_dark` (following the device) |
| `signup_error_field` | Sign-up page, with each error shown: which part of the form it belongs to, from Clerk's class names only (never the message or what was typed); once per field per browser tab | `password`, `email`, `code` (email code), `form` (an alert above the form), `other`; with an `app_` prefix in the iPhone app |
| `signup_social_clicked` | A Google or Apple button was tapped on the sign-up page (anonymous, once per tab) | `google`, `apple` or `social` |
| `pricing_viewed`, `upgrade_prompt_*`, `checkout_*`, `subscription_canceled`, `plan_changed`, `ai_allowance_reached`, `premium_feature_requested` | Subscription funnel | where it came from |
| `trial_started` | Server: the member started the one-time 4-day trial (once per account) | where from: `love_detail` / `attachment_detail` (the one-tap card on a test result), otherwise empty |
| `trial_offer_seen` | App: the one-tap trial card on a love-language or attachment result was shown (once per feature and visit) | `love_detail` / `attachment_detail` |
| `calm_opened`, `calm_breath_completed`, `calm_sound_started` | "Nyugodj meg Berrivel" (`components/calm`, `lib/calm.ts`): the sheet opened, a breathing session finished, a sound started | `home` / `checkin` (where opened); the pattern (`calm`, `box`, `sleep`, `quick`); the sound (`rain`, `sea`, `fire`, `night`) |
| `habits_set`, `habit_checked`, `habits_all_done`, `habits_popup_seen`, `habits_popup_later` | Daily habits (`lib/habits.ts`, `components/habits`): the picked set saved, one ticked, all of the day's done, the first-visit popup shown or put off | `habits_set` / `habits_all_done`: how many (`0`–`8`); `habit_checked`: `popup` or `card` |
| `whats_new_seen`, `whats_new_action` | The one-time "what's new" popup for members active before that day (`lib/whatsNew.ts`): shown, and the choice | `whats_new_action`: `habits`, `calm` or `later`; `calm_opened` from it has `whats_new` |
| `trial_completed` | Daily job: a trial ended (once per account); plan is the plan at that moment | `converted` or `not_converted` |
| `feature_paywall_viewed` | An upgrade prompt was shown at a limit or a locked feature (once per kind and visit) | the feature (`journal`, `ai`, `goals`, …) |
| `plan_selected` | A plan was picked (pricing page or App Store list), before any payment; with plan and interval | `pricing` or `app` |
| `apple_purchase_started` | iPhone app: a Buy button in the App Store list was tapped, before Apple's sheet | `app` |
| `apple_purchase_result` | iPhone app: how that purchase ended (`components/billing/AppStorePaywall.tsx`, `lib/billing/purchaseOutcome.ts`) | `stored` (bought and saved), `test_only`, `wrong_account`, `not_recorded` (Apple sold it but the server did not take it), `cancelled` (Apple's sheet closed), `pending` (Ask to Buy, bank check), `unknown`, `error` |
| `apple_purchase_recorded` | Server: a verified App Store subscription was saved; with plan | `production` or `sandbox` |
| `apple_purchase_failed` | Server: a transaction reported by the app (purchase or restore) was refused | `invalid`, `unknown_product`, `wrong_account` |
| `apple_store_unavailable` | iPhone app: the App Store plan list could not be shown | `no_bridge`, `signed_out`, `load_failed`, `no_products` (Apple returned none of our plans) |
| `free_quota_exhausted` | Server: a Free member's AI request was refused because the allowance was used up | `ai`, `journal`, `assessment` |
| `ai_cost_cap_reached` | Server: the monthly AI cost safety net stopped a request (should not happen in normal use) | – |

Server-side events are written only after the underlying record was newly
created (the same idempotent insert that grants XP), so retries never double count.

## Sign-up page

The `signup_*` steps above (all but `signup_completed`) are sent by the sign-up page
before anyone is signed in, so they carry no member id and never anything typed.
They show where visitors stop: viewed → started typing (or tapped Google/Apple) →
submitted → email-code step → `signup_completed`. `npm run funnel` prints them for the
last 30 days (or the given number of days). They are counted per browser tab, not per
person, and the reports that count members leave them out because they have no member.

## Quick report

`npm run funnel` (or `npm run funnel -- 14` for members who joined in the last 14 days)
prints the funnel, a line per member and D1/D7/D30 retention. It counts real members
only: rows without a member (left by the deleted `verify:*` test users) and `test_` ids
are left out. It runs in a read-only transaction and prints no ids, names or content.

## Pricing report

`npm run pricing-report` (or `npm run pricing-report -- 90`) prints, for real members:
who is on which plan now (Free, trial, Premium and Plus by interval), Free → Premium and
Premium → Plus conversion, trial → paid conversion, churn (cancellations against paying
members), the share of annual plans, ARPPU and MRR at list price, the pricing and paywall
events, and the estimated AI cost per member from `ai_calls`. Set `EXCLUDE_USERS` to a
comma-separated list of ids (e.g. the owner's own accounts) to leave them out. Read-only,
no ids, names or content. It needs the `entitlement_grants` table (migration 0014).

## Retention method

A member's **cohort day** is the date of their first `app_opened`. They are
**retained on day N** if they have an `app_opened` on cohort day + N.
Report D1, D7 and D30, and only for cohorts at least N days old.

```sql
with opens as (
  select user_id, (created_at at time zone 'Europe/Budapest')::date as d
  from funnel_events where event = 'app_opened' and user_id is not null
), cohort as (
  select user_id, min(d) as d0 from opens group by user_id
)
select c.d0 as cohort, count(*) as members,
  round(100.0 * count(*) filter (where exists (select 1 from opens o where o.user_id = c.user_id and o.d = c.d0 + 1)) / count(*), 1) as d1,
  round(100.0 * count(*) filter (where exists (select 1 from opens o where o.user_id = c.user_id and o.d = c.d0 + 7)) / count(*), 1) as d7,
  round(100.0 * count(*) filter (where exists (select 1 from opens o where o.user_id = c.user_id and o.d = c.d0 + 30)) / count(*), 1) as d30
from cohort c group by c.d0 order by c.d0;
```

**Activation** (the leading signal): share of new members with a `daily_answered`
or `journey_day_completed` on their cohort day.

```sql
select count(distinct c.user_id) filter (where exists (
         select 1 from funnel_events e where e.user_id = c.user_id
           and e.event in ('daily_answered', 'journey_day_completed')
           and (e.created_at at time zone 'Europe/Budapest')::date = c.d0)) * 100.0 / nullif(count(distinct c.user_id), 0) as activated_pct
from (select user_id, min((created_at at time zone 'Europe/Budapest')::date) d0
      from funnel_events where event = 'app_opened' and user_id is not null group by user_id) c;
```

Notes:
- Counting starts with this release; earlier members have no `app_opened` rows,
  so their cohort day is their first open after it.
- Test users from `verify:*` scripts and their events are deleted at the end of
  each run. Events with a null `user_id` from earlier runs drop out of the queries above.
