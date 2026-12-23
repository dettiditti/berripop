import "server-only";
import { crisisSignal } from "../safety/crisis";
import { and, desc, eq, gte, inArray } from "drizzle-orm";
import { getDb } from "../db";
import { dailyCheckins, growthGoals, growthInsights, journalEntries, journalMoods, journalReflections } from "../db/schema";
import { isMood, type Mood } from "../journal/moods";
import { checkinWeekLine, summarizeCheckins } from "../checkin/checkin";
import { grantGrowthXp } from "./progress";
import { circleToday } from "../domain/rules";
import { isPastDay } from "../circle/details";
import { dictionaries } from "../i18n/dictionaries";
import { isLocale, type Locale } from "../i18n/config";
import { INSIGHT_KINDS, isSupportMode, parseReflection, parseWeekly, type InsightKind, type SupportMode } from "../journal/reflection";
import type { JournalError, JournalReflectionDTO, JournalResult, JournalState, WeeklyJournalDTO } from "../journal/types";
import { track, type FunnelEvent } from "./analytics";
import { aiConfigured, runMeteredAi } from "./ai";
import { berriPromptContext } from "./berriKnows";
import { canAccessWeeklyJournal, getAiUsage, getUserEntitlements } from "./entitlements";

/*
 * Daily journal. Every query filters by the authenticated owner's id, so no
 * other user (including circle members) can read, change or delete an entry.
 * Journal text is never logged or sent to analytics; AI calls log token counts only.
 */

const MAX_BODY = 20000;
const fail = (error: JournalError) => ({ ok: false as const, error });

export { aiConfigured };

/** Postgres "undefined table": the journal_moods migration has not run yet. */
const missingTable = (err: unknown) => {
  const e = err as { code?: unknown; cause?: { code?: unknown } } | null;
  return e?.code === "42P01" || e?.cause?.code === "42P01";
};

/**
 * The owner's feeling stickers, by entry. `enabled` is false until the
 * journal_moods table exists, so the journal works the same before the migration.
 */
async function loadMoods(userId: string): Promise<{ enabled: boolean; moods: Record<string, Mood> }> {
  try {
    const rows = await getDb().select({ entryId: journalMoods.entryId, mood: journalMoods.mood }).from(journalMoods).where(eq(journalMoods.userId, userId));
    const moods: Record<string, Mood> = {};
    for (const r of rows) if (isMood(r.mood)) moods[r.entryId] = r.mood;
    return { enabled: true, moods };
  } catch (err) {
    if (missingTable(err)) return { enabled: false, moods: {} };
    throw err;
  }
}

export async function loadJournal(userId: string): Promise<JournalState> {
  const db = getDb();
  const [entries, reflections, insights, usage, ent, moods] = await Promise.all([
    db.select().from(journalEntries).where(eq(journalEntries.userId, userId)).orderBy(desc(journalEntries.entryDate), desc(journalEntries.createdAt)),
    db.select().from(journalReflections).where(eq(journalReflections.userId, userId)).orderBy(desc(journalReflections.createdAt)),
    db.select().from(growthInsights).where(eq(growthInsights.userId, userId)).orderBy(desc(growthInsights.updatedAt)),
    getAiUsage(userId, new Date(), "journal"),
    getUserEntitlements(userId),
    loadMoods(userId),
  ]);
  return {
    entries: entries.map(e => ({ id: e.id, body: e.body, status: e.status, entryDate: e.entryDate, createdAt: e.createdAt.toISOString(), updatedAt: e.updatedAt.toISOString(), mood: moods.moods[e.id] ?? null })),
    moodsEnabled: moods.enabled,
    reflections: reflections.map(toReflectionDTO),
    insights: insights.map(i => ({ id: i.id, kind: i.kind, text: i.text, goalId: i.goalId, sourceEntryId: i.sourceEntryId, origin: i.origin, updatedAt: i.updatedAt.toISOString() })),
    usage,
    weeklyJournal: ent.limits.weeklyJournal,
    aiConfigured: aiConfigured(),
    thoughtEnabled: process.env.THOUGHT_DISSECTOR_ENABLED === "1",
  };
}

function toReflectionDTO(r: typeof journalReflections.$inferSelect): JournalReflectionDTO {
  const kind = INSIGHT_KINDS.includes(r.suggestionKind as InsightKind) ? (r.suggestionKind as InsightKind) : null;
  return {
    id: r.id,
    entryId: r.entryId,
    noticed: r.noticed,
    strength: r.strength,
    explore: r.explore,
    nextStep: r.nextStep,
    alternatives: Array.isArray(r.alternatives) ? r.alternatives : [],
    mode: isSupportMode(r.mode) ? r.mode : null,
    suggestion: kind && r.suggestionText ? { kind, text: r.suggestionText, goalId: r.suggestionGoalId } : null,
    feedback: r.feedback,
    correction: r.correction,
    createdAt: r.createdAt.toISOString(),
  };
}

