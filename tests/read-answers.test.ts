import { describe, expect, it } from "vitest";
import { freshAnswers, parseReadAnswers } from "@/lib/circle/readAnswers";
import type { SharedAnswerDTO } from "@/lib/domain/types";

const NOW = Date.parse("2026-12-30T18:00:00Z");
const answer = (id: string, sharedAt: string, more: Partial<SharedAnswerDTO> = {}) =>
  ({ id, authorId: "u2", questionRef: "p01", text: "x", reflectionPrompt: "", reflection: "", sharedAt, reactions: { counts: {}, mine: [] }, ...more }) as SharedAnswerDTO;

describe("shared answers that are news on Today", () => {
  it("shows unread open answers, newest first", () => {
    const list = [answer("a", "2026-12-29T10:00:00Z"), answer("b", "2026-12-30T10:00:00Z")];
    expect(freshAnswers(list, new Set(), NOW).map(a => a.id)).toEqual(["b", "a"]);
    expect(freshAnswers(list, new Set(["b"]), NOW).map(a => a.id)).toEqual(["a"]);
  });
  it("leaves out locked, old and already reacted-to answers", () => {
    expect(freshAnswers([
      answer("locked", "2026-12-30T10:00:00Z", { locked: true }),
      answer("old", "2026-12-26T10:00:00Z"),
      answer("reacted", "2026-12-30T10:00:00Z", { reactions: { counts: { heart: 1 }, mine: ["heart"] } }),
    ], new Set(), NOW)).toEqual([]);
  });
  it("survives a broken stored list", () => {
    expect(parseReadAnswers("").size).toBe(0);
    expect(parseReadAnswers("{oops").size).toBe(0);
    expect([...parseReadAnswers('["a",1]')]).toEqual(["a"]);
  });
});
