import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { canReplyTo, colorAllowed, freeReplyAllowed, FREE_COLORS, isNoteEmoji, markAllowed, notesLeft, NOTE_COLORS, stickerOf } from "@/lib/notes/model";
import { noteAlert } from "@/lib/push/partner";

describe("love notes", () => {
  it("lets Free members answer each new note once, and only Premium answer a reply", () => {
    expect(freeReplyAllowed(1, 0)).toBe(true);
    expect(freeReplyAllowed(1, 1)).toBe(false);
    expect(freeReplyAllowed(2, 1)).toBe(true);
    expect(freeReplyAllowed(0, 0)).toBe(false);
    expect(canReplyTo({ isReply: false }, false)).toBe(true);
    expect(canReplyTo({ isReply: true }, false)).toBe(false);
    expect(canReplyTo({ isReply: true }, true)).toBe(true);
  });

  it("checks the Free reply rule on the server", () => {
    const src = readFileSync("lib/server/notes.ts", "utf8");
    expect(src).toContain("freeReplyAllowed(");
  });

  it("gives Free one note a week, Premium unlimited", () => {
    expect(notesLeft(false, 0)).toBe(1);
    expect(notesLeft(false, 1)).toBe(0);
    expect(notesLeft(false, 5)).toBe(0);
    expect(notesLeft(true, 9)).toBeNull();
  });
  it("keeps 3 colours and 4 emojis free; stickers and the rest are Premium", () => {
    expect(FREE_COLORS).toEqual(["lavender", "peach", "mint"]);
    expect(NOTE_COLORS.filter(c => colorAllowed(c, false))).toHaveLength(3);
    expect(NOTE_COLORS.every(c => colorAllowed(c, true))).toBe(true);
    expect(markAllowed("💜", false)).toBe(true);
    expect(markAllowed("🔥", false)).toBe(false);
    expect(markAllowed("berri:care", false)).toBe(false);
    expect(markAllowed("berri:care", true)).toBe(true);
  });
  it("accepts only known emojis and stickers", () => {
    expect(isNoteEmoji("berri:sleepy")).toBe(true);
    expect(isNoteEmoji("berri:evil")).toBe(false);
    expect(isNoteEmoji("<b>")).toBe(false);
    expect(stickerOf("berri:hi")).toBe("hi");
  });
  it("never puts the note in the notification", () => {
    expect(noteAlert("hu", "Bence", false)).toEqual({ title: "Bence cetlit küldött 💌", body: "Nyisd meg a Berripopot, és bontsd ki." });
    expect(noteAlert("hu", "Bence", true).title).toBe("Bence válaszolt a cetlidre 💌");
    expect(noteAlert("en", "", false).title).toBe("Someone sent you a note 💌");
  });
});
