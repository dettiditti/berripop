import "server-only";
import { and, count, desc, eq, gte, sql } from "drizzle-orm";
import { getDb } from "../db";
import { loveNotes, users } from "../db/schema";
import { colorAllowed, freeReplyAllowed, isNoteColor, isNoteEmoji, markAllowed, NOTE_MAX, notesLeft, type NoteColor, type NoteEmoji } from "../notes/model";
import { getUserEntitlements } from "./entitlements";
import { roleIn } from "./membership";
import { pushNoteArrived } from "./push";
import { track } from "./analytics";

/** A note as its reader sees it (only notes addressed to them). */
export type NoteDTO = { id: string; fromId: string; circleId: string; from: string; text: string; color: NoteColor; emoji: NoteEmoji; isReply: boolean; createdAt: string };
export type NotesState = { inbox: NoteDTO[]; left: number | null; premium: boolean };
export type NoteError = "invalid" | "not_member" | "limit" | "premium" | "too_many";

/** Anti-flood cap for everyone, Premium included: notes and replies a day. */
const DAILY_CAP = 20;
/** The start of this calendar week (Monday) in Hungary, where the free note renews. */
const weekStart = sql`(date_trunc('week', now() at time zone 'Europe/Budapest') at time zone 'Europe/Budapest')`;

async function premiumOf(userId: string) {
  return (await getUserEntitlements(userId)).tier !== "free";
}

async function sentThisWeek(userId: string) {
  const [r] = await getDb().select({ n: count() }).from(loveNotes)
    .where(and(eq(loveNotes.fromId, userId), eq(loveNotes.isReply, false), gte(loveNotes.createdAt, weekStart)));
  return Number(r?.n ?? 0);
}

function toDTO(r: { id: string; fromId: string; circleId: string; from: string | null; text: string; color: string; emoji: string; isReply: boolean; createdAt: Date }): NoteDTO {
  return { id: r.id, fromId: r.fromId, circleId: r.circleId, from: r.from ?? "", text: r.text, color: isNoteColor(r.color) ? r.color : "lavender", emoji: isNoteEmoji(r.emoji) ? r.emoji : "💜", isReply: r.isReply, createdAt: r.createdAt.toISOString() };
}

const noteFields = { id: loveNotes.id, fromId: loveNotes.fromId, circleId: loveNotes.circleId, from: users.displayName, text: loveNotes.text, color: loveNotes.color, emoji: loveNotes.emoji, isReply: loveNotes.isReply, createdAt: loveNotes.createdAt };

/** Notes waiting for this member (not yet closed or kept), oldest first, and what they may still send. */
export async function notesState(userId: string): Promise<NotesState> {
  const [inbox, premium, sent] = await Promise.all([
    getDb().select(noteFields).from(loveNotes).leftJoin(users, eq(users.id, loveNotes.fromId))
      .where(and(eq(loveNotes.toId, userId), eq(loveNotes.kept, false))).orderBy(loveNotes.createdAt).limit(10),
    premiumOf(userId),
    sentThisWeek(userId),
  ]);
  return { inbox: inbox.map(toDTO), left: notesLeft(premium, sent), premium };
}

/**
 * Sends a note to another member of a shared circle. Replies are always free;
 * a new note uses the weekly free one on Free. Colours, emojis and Berri
 * stickers beyond the free ones need Premium.
 */
