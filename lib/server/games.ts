import "server-only";
import { and, count, desc, eq, gt, inArray, sql } from "drizzle-orm";
import { getDb } from "../db";
import { circleGames, circleMembers, circles, gameVotes, users } from "../db/schema";
import { circleToday } from "../domain/rules";
import type { GameCategory } from "../games/bank";
import { ANSWER_MS, AWAY_MS, categoriesOf, GAME_XP, gameKind, IDLE_MS, isGameMode, isGameReaction, LATE_MS, LOBBY, MAX_PLAYERS, pickQuestions, READY_MS, REVEAL_MS, validChoice, type GameDTO, type GameNews, type GameReaction, type GameResult, type GameState } from "../games/rules";
import { track } from "./analytics";
import { getUserEntitlements } from "./entitlements";
import { roleIn } from "./membership";
import { pushGameInvite } from "./push";

/*
 * The circle games. Votes stay here until a question's reveal: what is sent
 * out says only who has voted, never how. Starting one is Premium; anyone
 * invited from the circle plays for free. It is played live: a device in the
 * game keeps a row under the question number LOBBY with when it was last seen,
 * and the first question opens once every player is there. After that the clock
 * moves it, worked out from movedAt whenever a device asks: no timer runs here.
 */

type Game = typeof circleGames.$inferSelect;
type Vote = typeof gameVotes.$inferSelect;
export type GameError = "invalid" | "not_member" | "premium" | "busy" | "too_many";
export type GameReply = { ok: true; state: GameState } | { ok: false; error: GameError };

/** Games a circle can start in a day. */
const DAILY_CAP = 20;
/** A finished game stays on the card this long. */
const KEEP_MS = 48 * 3600_000;

const missingTable = (err: unknown) => {
  const e = err as { code?: unknown; cause?: { code?: unknown } } | null;
  return e?.code === "42P01" || e?.cause?.code === "42P01";
};

const membersOf = (circleId: string) =>
  getDb().select({ id: users.id, name: users.displayName }).from(circleMembers).innerJoin(users, eq(users.id, circleMembers.userId)).where(eq(circleMembers.circleId, circleId)).orderBy(circleMembers.joinedAt);

/** Who still plays: still in the circle. */
const activeIn = (g: Game, members: readonly { id: string }[]) => g.players.filter(p => members.some(m => m.id === p));
/** Who has the game open right now. */
const hereIn = (votes: readonly Vote[], active: readonly string[]) => active.filter(p => votes.some(v => v.question === LOBBY && v.userId === p && Date.now() - v.createdAt.getTime() < AWAY_MS));
/** The one who started it, or, while they are gone, the first player who is there. */
const hostOf = (g: Game, active: readonly string[], here: readonly string[]) => (active.includes(g.hostId) && (here.includes(g.hostId) || !here.length) ? g.hostId : here[0] ?? active[0]);

/** When the open question can be answered from, and until when. */
const opensAt = (g: Game) => g.movedAt.getTime() + (g.current > 0 ? REVEAL_MS : READY_MS);
const closesAt = (g: Game) => opensAt(g) + ANSWER_MS;

async function touch(g: Game, userId: string) {
  if (g.status !== "open") return;
  const now = new Date();
  await getDb().insert(gameVotes).values({ gameId: g.id, question: LOBBY, userId, choice: "here", createdAt: now })
    .onConflictDoUpdate({ target: [gameVotes.gameId, gameVotes.question, gameVotes.userId], set: { createdAt: now } });
}

/** Of these open games, the ones somebody has been in lately. */
async function alive(games: readonly Game[]): Promise<Game[]> {
  if (!games.length) return [];
  const seen = await getDb().select({ gameId: gameVotes.gameId, at: gameVotes.createdAt }).from(gameVotes).where(and(eq(gameVotes.question, LOBBY), inArray(gameVotes.gameId, games.map(g => g.id))));
  return games.filter(g => Date.now() - Math.max(g.movedAt.getTime(), ...seen.filter(x => x.gameId === g.id).map(x => x.at.getTime())) < IDLE_MS);
}

