/*
 * The rules of the circle games, apart from the database and the screens.
 * Two games, one machinery: "vote" (Titkos szavazás, 3–10 players, everyone
 * names one of them) and "pair" (Egyezünk vagy versenyzünk?, exactly two, a
 * point whenever both choose the same). Question by question: the next one
 * opens only when everyone has voted, and until then nobody's vote is sent out.
 * Played live: it starts by itself once every player is in the waiting room.
 */
import { PAIR_CATEGORIES, PAIR_QUESTIONS, VOTE_CATEGORIES, VOTE_QUESTIONS, pairQuestion, voteQuestion, type GameCategory } from "./bank";

export type GameKind = "vote" | "pair";
export const GAME_MODES = ["quick", "full", "surprise"] as const;
export type GameMode = (typeof GAME_MODES)[number];
export const MODE_LENGTH: Record<GameMode, number> = { quick: 5, full: 10, surprise: 7 };
export const MAX_PLAYERS = 10;
export const GAME_REACTIONS = ["😂", "❤️", "😮"] as const;
export type GameReaction = (typeof GAME_REACTIONS)[number];
/** XP for each question played to its reveal, the same for everyone, and at most this much a day. */
export const GAME_XP = { question: 2, dailyCap: 20 } as const;
/** `current` of a game still in the waiting room. Players' presence is kept under this question number too. */
export const LOBBY = -1;
/** Someone whose device has not asked for the game for this long has left it. */
export const AWAY_MS = 20_000;
/** An open game nobody is in for this long is over: a new one can start. */
export const IDLE_MS = 15 * 60_000;

export const isGameMode = (x: unknown): x is GameMode => GAME_MODES.includes(x as GameMode);
export const isGameReaction = (x: unknown): x is GameReaction => GAME_REACTIONS.includes(x as GameReaction);
export const gameKind = (players: number): GameKind => (players === 2 ? "pair" : "vote");
export const categoriesOf = (kind: GameKind): readonly GameCategory[] => (kind === "pair" ? PAIR_CATEGORIES : VOTE_CATEGORIES);

/** One question's result. `counts`: votes per choice (a player's id, or "a"/"b"). Who voted how is only known for two, where it is the point of the game. */
export type GameResult = { ref: string; counts: Record<string, number>; choices?: Record<string, string>; mine: string | null; reactions: Partial<Record<GameReaction, number>>; myReaction: GameReaction | null };
export type GamePlayer = { id: string; name: string; isMe: boolean; /** Left the circle, or the host went on without them. */ out: boolean };
export type GameDTO = {
  id: string; circleId: string; kind: GameKind; mode: GameMode; category: GameCategory | null; status: "open" | "done" | "closed";
  players: GamePlayer[]; /** May go on without someone, or end the game. */ iHost: boolean; hostName: string;
  /** Still in the waiting room: nobody has seen a question. */ lobby: boolean; /** Who is in the game right now. */ here: string[];
  total: number; /** The open question, if any. The ones after it are never sent. */ question: string | null;
  results: GameResult[]; myVote: string | null; /** Who has not voted on the open question yet. */ waiting: string[];
};
/** `busy`: others in the circle are playing without this member. */
export type GameState = { game: GameDTO | null; busy: boolean };
/** A game for the line on Today. */
export type GameNews = { id: string; circleId: string; circleName: string; kind: "vote" | "pair"; host: string; /** -1: in the waiting room. */ question: number; total: number; done: boolean };

/** The questions of a new game: random, the circle's recent ones only when nothing else is left. */
export function pickQuestions(kind: GameKind, mode: GameMode, category: GameCategory | null, recent: readonly string[], random: () => number = Math.random): string[] {
  const bank: readonly { id: string; category: GameCategory }[] = kind === "pair" ? PAIR_QUESTIONS : VOTE_QUESTIONS;
  const n = MODE_LENGTH[mode];
  const shuffled = bank.filter(q => mode !== "full" || !category || q.category === category)
    .map(q => ({ q, k: random() })).sort((a, b) => a.k - b.k).map(x => x.q)
    .sort((a, b) => recent.lastIndexOf(a.id) - recent.lastIndexOf(b.id));
  if (mode !== "surprise") return shuffled.slice(0, n).map(q => q.id);
  // Berri's mix: the categories take turns, so no two alike follow each other.
  const groups = categoriesOf(kind).map(c => shuffled.filter(q => q.category === c));
  const out: string[] = [];
  for (let i = 0; out.length < n; i++) { const q = groups[i % groups.length][Math.floor(i / groups.length)]; if (q) out.push(q.id); }
  return out;
}