export async function sendNote(userId: string, input: { circleId?: unknown; toId?: unknown; text?: unknown; color?: unknown; emoji?: unknown; reply?: unknown }): Promise<{ ok: true; state: NotesState } | { ok: false; error: NoteError }> {
  const { circleId, toId, color, emoji } = input;
  const text = typeof input.text === "string" ? input.text.trim().replace(/\s+/g, " ") : "";
  const reply = input.reply === true;
  if (typeof circleId !== "string" || typeof toId !== "string" || toId === userId || !text || text.length > NOTE_MAX || !isNoteColor(color) || !isNoteEmoji(emoji)) return { ok: false, error: "invalid" };
  const [mine, theirs] = await Promise.all([roleIn(userId, circleId), roleIn(toId, circleId)]);
  if (!mine || !theirs) return { ok: false, error: "not_member" };
  const premium = await premiumOf(userId);
  if (!colorAllowed(color, premium) || !markAllowed(emoji, premium)) return { ok: false, error: "premium" };
  const db = getDb();
  const [today] = await db.select({ n: count() }).from(loveNotes).where(and(eq(loveNotes.fromId, userId), gte(loveNotes.createdAt, sql`now() - interval '1 day'`)));
  if (Number(today?.n ?? 0) >= DAILY_CAP) return { ok: false, error: "too_many" };
  if (reply) {
    // A reply answers a note this member got from them.
    const [got] = await db.select({ id: loveNotes.id }).from(loveNotes).where(and(eq(loveNotes.toId, userId), eq(loveNotes.fromId, toId), eq(loveNotes.circleId, circleId))).limit(1);
    if (!got) return { ok: false, error: "invalid" };
    // Free: one reply per new note they sent; answering a reply is Premium.
    if (!premium) {
      const [[gotNew], [replied]] = await Promise.all([
        db.select({ n: count() }).from(loveNotes).where(and(eq(loveNotes.toId, userId), eq(loveNotes.fromId, toId), eq(loveNotes.isReply, false))),
        db.select({ n: count() }).from(loveNotes).where(and(eq(loveNotes.fromId, userId), eq(loveNotes.toId, toId), eq(loveNotes.isReply, true))),
      ]);
      if (!freeReplyAllowed(Number(gotNew?.n ?? 0), Number(replied?.n ?? 0))) return { ok: false, error: "premium" };
    }
  } else if (notesLeft(premium, await sentThisWeek(userId)) === 0) {
    return { ok: false, error: "limit" };
  }
  await db.insert(loveNotes).values({ circleId, fromId: userId, toId, text, color, emoji, isReply: reply });
  await track(userId, reply ? "note_replied" : "note_sent", { context: premium ? "premium" : "free" });
  await pushNoteArrived(userId, toId, reply).catch(() => 0);
  return { ok: true, state: await notesState(userId) };
}

/** The reader closes a note (✕): it is gone for good, unless they kept it. */
export async function closeNote(userId: string, noteId: unknown): Promise<NotesState> {
  if (typeof noteId === "string") {
    await getDb().delete(loveNotes).where(and(eq(loveNotes.id, noteId), eq(loveNotes.toId, userId), eq(loveNotes.kept, false)));
  }
  return notesState(userId);
}

/** "Megtartom": the note goes to the reader's note box (Premium). */
export async function keepNote(userId: string, noteId: unknown): Promise<{ ok: true; state: NotesState } | { ok: false; error: NoteError }> {
  if (typeof noteId !== "string") return { ok: false, error: "invalid" };
  if (!(await premiumOf(userId))) return { ok: false, error: "premium" };
  await getDb().update(loveNotes).set({ kept: true, openedAt: new Date() }).where(and(eq(loveNotes.id, noteId), eq(loveNotes.toId, userId)));
  return { ok: true, state: await notesState(userId) };
}

/** The note box: notes this member kept, newest first. Readable even after Premium ends. */
export async function noteBox(userId: string): Promise<NoteDTO[]> {
  const rows = await getDb().select(noteFields).from(loveNotes).leftJoin(users, eq(users.id, loveNotes.fromId))
    .where(and(eq(loveNotes.toId, userId), eq(loveNotes.kept, true))).orderBy(desc(loveNotes.createdAt)).limit(200);
  return rows.map(toDTO);
}

/** Removes a kept note from the note box. */
export async function removeKeptNote(userId: string, noteId: unknown): Promise<NoteDTO[]> {
  if (typeof noteId === "string") await getDb().delete(loveNotes).where(and(eq(loveNotes.id, noteId), eq(loveNotes.toId, userId)));
  return noteBox(userId);
}

/** For the data export: notes this member sent, and the ones they kept. */
export async function exportNotes(userId: string) {
  try {
    const db = getDb();
    const [sent, kept] = await Promise.all([
      db.select({ text: loveNotes.text, color: loveNotes.color, emoji: loveNotes.emoji, isReply: loveNotes.isReply, createdAt: loveNotes.createdAt }).from(loveNotes).where(eq(loveNotes.fromId, userId)).orderBy(desc(loveNotes.createdAt)),
      noteBox(userId),
    ]);
    return { sent, kept: kept.map(n => ({ from: n.from, text: n.text, color: n.color, emoji: n.emoji, isReply: n.isReply, createdAt: n.createdAt })) };
  } catch (err) {
    const e = err as { code?: unknown; cause?: { code?: unknown } };
    if (e?.code === "42P01" || e?.cause?.code === "42P01") return { sent: [], kept: [] };
    throw err;
  }
}