async function ownEntry(userId: string, entryId: string) {
  const [e] = await getDb().select().from(journalEntries).where(and(eq(journalEntries.id, entryId), eq(journalEntries.userId, userId))).limit(1);
  return e ?? null;
}

const ok = async <T,>(userId: string, data?: T): Promise<JournalResult<T>> => ({ ok: true, state: await loadJournal(userId), data });

/* ---------- Entries ---------- */

/**
 * Save-flow events for one save: a new draft starts one, and an entry becomes
 * finished once (only when the server stored it as saved). Names only, never text.
 */
export function entrySaveEvents(previous: "draft" | "saved" | null, next: "draft" | "saved"): FunnelEvent[] {
  if (previous === null) return [next === "draft" ? "journal_draft_started" : "journal_final_save_succeeded"];
  return previous !== "saved" && next === "saved" ? ["journal_final_save_succeeded"] : [];
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Creates or updates the owner's entry. Drafts autosave; "saved" marks it
 * complete. `newId`: the id a new entry gets, so the same text sent again
 * (after a lost answer) updates it instead of making a second one.
 */
export async function saveEntry(userId: string, input: { id?: string | null; newId?: string; body: string; status: "draft" | "saved"; entryDate?: string }): Promise<JournalResult<string>> {
  const body = input.body.slice(0, MAX_BODY);
  const status = input.status === "saved" ? "saved" : "draft";
  if (status === "saved" && body.trim().length < 3) return fail("invalid");
  const db = getDb();
  // Funnel: the first completed entry is the first exercise (event name only, never text).
  const firstSaved = status === "saved"
    && (await db.select({ id: journalEntries.id }).from(journalEntries).where(and(eq(journalEntries.userId, userId), eq(journalEntries.status, "saved"))).limit(1)).length === 0;
  const newId = !input.id && typeof input.newId === "string" && UUID.test(input.newId) ? input.newId : null;
  const existing = input.id ? await ownEntry(userId, input.id) : newId ? await ownEntry(userId, newId) : null;
  if (input.id && !existing) return fail("not_found");
  if (existing) {
    const previous = existing.status;
    await db.update(journalEntries).set({ body, status, updatedAt: new Date() }).where(eq(journalEntries.id, existing.id));
    if (firstSaved) await track(userId, "first_entry_saved");
    for (const e of entrySaveEvents(previous, status)) await track(userId, e);
    if (status === "saved") await grantGrowthXp(userId, "journal", existing.id);
    return ok(userId, existing.id);
  }
  const today = circleToday();
  const entryDate = isPastDay(input.entryDate, today) ? input.entryDate : today;
  const values = { userId, body, status, entryDate } as const;
  const [row] = newId
    ? await db.insert(journalEntries).values({ ...values, id: newId }).onConflictDoNothing().returning({ id: journalEntries.id })
    : await db.insert(journalEntries).values(values).returning({ id: journalEntries.id });
  if (!row) return fail("invalid");
  if (firstSaved) await track(userId, "first_entry_saved");
  for (const e of entrySaveEvents(null, status)) await track(userId, e);
  // XP for saving (once per entry, within the daily cap). The text is never read for it.
  if (status === "saved") await grantGrowthXp(userId, "journal", row.id);
  return ok(userId, row.id);
}

/**
 * A text written on the phone without internet. If the entry was changed
 * elsewhere since then, both are kept: the phone's text becomes its own entry.
 */
export async function syncPhoneEntry(userId: string, d: { id: string; text: string; date: string; done: boolean; at: number }): Promise<JournalResult<string>> {
  if (typeof d?.text !== "string" || typeof d.id !== "string" || !UUID.test(d.id)) return fail("invalid");
  const existing = await ownEntry(userId, d.id);
  if (existing?.body === d.text.slice(0, MAX_BODY) && (existing.status === "saved" || !d.done)) return ok(userId, existing.id);
  const newer = !!existing && existing.updatedAt.getTime() > Number(d.at);
  const status = d.done || existing?.status === "saved" ? "saved" : "draft";
  const r = await saveEntry(userId, { newId: newer ? crypto.randomUUID() : d.id, body: d.text, status, entryDate: d.date });
  if (r.ok) await track(userId, "offline_entry_saved");
  return r;
}

/** Pins (or with null removes) a feeling sticker on the owner's entry. Never sent to AI or analytics. */
export async function setEntryMood(userId: string, entryId: string, mood: unknown): Promise<JournalResult> {
  if (mood !== null && !isMood(mood)) return fail("invalid");
  if (!(await ownEntry(userId, entryId))) return fail("not_found");
  const db = getDb();
  try {
    if (mood === null) await db.delete(journalMoods).where(and(eq(journalMoods.entryId, entryId), eq(journalMoods.userId, userId)));
    else await db.insert(journalMoods).values({ entryId, userId, mood }).onConflictDoUpdate({ target: journalMoods.entryId, set: { mood, updatedAt: new Date() } });
  } catch (err) {
    if (missingTable(err)) return fail("invalid");
    throw err;
  }
  return ok(userId);
}

export async function deleteEntry(userId: string, entryId: string): Promise<JournalResult> {
  if (!(await ownEntry(userId, entryId))) return fail("not_found");
  // Reflections cascade; insights keep the text the user approved but lose the link.
  await getDb().delete(journalEntries).where(and(eq(journalEntries.id, entryId), eq(journalEntries.userId, userId)));
  return ok(userId);
}

/* ---------- AI reflection ---------- */

/** One metered AI call on the "journal" allowance; an unparseable response is refunded (see lib/server/ai.ts). */
async function runAi<T>(userId: string, feature: string, instructions: string, prompt: string, maxOutputTokens: number, parse: (text: string) => T | null, idempotencyKey?: string) {
  const out = await runMeteredAi(userId, "journal", { feature, instructions, prompt, maxOutputTokens, parse, idempotencyKey });
  if (!out.ok && out.reason === "limit") await track(userId, "ai_allowance_reached", { context: "journal" });
  return out;
}

/**
 * Reflects on one saved entry, only when the owner asks. Context is minimal:
 * this entry, the owner's active goal titles and their approved "Amit Berri
 * rólad tud" list (unless they switched it off). Other entries are never included. `mode` is the support the owner asked for (default: reflect).
 */
export async function reflectOnEntry(userId: string, entryId: string, localeInput: string, modeInput: unknown = "reflect"): Promise<JournalResult<{ reflectionId: string; safety: boolean }>> {
  const mode: SupportMode = isSupportMode(modeInput) ? modeInput : "reflect";
  const entry = await ownEntry(userId, entryId);
  if (!entry) return fail("not_found");
  if (entry.status !== "saved" || entry.body.trim().length < 3) return fail("invalid");
  const locale: Locale = isLocale(localeInput) ? localeInput : "hu";
  const db = getDb();
  const goals = await db.select({ id: growthGoals.id, title: growthGoals.title }).from(growthGoals).where(and(eq(growthGoals.userId, userId), eq(growthGoals.status, "active")));
  // "Amit Berri rólad tud": the member's approved list, unless they switched it off. Never other entries.
  const known = await berriPromptContext(userId);
  const prompt = [
    goals.length ? `Goals (id: title):\n${goals.map(g => `${g.id}: ${g.title}`).join("\n")}` : "Goals: none",
    known,
    `Journal entry:\n${entry.body}`,
  ].filter(Boolean).join("\n\n");

  const ai = dictionaries[locale].journal.ai;
  const out = await runAi(userId, "journal_reflection", `${ai.reflectInstructions} ${ai.modes[mode]}`, prompt, 1000, text => parseReflection(text, goals.map(g => g.id)), `reflect:${entry.id}:${mode}`);
  if (!out.ok) return fail(out.error);
  const parsed = out.value;
  const firstReflection = (await db.select({ id: journalReflections.id }).from(journalReflections).where(eq(journalReflections.userId, userId)).limit(1)).length === 0;
  const [row] = await db.insert(journalReflections).values({
    entryId: entry.id,
    userId,
    noticed: parsed.noticed,
    strength: parsed.strength,
    explore: parsed.explore,
    nextStep: parsed.nextStep,
    alternatives: parsed.alternatives,
    mode,
    suggestionKind: parsed.suggestion?.kind ?? null,
    suggestionText: parsed.suggestion?.text ?? null,
    suggestionGoalId: parsed.suggestion?.goalId ?? null,
  }).returning({ id: journalReflections.id });
  if (firstReflection) await track(userId, "first_reflection_received");
  // The safety card shows when either the model or the keyword check raises it; neither is stored.
  return ok(userId, { reflectionId: row.id, safety: parsed.safety || crisisSignal(entry.body) });
}

export async function reflectionFeedback(userId: string, reflectionId: string, feedback: "helpful" | "not_helpful", correction?: string): Promise<JournalResult> {
  const db = getDb();
  const [r] = await db.select({ id: journalReflections.id }).from(journalReflections).where(and(eq(journalReflections.id, reflectionId), eq(journalReflections.userId, userId))).limit(1);
  if (!r) return fail("not_found");
  await db.update(journalReflections).set({ feedback, correction: correction?.trim().slice(0, 1000) || null }).where(eq(journalReflections.id, r.id));
  return ok(userId);
}

/* ---------- Insights (only ever saved on explicit confirmation) ---------- */

export async function saveInsight(userId: string, input: { kind: string; text: string; goalId?: string | null; sourceEntryId?: string | null; origin: "user" | "ai_suggested" }): Promise<JournalResult> {
  const text = input.text.trim().slice(0, 300);
  if (!text || !INSIGHT_KINDS.includes(input.kind as InsightKind)) return fail("invalid");
  const db = getDb();
  let goalId: string | null = null;
  if (input.goalId) {
    const [g] = await db.select({ id: growthGoals.id }).from(growthGoals).where(and(eq(growthGoals.id, input.goalId), eq(growthGoals.userId, userId))).limit(1);
    goalId = g?.id ?? null;
  }
  let sourceEntryId: string | null = null;
  if (input.sourceEntryId) sourceEntryId = (await ownEntry(userId, input.sourceEntryId))?.id ?? null;
  await db.insert(growthInsights).values({ userId, kind: input.kind as InsightKind, text, goalId, sourceEntryId, origin: input.origin === "ai_suggested" ? "ai_suggested" : "user" });
  return ok(userId);
}

export async function updateInsight(userId: string, insightId: string, text: string): Promise<JournalResult> {
  const clean = text.trim().slice(0, 300);
  if (!clean) return fail("invalid");
  const db = getDb();
  const res = await db.update(growthInsights).set({ text: clean, updatedAt: new Date() }).where(and(eq(growthInsights.id, insightId), eq(growthInsights.userId, userId))).returning({ id: growthInsights.id });
  if (!res.length) return fail("not_found");
  return ok(userId);
}

export async function deleteInsight(userId: string, insightId: string): Promise<JournalResult> {
  const res = await getDb().delete(growthInsights).where(and(eq(growthInsights.id, insightId), eq(growthInsights.userId, userId))).returning({ id: growthInsights.id });
  if (!res.length) return fail("not_found");
  return ok(userId);
}

/* ---------- Weekly reflection (Premium), export, delete all ---------- */

/**
 * Not stored: generated on request; the owner chooses which proposals to keep.
 * The approved "Amit Berri rólad tud" list is included unless the owner switched it off.
 */
export async function weeklyJournal(userId: string, localeInput: string): Promise<{ ok: true; weekly: WeeklyJournalDTO; state: JournalState } | { ok: false; error: JournalError }> {
  if (!(await canAccessWeeklyJournal(userId))) {
    await track(userId, "premium_feature_requested", { context: "journal" });
    return fail("premium_required");
  }
  const locale: Locale = isLocale(localeInput) ? localeInput : "hu";
  const db = getDb();
  const since = new Date(Date.now() - 7 * 24 * 3600 * 1000);
  const entries = await db
    .select({ date: journalEntries.entryDate, body: journalEntries.body })
    .from(journalEntries)
    .where(and(eq(journalEntries.userId, userId), eq(journalEntries.status, "saved"), gte(journalEntries.createdAt, since)))
    .orderBy(desc(journalEntries.createdAt))
    .limit(14);
  if (!entries.length) return fail("invalid");
  const known = await berriPromptContext(userId);
  // Check-ins reach the weekly journal only as counts of topics and of the help asked for.
  const checkins = await db.select({ topics: dailyCheckins.topics, need: dailyCheckins.need }).from(dailyCheckins)
    .where(and(eq(dailyCheckins.userId, userId), gte(dailyCheckins.date, circleToday(since))));
  const prompt = [
    known,
    checkinWeekLine(summarizeCheckins(checkins)),
    entries.map(e => `[${e.date}]\n${e.body.slice(0, 3000)}`).join("\n\n"),
  ].filter(Boolean).join("\n\n");
  const out = await runAi(userId, "journal_weekly", dictionaries[locale].journal.ai.weeklyInstructions, prompt, 1300, parseWeekly, "weekly");
  if (!out.ok) return fail(out.error);
  return { ok: true, weekly: out.value, state: await loadJournal(userId) };
}

/** Everything the owner has in the journal, for download. */
export async function exportJournal(userId: string) {
  const state = await loadJournal(userId);
  return { exportedAt: new Date().toISOString(), entries: state.entries, reflections: state.reflections, insights: state.insights };
}

export async function deleteAllJournal(userId: string): Promise<JournalResult> {
  const db = getDb();
  const ids = (await db.select({ id: journalEntries.id }).from(journalEntries).where(eq(journalEntries.userId, userId))).map(r => r.id);
  await db.delete(growthInsights).where(eq(growthInsights.userId, userId));
  if (ids.length) await db.delete(journalEntries).where(and(eq(journalEntries.userId, userId), inArray(journalEntries.id, ids)));
  return ok(userId);
}
