import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { freshAnswers, newsKey, parseReadAnswers, unreadNews, waitingAnswers } from "@/lib/circle/readAnswers";
import type { CircleNewsDTO, SharedAnswerDTO } from "@/lib/domain/types";

import { newsFrom } from "@/lib/server/circleNews";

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
  it("shows a locked one that waits for the member, except today's question and closed ones", () => {
    const l = (id: string, questionRef: string, at = "2026-12-30T10:00:00Z") => answer(id, at, { locked: true, questionRef });
    const list = [l("daily", "p01"), l("journey", "A1.1"), l("closed", "A1.2"), l("old", "A1.3", "2026-12-20T10:00:00Z"), answer("open", "2026-12-30T10:00:00Z", { questionRef: "A1.4" })];
    expect(waitingAnswers(list, "p01", new Set(["locked:closed"]), NOW).map(a => a.id)).toEqual(["journey"]);
    expect(waitingAnswers(list, null, new Set(), NOW).map(a => a.id)).toEqual(["daily", "journey", "closed"]);
  });
  it("survives a broken stored list", () => {
    expect(parseReadAnswers("").size).toBe(0);
    expect(parseReadAnswers("{oops").size).toBe(0);
    expect([...parseReadAnswers('["a",1]')]).toEqual(["a"]);
  });
});

describe("news from the member's other circles", () => {
  const shared = (id: string, more = {}) => ({ id, circleId: "c2", userId: "u2", questionRef: "kf02", sharedAt: new Date("2026-12-30T10:00:00Z"), ...more });
  const base = { members: [{ circleId: "c2", userId: "u2", name: "Anna" }], answered: [{ circleId: "c2", questionRef: "kf02" }], reacted: new Set<string>(), custom: new Map<string, string>() };

  it("names the circle and the person, never the answer", () => {
    expect(newsFrom({ ...base, shared: [shared("a")] })).toEqual([{ id: "a", circleId: "c2", authorName: "Anna", questionRef: "kf02", sharedAt: "2026-12-30T10:00:00.000Z" }]);
  });
  it("is locked until the member answered in that same circle", () => {
    expect(newsFrom({ ...base, answered: [{ circleId: "c1", questionRef: "kf02" }], shared: [shared("a")] })[0].locked).toBe(true);
  });
  it("is open when the member answered it on their own path", () => {
    expect(newsFrom({ ...base, answered: [{ circleId: null, questionRef: "kf02" }], shared: [shared("a")] })[0].locked).toBeUndefined();
  });
  it("leaves out people who left that circle and answers already reacted to", () => {
    expect(newsFrom({ ...base, shared: [shared("gone", { userId: "u9" }), shared("elsewhere", { circleId: "c3" }), shared("seen")], reacted: new Set(["seen"]) })).toEqual([]);
  });
  it("closing a locked one does not hide it once it opens", () => {
    const n: CircleNewsDTO = { id: "a", circleId: "c2", authorName: "Anna", questionRef: "kf02", sharedAt: "2026-12-30T10:00:00Z" };
    const read = new Set([newsKey({ ...n, locked: true })]);
    expect(unreadNews([{ ...n, locked: true }], read, NOW)).toEqual([]);
    expect(unreadNews([n], read, NOW)).toHaveLength(1);
    expect(unreadNews([{ ...n, sharedAt: "2026-12-20T10:00:00Z" }], new Set(), NOW)).toEqual([]);
  });
});
