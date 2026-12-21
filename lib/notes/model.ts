/**
 * Love notes ("cetli"): a short note to a circle member, shown at the top of
 * their screen until they open and close it. Receiving and replying are
 * always free; sending is one note a week on Free and unlimited on Premium.
 */

export const NOTE_MAX = 140;
/** Free members may send this many notes per calendar week (Monday start); replies do not count. */
export const FREE_NOTES_PER_WEEK = 1;

export const NOTE_COLORS = ["lavender", "peach", "mint", "rose", "sky", "sun", "night", "berry"] as const;
export type NoteColor = (typeof NOTE_COLORS)[number];
/** Colours a Free member can pick; the rest come with Premium. */
export const FREE_COLORS: readonly NoteColor[] = ["lavender", "peach", "mint"];

export const NOTE_EMOJIS = ["💜", "🫶", "🌙", "☀️", "🍀", "🔥", "🤗", "🌸"] as const;
export const FREE_EMOJIS: readonly string[] = ["💜", "🫶", "🌙", "☀️"];
/** Berri stickers (Premium): existing Berri poses, stored as "berri:<pose>". */
export const NOTE_STICKERS = ["hi", "care", "celebrate", "sleepy"] as const;
export type NoteSticker = (typeof NOTE_STICKERS)[number];
/** What sits on the note: an emoji, or a Berri sticker ("berri:care"). */
export type NoteEmoji = (typeof NOTE_EMOJIS)[number] | `berri:${NoteSticker}`;
export const stickerOf = (m: string): NoteSticker | null => (m.startsWith("berri:") && NOTE_STICKERS.includes(m.slice(6) as NoteSticker) ? (m.slice(6) as NoteSticker) : null);

export const NOTE_TEMPLATES = ["thinking", "proud", "missYou", "goodNight", "goodLuck"] as const;
export type NoteTemplate = (typeof NOTE_TEMPLATES)[number];

export const isNoteColor = (v: unknown): v is NoteColor => NOTE_COLORS.includes(v as NoteColor);
export const isNoteEmoji = (v: unknown): v is NoteEmoji => NOTE_EMOJIS.includes(v as never) || (typeof v === "string" && !!stickerOf(v));

/** Whether this emoji or sticker may be used on this plan. */
export function markAllowed(mark: NoteEmoji, premium: boolean): boolean {
  return premium || FREE_EMOJIS.includes(mark);
}

/** Whether this colour may be used on this plan. */
export function colorAllowed(color: NoteColor, premium: boolean): boolean {
  return premium || FREE_COLORS.includes(color);
}

/** Notes left this week for a Free member (null: unlimited). Replies are never counted. */
export function notesLeft(premium: boolean, sentThisWeek: number): number | null {
  return premium ? null : Math.max(0, FREE_NOTES_PER_WEEK - sentThisWeek);
}

/** Free members may answer each new note once; answering a reply needs Premium. */
export function freeReplyAllowed(newNotesReceived: number, repliesSent: number): boolean {
  return newNotesReceived > repliesSent;
}

/** Whether the Reply button on an incoming note is open, or leads to Premium. */
export function canReplyTo(note: { isReply?: boolean }, premium: boolean): boolean {
  return premium || !note.isReply;
}