function toDTO(g: Game, votes: readonly Vote[], members: readonly { id: string; name: string | null }[], me: string): GameDTO {
  const active = activeIn(g, members);
  const name = (id: string) => members.find(m => m.id === id)?.name ?? "";
  const lobby = g.current === LOBBY;
  const cast = lobby ? [] : votes.filter(v => v.question === g.current);
  const here = hereIn(votes, active);
  const results = g.questions.slice(0, Math.max(0, g.current)).map((ref, q): GameResult => {
    const cast = votes.filter(v => v.question === q);
    const counts: Record<string, number> = {};
    const reactions: Partial<Record<GameReaction, number>> = {};
    for (const v of cast) {
      // A single vote would give away who cast it.
      if (g.kind === "pair" || cast.length > 1) counts[v.choice] = (counts[v.choice] ?? 0) + 1;
      if (isGameReaction(v.reaction)) reactions[v.reaction] = (reactions[v.reaction] ?? 0) + 1;
    }
    const mine = cast.find(v => v.userId === me);
    return {
      ref, counts, reactions, voted: cast.map(v => v.userId), mine: mine?.choice ?? null, myReaction: isGameReaction(mine?.reaction) ? mine.reaction : null,
      ...(g.kind === "pair" ? { choices: Object.fromEntries(cast.map(v => [v.userId, v.choice])) } : {}),
    };
  });
  const open = g.status === "open";
  const host = hostOf(g, active, here);
  return {
    id: g.id, circleId: g.circleId, kind: g.kind, mode: g.mode, category: g.category as GameCategory | null, status: g.status,
    players: g.players.map(id => ({ id, name: name(id), isMe: id === me, out: !active.includes(id) })),
    iHost: host === me, hostName: name(host ?? g.hostId), lobby: open && lobby, here, total: g.questions.length,
    question: open ? g.questions[g.current] ?? null : null, results,
    myVote: open ? cast.find(v => v.userId === me)?.choice ?? null : null,
    waiting: open ? active.filter(p => !cast.some(v => v.userId === p)) : [],
    opensIn: lobby ? 0 : Math.max(0, opensAt(g) - Date.now()), closesIn: lobby || !open ? 0 : Math.max(0, closesAt(g) - Date.now()),
  };
}

/**
 * Leaves the waiting room once every player is in it; nobody can start it sooner.
 * Opens the result once everyone has voted or the time is up, and with it the
 * next question. Only one request can move a question on, so XP is given once.
 */
async function moveOn(g: Game, votes: readonly Vote[], members: readonly { id: string }[]): Promise<Game> {
  const active = activeIn(g, members);
  const here = votes.filter(v => v.question === g.current);
  // The others left the circle: there is nobody to play on with.
  if (g.status === "open" && active.length < 2) {
    const [ended] = await getDb().update(circleGames).set({ status: "closed" }).where(and(eq(circleGames.id, g.id), eq(circleGames.status, "open"))).returning();
    return ended ?? g;
  }
  if (g.status === "open" && g.current === LOBBY) {
    if (hereIn(votes, active).length < active.length) return g;
    const [begun] = await getDb().update(circleGames).set({ current: 0, movedAt: new Date() }).where(and(eq(circleGames.id, g.id), eq(circleGames.current, LOBBY), eq(circleGames.status, "open"))).returning();
    return begun ?? (await getDb().select().from(circleGames).where(eq(circleGames.id, g.id)).limit(1))[0] ?? g;
  }
  if (g.status !== "open" || (!active.every(p => here.some(v => v.userId === p)) && Date.now() < closesAt(g) + 2 * LATE_MS)) return g;
  const done = g.current + 1 >= g.questions.length;
  const [moved] = await getDb().update(circleGames).set({ current: g.current + 1, status: done ? "done" : "open", movedAt: new Date() })
    .where(and(eq(circleGames.id, g.id), eq(circleGames.current, g.current), eq(circleGames.status, "open"))).returning();
  // Another request moved it a moment ago.
  if (!moved) return (await getDb().select().from(circleGames).where(eq(circleGames.id, g.id)).limit(1))[0] ?? g;
  await Promise.all(here.map(v => grantGameXp(v.userId, g.id, g.current).catch(() => {})));
  if (done) await track(g.hostId, "game_finished", { context: g.kind });
  return moved;
}

/** One statement, so two games at once cannot both pass the day's cap. */
async function grantGameXp(userId: string, gameId: string, q: number) {
  const date = circleToday();
  await getDb().execute(sql`
    insert into user_xp_events (user_id, reason, amount, ref, date)
    select ${userId}, 'game', ${GAME_XP.question}, ${`game:${gameId}:${q}`}, ${date}
    where (select coalesce(sum(amount), 0) from user_xp_events where user_id = ${userId} and date = ${date} and reason = 'game') + ${GAME_XP.question} <= ${GAME_XP.dailyCap}
    on conflict do nothing`);
}

async function read(g: Game, me: string): Promise<GameDTO> {
  const [votes, members] = await Promise.all([getDb().select().from(gameVotes).where(eq(gameVotes.gameId, g.id)), membersOf(g.circleId)]);
  return toDTO(await moveOn(g, votes, members), votes, members, me);
}

/**
 * The circle's game for this member: the open one, or the last one for two days.
 * Null until the tables exist. `here`: the game this device has open, which
 * counts as being there; `left`: the one it has just closed.
 */
