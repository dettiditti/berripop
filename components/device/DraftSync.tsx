"use client";

import { useEffect, useRef } from "react";
import { useI18n } from "@/lib/i18n/client";
import { sendDrafts } from "@/lib/device/drafts";
import type { JournalState } from "@/lib/journal/types";
import { phoneDrafts } from "@/lib/nativeBridge";
import { syncPhoneEntryAction } from "@/lib/server/actions";

/**
 * iPhone app 1.2+: tells the phone whose journal it may keep texts for, and
 * sends what was written without internet, on opening and when the connection
 * comes back. Draws nothing.
 */
export default function DraftSync({ userId, notify, onJournal }: { userId: string; notify: (m: string) => void; onJournal: (s: JournalState) => void }) {
  const { d, plural } = useI18n();
  const tell = useRef({ notify, onJournal, sent: (n: number) => plural(d.offlineJournal.sent, n) });
  useEffect(() => { tell.current = { notify, onJournal, sent: n => plural(d.offlineJournal.sent, n) }; });
  useEffect(() => {
    const store = phoneDrafts();
    if (!store) return;
    let live = true, busy = false;
    const go = async () => {
      if (busy) return;
      busy = true;
      try {
        const { sent, state } = await sendDrafts(store, userId, syncPhoneEntryAction);
        if (live && state) tell.current.onJournal(state);
        if (live && sent) tell.current.notify(tell.current.sent(sent));
      } catch { /* they stay on the phone until the next time */ }
      busy = false;
    };
    store.owner({ id: userId }).then(go).catch(() => {});
    const back = () => { if (document.visibilityState === "visible") void go(); };
    window.addEventListener("online", back);
    document.addEventListener("visibilitychange", back);
    return () => { live = false; window.removeEventListener("online", back); document.removeEventListener("visibilitychange", back); };
  }, [userId]);
  return null;
}
