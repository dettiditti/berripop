import { describe, expect, it, vi } from "vitest";
import { sendDrafts } from "../lib/device/drafts";
import type { PhoneDraft } from "../lib/nativeBridge";
import type { JournalState } from "../lib/journal/types";

const draft = (id: string, at: number, text = "Egy gondolat"): PhoneDraft => ({ id, text, date: "2026-12-23", done: true, at });
function store(owner: string | null, drafts: PhoneDraft[]) {
  const left = [...drafts];
  return { left, list: async () => ({ owner, drafts: [...left] }), remove: vi.fn(async ({ id, at }: { id: string; at?: number }) => { const i = left.findIndex(d => d.id === id && (at === undefined || d.at === at)); if (i >= 0) left.splice(i, 1); }) };
}
const state = {} as JournalState;

describe("sending journal texts kept on the phone", () => {
  it("sends the oldest first and lets go of a text only once it arrived", async () => {
    const s = store("u", [draft("b", 2), draft("a", 1)]);
    const seen: string[] = [];
    const r = await sendDrafts(s, "u", async d => { seen.push(d.id); return d.id === "a" ? { ok: true, state, data: "a" } : { ok: false, error: "invalid" }; });
    expect(seen).toEqual(["a", "b"]);
    expect(r.sent).toBe(1);
    expect(s.left.map(d => d.id)).toEqual(["b"]);
  });
  it("keeps everything when the connection breaks", async () => {
    const s = store("u", [draft("a", 1)]);
    await expect(sendDrafts(s, "u", async () => { throw new Error("offline"); })).rejects.toThrow();
    expect(s.left).toHaveLength(1);
  });
  it("never sends another member's texts", async () => {
    const s = store("someone", [draft("a", 1)]);
    const send = vi.fn();
    expect((await sendDrafts(s, "u", send)).sent).toBe(0);
    expect(send).not.toHaveBeenCalled();
  });
  it("a text changed while it was being sent stays", async () => {
    const s = store("u", [draft("a", 1)]);
    await sendDrafts(s, "u", async () => { s.left[0] = draft("a", 9, "Hosszabb gondolat"); return { ok: true, state, data: "a" }; });
    expect(s.left.map(d => d.at)).toEqual([9]);
  });
});