export async function gameState(userId: string, circleId: unknown, device: { here?: unknown; left?: unknown } = {}): Promise<GameState | null> {
  if (typeof circleId !== "string" || !(await roleIn(userId, circleId))) return null;
  try {
    const rows = await getDb().select().from(circleGames).where(and(eq(circleGames.circleId, circleId), gt(circleGames.createdAt, new Date(Date.now() - 7 * 86_400_000)))).orderBy(desc(circleGames.createdAt)).limit(5);
    const last = rows.find(g => g.status === "open");
    const [open] = last ? (last.id === device.here ? [last] : await alive([last])) : [];
    if (open && !open.players.includes(userId)) return { game: null, busy: true };
    if (open && open.id === device.here) await touch(open, userId);
    if (open && open.id === device.left) await getDb().delete(gameVotes).where(and(eq(gameVotes.gameId, open.id), eq(gameVotes.question, LOBBY), eq(gameVotes.userId, userId)));
    const g = open ?? rows.find(x => x.players.includes(userId) && ((x.status === "closed" && x.id === device.here) || (x.status === "done" && Date.now() - x.movedAt.getTime() < KEEP_MS)));
    return { game: g ? await read(g, userId) : null, busy: false };
  } catch (err) {
    if (missingTable(err)) return null;
    throw err;
  }
}

/** For the line on Today: games in any of the member's circles that are on, or have just finished. */
export async function gameNews(userId: string): Promise<GameNews[]> {
  try {
    const rows = await getDb().select({ g: circleGames, circleName: circles.name, host: users.displayName }).from(circleGames)
      .innerJoin(circleMembers, and(eq(circleMembers.circleId, circleGames.circleId), eq(circleMembers.userId, userId)))
      .innerJoin(circles, eq(circles.id, circleGames.circleId)).leftJoin(users, eq(users.id, circleGames.hostId))
      .where(and(inArray(circleGames.status, ["open", "done"]), gt(circleGames.movedAt, new Date(Date.now() - KEEP_MS)))).orderBy(desc(circleGames.movedAt)).limit(20);
    const mine = rows.filter(r => r.g.players.includes(userId));
    if (!mine.length) return [];
    const on = await alive(mine.filter(r => r.g.status === "open").map(r => r.g));
    return mine.filter(r => r.g.status === "done" || on.some(g => g.id === r.g.id))
      .map(r => ({ id: r.g.id, circleId: r.g.circleId, circleName: r.circleName, kind: r.g.kind, host: r.g.hostId === userId ? "" : r.host ?? "", question: r.g.current, total: r.g.questions.length, done: r.g.status === "done" }));
  } catch (err) {
    if (missingTable(err)) return [];
    throw err;
  }
}

/** Whoever acts in a game is there. */
const reply = async (userId: string, g: Game): Promise<GameReply> => {
  await touch(g, userId);
  return { ok: true, state: { game: await read(g, userId), busy: false } };
};

/** Starts a game with members of the circle. Premium; two players get the pair game, more the secret vote. */
export async function startGame(userId: string, input: { circleId?: unknown; players?: unknown; mode?: unknown; category?: unknown }): Promise<GameReply> {
  const { circleId, mode } = input;
  const chosen = Array.isArray(input.players) ? [...new Set(input.players)].filter((p): p is string => typeof p === "string") : [];
  if (typeof circleId !== "string" || !isGameMode(mode)) return { ok: false, error: "invalid" };
  if (!(await roleIn(userId, circleId))) return { ok: false, error: "not_member" };
  if ((await getUserEntitlements(userId)).tier === "free") return { ok: false, error: "premium" };
  const members = await membersOf(circleId);
  const players = members.map(m => m.id).filter(id => id === userId || chosen.includes(id));
  if (players.length < 2 || players.length > MAX_PLAYERS || chosen.some(p => !players.includes(p))) return { ok: false, error: "invalid" };
  const kind = gameKind(players.length);
  const category = mode === "full" ? categoriesOf(kind).find(c => c === input.category) ?? null : null;
  if (mode === "full" && kind === "vote" && !category) return { ok: false, error: "invalid" };
  const db = getDb();
  const [today] = await db.select({ n: count() }).from(circleGames).where(and(eq(circleGames.circleId, circleId), gt(circleGames.createdAt, new Date(Date.now() - 86_400_000))));
  if (Number(today?.n ?? 0) >= DAILY_CAP) return { ok: false, error: "too_many" };
  // A game everyone has left makes room for the new one.
  const on = await db.select().from(circleGames).where(and(eq(circleGames.circleId, circleId), eq(circleGames.status, "open")));
  const busy = await alive(on);
  if (busy.length) return { ok: false, error: "busy" };
  if (on.length) await db.update(circleGames).set({ status: "closed" }).where(and(eq(circleGames.status, "open"), inArray(circleGames.id, on.map(g => g.id))));
  const before = await db.select({ questions: circleGames.questions }).from(circleGames).where(and(eq(circleGames.circleId, circleId), eq(circleGames.kind, kind))).orderBy(desc(circleGames.createdAt)).limit(8);
  // Oldest first, so what was asked longest ago comes back first.
  const questions = pickQuestions(kind, mode, category, before.reverse().flatMap(g => g.questions));
  const [g] = await db.insert(circleGames).values({ circleId, hostId: userId, kind, mode, category, players, questions, current: LOBBY }).onConflictDoNothing().returning();
  if (!g) return { ok: false, error: "busy" };
  await track(userId, "game_started", { context: kind });
  await pushGameInvite(userId, players.filter(p => p !== userId)).catch(() => 0);
  return reply(userId, g);
}

