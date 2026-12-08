import { beforeEach, describe, expect, it, vi } from "vitest";
import { berriContext, MAX_CONTEXT_NOTES, type BerriKnowsDTO } from "../lib/berriKnows";
import { growthInsights, journalEntries, journalReflections, pathAssessments, userPrefs } from "../lib/db/schema";
import type { InsightDTO } from "../lib/journal/types";

/*
 * "Amit Berri rólad tud": AI reflections use the member's approved list by
 * default (free for everyone), never when the switch is off, and never other
 * journal entries. In-memory stand-ins; nothing reaches Neon or an AI provider.
 */

const note = (i: number, text = `note ${i}`): InsightDTO => ({ id: `n${i}`, kind: "theme", text, goalId: null, sourceEntryId: null, origin: "user", updatedAt: new Date().toISOString() });
const base: BerriKnowsDTO = { aiUse: true, areas: [], goals: [], love: null, attachment: null, notes: [] };

describe("berriContext", () => {
  it("is empty when switched off, whatever the list holds", () => {
    expect(berriContext({ ...base, aiUse: false, areas: ["stress"], notes: [note(1)] })).toBe("");
  });

  it("is empty when nothing was approved", () => {
    expect(berriContext(base)).toBe("");
  });

  it("names the areas, test results and saved notes", () => {
    const text = berriContext({ ...base, areas: ["stress", "communication"], love: { top: ["time"] }, attachment: { main: "anxious" }, notes: [note(1, "Saying no is allowed")] });
    expect(text).toContain("stress and calm, communication and conflict");
    expect(text).toContain("quality time");
    expect(text).toContain("leans anxious (a leaning, not a label)");
    expect(text).toContain("- (theme) Saying no is allowed");
  });

  it("says so when no attachment pattern stands out", () => {
    expect(berriContext({ ...base, attachment: { main: null } })).toContain("no single pattern stands out");
  });

  it(`sends at most ${MAX_CONTEXT_NOTES} notes`, () => {
    const text = berriContext({ ...base, notes: Array.from({ length: MAX_CONTEXT_NOTES + 5 }, (_, i) => note(i)) });
    expect(text.match(/^- \(theme\)/gm)).toHaveLength(MAX_CONTEXT_NOTES);
  });
});

/* ---------- Reflections ---------- */

const entry = { id: "e1", userId: "u", body: "Today I finally said no to an extra shift.", status: "saved", entryDate: "2026-12-06", createdAt: new Date(), updatedAt: new Date() };
const otherEntry = { ...entry, id: "e0", body: "SECRET OTHER ENTRY", entryDate: "2026-12-05" };
const saved = { id: "n1", userId: "u", kind: "theme", text: "Rest is not laziness", goalId: null, sourceEntryId: null, origin: "user", createdAt: new Date(), updatedAt: new Date() };
let prefs: { on: boolean }[] = [];

function chain(rows: () => unknown[]) {
  const c: Record<string, unknown> = {};
  for (const k of ["where", "orderBy", "limit"]) c[k] = () => c;
  c.then = (res: (v: unknown) => unknown, rej: (e: unknown) => unknown) => Promise.resolve(rows()).then(res, rej);
  return c;
}

vi.mock("server-only", () => ({}));
vi.mock("../lib/db", () => ({
  getDb: () => ({
    select: (cols?: Record<string, unknown>) => ({
      from: (t: unknown) => chain(() => {
        // The single-entry lookup selects whole rows; the weekly one selects { date, body } for the last 7 days.
        if (t === journalEntries) return cols ? [entry, otherEntry].map(e => ({ date: e.entryDate, body: e.body })) : [entry];
        if (t === growthInsights) return [saved];
        if (t === userPrefs) return prefs;
        if (t === pathAssessments) return [{ answers: { areas: ["selfcare"] }, status: "accepted" }];
        return [];
      }),
    }),
    insert: (t: unknown) => ({
      values: () => ({ returning: async () => [{ id: t === journalReflections ? "r1" : "x" }], then: (r: (x: unknown) => unknown) => Promise.resolve().then(r) }),
    }),
  }),
}));
vi.mock("../lib/server/relationship", () => ({ relationshipEnabled: () => false }));
vi.mock("../lib/server/legal", () => ({ aiAllowedFor: async () => true }));
vi.mock("../lib/server/analytics", () => ({ track: vi.fn() }));
vi.mock("../lib/server/progress", () => ({ grantGrowthXp: vi.fn() }));
vi.mock("../lib/server/entitlements", () => ({
  getAiUsage: async () => ({ used: 0, limit: 3, remaining: 3, reached: false, resets: "2026-12-07" }),
  reserveAi: async () => ({ ok: true, reservation: { id: "q1", period: "week:2026-12-01" } }),
  releaseQuota: async () => {},
  settleQuota: async () => {},
  getUserEntitlements: async () => ({ tier: "free", limits: { weeklyJournal: true, aiMonthlyCostCapMicroUsd: 1_000_000 } }),
  canAccessWeeklyJournal: async () => true,
}));

const { reflectOnEntry } = await import("../lib/server/journal");
const { setAiGeneratorForTesting } = await import("../lib/server/ai");

let prompts: string[] = [];
beforeEach(() => {
  prefs = [];
  prompts = [];
  setAiGeneratorForTesting(async req => {
    prompts.push(req.prompt);
    return { text: JSON.stringify({ noticed: "You said no.", strength: null, explore: "How did it feel?", nextStep: null, alternatives: [], suggestion: null }) };
  });
});

describe("journal reflection with the approved list", () => {
  it("uses the list by default, also on the Free plan, with no checkbox", async () => {
    const r = await reflectOnEntry("u", "e1", "hu");
    expect(r.ok).toBe(true);
    expect(prompts[0]).toContain("Rest is not laziness");
    expect(prompts[0]).toContain("self-care and rest");
  });

  it("leaves the list out when the member switched it off", async () => {
    prefs = [{ on: false }];
    await reflectOnEntry("u", "e1", "hu");
    expect(prompts[0]).not.toContain("Rest is not laziness");
    expect(prompts[0]).not.toContain("self-care");
    expect(prompts[0]).toContain(entry.body);
  });

  it("never sends another journal entry", async () => {
    await reflectOnEntry("u", "e1", "hu");
    expect(prompts[0]).not.toContain("SECRET OTHER ENTRY");
  });
});