/** Whether this choice can be made for this question: one of the original players, or one of the two things. */
export function validChoice(kind: GameKind, ref: string, choice: unknown, players: readonly string[]): choice is string {
  if (typeof choice !== "string") return false;
  if (kind === "pair" && pairQuestion(ref)?.category === "pick") return choice === "a" || choice === "b";
  return players.includes(choice);
}

/** The choices with the most votes: several when it is a tie. */
export function winners(counts: Record<string, number>): string[] {
  const top = Math.max(0, ...Object.values(counts));
  return top ? Object.keys(counts).filter(k => counts[k] === top) : [];
}
const votes = (r: GameResult) => Object.values(r.counts).reduce((a, b) => a + b, 0);
/** Everyone chose the same. */
export const agreed = (r: GameResult) => votes(r) > 1 && winners(r.counts).length === 1 && r.counts[winners(r.counts)[0]] === votes(r);

export type GameSummary = {
  /** Two players: how often they chose the same. */ matches: number; percent: number;
  /** Most votes in all. */ favourites: { ids: string[]; votes: number } | null;
  /** Fewest votes in all, when that says something (not everyone, not the favourite). */ surprise: { ids: string[]; votes: number } | null;
  /** Got votes on the most questions. */ everywhere: { ids: string[]; questions: number } | null;
  mostAgreed: string | null; mostDivided: string | null;
};
export function summarize(kind: GameKind, results: readonly GameResult[], players: readonly string[]): GameSummary {
  const matches = results.filter(agreed).length;
  const base = { matches, percent: results.length ? Math.round((matches / results.length) * 100) : 0 };
  if (kind === "pair" || !results.length) return { ...base, favourites: null, surprise: null, everywhere: null, mostAgreed: null, mostDivided: null };
  const total = (id: string) => results.reduce((n, r) => n + (r.counts[id] ?? 0), 0);
  const spread = (id: string) => results.filter(r => r.counts[id]).length;
  const best = (f: (id: string) => number, pick: (...n: number[]) => number) => { const n = pick(...players.map(f)); return { n, ids: players.filter(p => f(p) === n) }; };
  const top = best(total, Math.max), low = best(total, Math.min), wide = best(spread, Math.max);
  const share = (r: GameResult) => (votes(r) ? Math.max(0, ...Object.values(r.counts)) / votes(r) : 0);
  const byShare = [...results].sort((a, b) => share(b) - share(a));
  const differ = results.length > 1 && share(byShare[0]) > share(byShare[byShare.length - 1]);
  return {
    ...base,
    favourites: { ids: top.ids, votes: top.n },
    surprise: low.n < top.n && low.ids.length <= 2 ? { ids: low.ids, votes: low.n } : null,
    everywhere: { ids: wide.ids, questions: wide.n },
    mostAgreed: differ ? byShare[0].ref : null,
    mostDivided: differ ? byShare[byShare.length - 1].ref : null,
  };
}

/** What a player sees now. `seen`: how many reveals this device has already shown. */
export type GamePhase = { at: "lobby" } | { at: "pause" } | { at: "reveal"; n: number } | { at: "vote" } | { at: "wait" } | { at: "summary" } | { at: "closed" };
/** Who the others cannot go on without: gone, with no vote on the open question yet. */
export const missingIn = (game: GameDTO) => (game.lobby ? [] : game.players.filter(p => !p.isMe && game.waiting.includes(p.id) && !game.here.includes(p.id)));
export function phaseOf(game: GameDTO, seen: number): GamePhase {
  if (seen < game.results.length) return { at: "reveal", n: seen };
  if (game.status === "closed") return { at: "closed" };
  if (game.status === "done") return { at: "summary" };
  if (game.lobby) return { at: "lobby" };
  if (missingIn(game).length) return { at: "pause" };
  return game.myVote !== null || game.players.find(p => p.isMe)?.out ? { at: "wait" } : { at: "vote" };
}

/** The same small number for the same text: Berri's line stays the same when the result is opened again. */
export const pickLine = (key: string, n: number) => [...key].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7) % n;
export const questionWords = (ref: string, lang: "hu" | "en") => (voteQuestion(ref) ?? pairQuestion(ref))?.text[lang] ?? "";