async function playing(userId: string, gameId: unknown): Promise<Game | null> {
  if (typeof gameId !== "string" || !/^[0-9a-f-]{36}$/i.test(gameId)) return null;
  const [g] = await getDb().select().from(circleGames).where(eq(circleGames.id, gameId)).limit(1);
  return g && g.players.includes(userId) && (await roleIn(userId, g.circleId)) ? g : null;
}

/** One secret vote on the open question. Once cast it cannot be changed. */
export async function castVote(userId: string, gameId: unknown, question: unknown, choice: unknown): Promise<GameReply> {
  const g = await playing(userId, gameId);
  if (!g || typeof question !== "number" || !Number.isInteger(question) || !g.questions[question] || !validChoice(g.kind, g.questions[question], choice, g.players)) return { ok: false, error: "invalid" };
  // Written only while that question is open and its time is not up; a late or repeated tap changes nothing.
  const since = new Date(Date.now() - ANSWER_MS - LATE_MS - (question > 0 ? REVEAL_MS : READY_MS)).toISOString();
  await getDb().execute(sql`
    insert into game_votes (game_id, question, user_id, choice)
    select id, ${question}, ${userId}, ${choice} from circle_games where id = ${g.id} and status = 'open' and current = ${question} and moved_at > ${since}::timestamptz
    on conflict do nothing`);
  return reply(userId, g);
}

/** A reaction to an opened result; the same one again takes it back. */
export async function reactToResult(userId: string, gameId: unknown, question: unknown, reaction: unknown): Promise<GameReply> {
  const g = await playing(userId, gameId);
  if (!g || typeof question !== "number" || !(question >= 0 && question < g.current) || !isGameReaction(reaction)) return { ok: false, error: "invalid" };
  await getDb().update(gameVotes).set({ reaction: sql`case when ${gameVotes.reaction} = ${reaction} then null else ${reaction} end` })
    .where(and(eq(gameVotes.gameId, g.id), eq(gameVotes.question, question), eq(gameVotes.userId, userId)));
  return reply(userId, g);
}

/** The host ends the game for everyone. */
export async function endGame(userId: string, gameId: unknown): Promise<GameReply> {
  const g = await playing(userId, gameId);
  if (!g || g.status !== "open") return { ok: false, error: "invalid" };
  const [votes, members] = await Promise.all([getDb().select().from(gameVotes).where(eq(gameVotes.gameId, g.id)), membersOf(g.circleId)]);
  const active = activeIn(g, members);
  const here = hereIn(votes, active);
  if (hostOf(g, active, here.includes(userId) ? here : [...here, userId]) !== userId) return { ok: false, error: "invalid" };
  const [next] = await getDb().update(circleGames).set({ status: "closed" }).where(and(eq(circleGames.id, g.id), eq(circleGames.status, "open"))).returning();
  return reply(userId, next ?? g);
}

/** Account deletion: games keep players' ids in a list no foreign key reaches, so the games they played in go too. */
export async function forgetGames(userId: string) {
  try {
    await getDb().delete(circleGames).where(sql`${circleGames.players} @> ${JSON.stringify([userId])}::jsonb`);
  } catch (err) {
    if (!missingTable(err)) throw err;
  }
}

/** For the member's data export: what they voted, and on which question. */
export async function exportGames(userId: string) {
  try {
    const rows = await getDb().select({ questions: circleGames.questions, question: gameVotes.question, choice: gameVotes.choice, reaction: gameVotes.reaction, at: gameVotes.createdAt })
      .from(gameVotes).innerJoin(circleGames, eq(circleGames.id, gameVotes.gameId)).where(and(eq(gameVotes.userId, userId), gt(gameVotes.question, LOBBY))).orderBy(gameVotes.createdAt);
    return rows.map(r => ({ question: r.questions[r.question], choice: r.choice === userId ? "me" : r.choice === "a" || r.choice === "b" ? r.choice : "another member", reaction: r.reaction, at: r.at }));
  } catch (err) {
    if (missingTable(err)) return [];
    throw err;
  }
}
