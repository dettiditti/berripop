import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PAIR_QUESTIONS, VOTE_CATEGORIES, VOTE_QUESTIONS } from "@/lib/games/bank";
import { GAME_COPY } from "@/lib/games/copy";
import { agreed, gameKind, MODE_LENGTH, phaseOf, pickLine, pickQuestions, pointsOf, summarize, validChoice, winners, type GameDTO, type GameResult } from "@/lib/games/rules";
import { gameInviteAlert } from "@/lib/push/partner";

const res = (ref: string, counts: Record<string, number>): GameResult => ({ ref, counts, voted: [], mine: null, reactions: {}, myReaction: null });

describe("the questions", () => {
  it("has ten in each of the five categories and thirty for two, all different and in both languages", () => {
    for (const c of VOTE_CATEGORIES) expect([c, VOTE_QUESTIONS.filter(q => q.category === c).length]).toEqual([c, 10]);
    expect(PAIR_QUESTIONS).toHaveLength(30);
    const all = [...VOTE_QUESTIONS, ...PAIR_QUESTIONS];
    expect(new Set(all.map(q => q.id)).size).toBe(80);
    expect(new Set(all.map(q => q.text.hu)).size).toBe(80);
    for (const q of all) expect(q.text.hu.endsWith("?") && q.text.en.endsWith("?")).toBe(true);
    for (const q of PAIR_QUESTIONS) expect(!!(q.a && q.b)).toBe(q.category === "pick");
  });
  it("gives each mode its length, one topic in Full, a mix in Surprise", () => {
    for (const kind of ["vote", "pair"] as const) for (const mode of ["quick", "full", "surprise"] as const) {
      const ids = pickQuestions(kind, mode, kind === "vote" ? "funny" : null, []);
      expect(new Set(ids).size).toBe(MODE_LENGTH[mode]);
    }
    expect(pickQuestions("vote", "full", "bold", []).every(id => VOTE_QUESTIONS.find(q => q.id === id)!.category === "bold")).toBe(true);
    expect(new Set(pickQuestions("vote", "surprise", null, []).slice(0, 5).map(id => VOTE_QUESTIONS.find(q => q.id === id)!.category)).size).toBe(5);
  });
  it("leaves out recent ones while there are others, then takes the oldest", () => {
    const first = pickQuestions("vote", "quick", null, []);
    expect(pickQuestions("vote", "quick", null, first).some(id => first.includes(id))).toBe(false);
    const all = VOTE_QUESTIONS.map(q => q.id);
    expect(pickQuestions("vote", "quick", null, all).sort()).toEqual(all.slice(0, 5).sort());
  });
});

describe("the rules", () => {
  it("two play the pair game, more the secret vote", () => {
    expect([2, 3, 10].map(gameKind)).toEqual(["pair", "vote", "vote"]);
  });
  it("accepts a vote for a player, yourself too, or one of the two things", () => {
    expect(validChoice("vote", "v1", "me", ["me", "b", "c"])).toBe(true);
    expect(validChoice("vote", "v1", "stranger", ["me", "b", "c"])).toBe(false);
    expect(validChoice("pair", "p2", "a", ["me", "b2"])).toBe(true);
    expect(validChoice("pair", "p2", "me", ["me", "b2"])).toBe(false);
    expect(validChoice("pair", "p1", "a", ["me", "b2"])).toBe(false);
  });
  it("a tie has joint winners; agreeing needs everyone", () => {
    expect(winners({ a: 2, b: 2, c: 1 })).toEqual(["a", "b"]);
    expect(winners({})).toEqual([]);
    expect([res("p1", { a: 2 }), res("p1", { a: 1, b: 1 }), res("v1", { a: 2, b: 1 })].map(agreed)).toEqual([true, false, false]);
  });
  it("scores a game for two", () => {
    const r = Array.from({ length: 10 }, (_, i) => res(`p${i + 1}`, i < 7 ? { a: 2 } : { a: 1, b: 1 }));
    expect(summarize("pair", r, ["a", "b"])).toMatchObject({ matches: 7, percent: 70, favourites: null });
  });
  it("sums up a vote: favourite, surprise, most and least agreed", () => {
    const s = summarize("vote", [res("v1", { a: 3 }), res("v2", { a: 1, b: 1, d: 1 }), res("v3", { a: 2, b: 1 })], ["a", "b", "c", "d"]);
    expect(s.favourites).toEqual({ ids: ["a"], votes: 6 });
    expect(s.surprise).toEqual({ ids: ["c"], votes: 0 });
    expect(s.everywhere).toEqual({ ids: ["a"], questions: 3 });
    expect([s.mostAgreed, s.mostDivided]).toEqual(["v1", "v2"]);
  });
  it("waits for everyone at the start, then the clock moves it", () => {
    const g = { status: "open", lobby: true, results: [], myVote: null, players: [] } as unknown as GameDTO;
    const on = { ...g, lobby: false, results: [res("v1", { a: 2 })] };
    expect(phaseOf(g, 0, { opens: 0, closes: 0 })).toEqual({ at: "lobby" });
    expect(phaseOf({ ...on, results: [] }, 0, { opens: 3000, closes: 23000 })).toEqual({ at: "ready" });
    expect(phaseOf(on, 0, { opens: 9000, closes: 29000 })).toEqual({ at: "reveal", n: 0 });
    expect(phaseOf(on, 0, { opens: 0, closes: 9000 })).toEqual({ at: "vote" });
    expect(phaseOf({ ...on, myVote: "a" }, 0, { opens: 0, closes: 9000 })).toEqual({ at: "wait" });
    expect(phaseOf(on, 0, { opens: 0, closes: 0 })).toEqual({ at: "late" });
    expect(phaseOf({ ...on, status: "done" }, 0, { opens: 9000, closes: 0 })).toEqual({ at: "reveal", n: 0 });
    expect(phaseOf({ ...on, status: "done" }, 1, { opens: 9000, closes: 0 })).toEqual({ at: "summary" });
    expect(phaseOf({ ...on, status: "closed" }, 0, { opens: 0, closes: 0 })).toEqual({ at: "closed" });
  });
  it("gives a point for a vote in time, and for two only when they match", () => {
    const r = [{ ...res("v1", { a: 2 }), voted: ["a", "b"] }, { ...res("v2", { a: 1 }), voted: ["a"] }];
    expect(["a", "b"].map(id => pointsOf("vote", r, id))).toEqual([2, 1]);
    expect(["a", "b"].map(id => pointsOf("pair", r, id))).toEqual([1, 1]);
  });
  it("Berri's line stays the same for the same result, and every score has one", () => {
    expect(pickLine("g:1", 4)).toBe(pickLine("g:1", 4));
    for (const c of Object.values(GAME_COPY)) for (const p of [0, 29, 30, 70, 100]) expect(c.lines.score.find(([from]) => p >= from)).toBeTruthy();
  });
  it("notifications name the host only", () => {
    expect(gameInviteAlert("hu", "Bence").title).toBe("Bence játszani hív 🎲");
  });
  it("is switched off quietly until its tables exist, and deletion clears the games", () => {
    expect(readFileSync("lib/server/games.ts", "utf8")).toContain("42P01");
    expect(readFileSync("lib/server/account.ts", "utf8")).toContain("await forgetGames(userId)");
  });
});
