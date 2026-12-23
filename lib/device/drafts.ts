import { MIN_ENTRY_CHARS } from "@/lib/journal/editor-save";
import type { JournalResult, JournalState } from "@/lib/journal/types";
import type { PhoneDraft, phoneDrafts } from "@/lib/nativeBridge";

type Store = Pick<NonNullable<ReturnType<typeof phoneDrafts>>, "list" | "remove">;

/**
 * Sends the member's waiting journal texts one by one. A text leaves the phone
 * only after the server confirmed it; anything else stays for the next time.
 */
export async function sendDrafts(store: Store, userId: string, send: (d: PhoneDraft) => Promise<JournalResult<string>>): Promise<{ sent: number; state: JournalState | null }> {
  const { owner, drafts } = await store.list();
  let sent = 0, state: JournalState | null = null;
  if (owner !== userId) return { sent, state };
  for (const draft of [...drafts].sort((a, b) => a.at - b.at)) {
    if (draft.text.trim().length < MIN_ENTRY_CHARS) { await store.remove({ id: draft.id, at: draft.at }); continue; }
    const r = await send(draft);
    if (!r.ok) continue;
    await store.remove({ id: draft.id, at: draft.at });
    sent++;
    state = r.state;
  }
  return { sent, state };
}
