"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import type { AccountDTO, CircleDTO } from "@/lib/domain/types";
import { useI18n } from "@/lib/i18n/client";
import { closeNoteAction, keepNoteAction, notesStateAction, sendNoteAction } from "@/lib/server/actions";
import type { NotesState } from "@/lib/server/notes";
import { canReplyTo } from "@/lib/notes/model";
import { noteWidgetTexts } from "@/lib/device/noteWidget";
import { noteWidgetUpdate } from "@/lib/nativeBridge";
import AppStorePaywall from "../billing/AppStorePaywall";
import { Sheet } from "../Modals";
import { useNativeApp } from "../useNativeApp";
import NoteBanner from "./NoteBanner";
import NoteComposer, { type NoteDraft } from "./NoteComposer";

type Compose = { toId?: string; reply?: boolean };
const NotesContext = createContext<{ canSend: boolean; openComposer: (c?: Compose) => void }>({ canSend: false, openComposer: () => {} });
export const useNotes = () => useContext(NotesContext);

/**
 * Love notes in the app: the note waiting at the top of the screen, the
 * composer (opened from Today's circle card or as a reply) and the Premium
 * sheet. Notes are fetched on open and whenever the app comes back to front.
 */
export default function NotesLayer({ circle, account, hold, notify, openRequest = null, onAlone, children }: {
  circle: CircleDTO | null; account: AccountDTO; hold: boolean; notify: (m: string) => void; children: ReactNode;
  /** The note widget or the icon's shortcut was tapped: the waiting note shows by itself, otherwise the composer opens. */
  openRequest?: number | null;
  /** The same, but there is nobody in the circle to write to yet. */
  onAlone?: () => void;
}) {
  const { d, locale } = useI18n();
  const c = d.notes;
  const inApp = useNativeApp();
  const [state, setState] = useState<NotesState | null>(null);
  const [compose, setCompose] = useState<Compose | null>(null);
  const [upgrade, setUpgrade] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => { void notesStateAction().then(s => s && setState(s)).catch(() => {}); }, []);
  useEffect(() => {
    load();
    const onShow = () => document.visibilityState === "visible" && load();
    document.addEventListener("visibilitychange", onShow);
    return () => document.removeEventListener("visibilitychange", onShow);
  }, [load]);

  const others = useMemo(() => (circle?.members ?? []).filter(m => !m.isMe).map(m => ({ id: m.id, name: m.name || "?" })), [circle]);
  const note = state?.inbox[0] ?? null;
  const premium = state?.premium ?? account.entitlements.tier !== "free";
  const value = useMemo(() => ({ canSend: !!circle && others.length > 0, openComposer: (x?: Compose) => setCompose(x ?? {}) }), [circle, others.length]);

  const canSend = value.canSend;
  // The note widget (iPhone app 1.2+) follows what is waiting here.
  useEffect(() => { if (state) noteWidgetUpdate(noteWidgetTexts(note, canSend, locale, d.noteWidget)); }, [state, note, canSend, locale, d.noteWidget]);
  const handledOpen = useRef<number | null>(null);
  useEffect(() => {
    if (!openRequest || !state || handledOpen.current === openRequest) return;
    handledOpen.current = openRequest;
    if (note) return;
    if (canSend) setCompose({});
    else onAlone?.();
  }, [openRequest, state, note, canSend, onAlone]);

  async function send(draft: NoteDraft) {
    const target = compose?.reply && note ? note : null;
    setBusy(true);
    try {
      const r = await sendNoteAction({ circleId: target?.circleId ?? circle?.id ?? "", ...draft, reply: !!target });
      if (r.ok) {
        notify(c.sent);
        if (target) setState(await closeNoteAction(target.id) ?? r.state);
        else setState(r.state);
        setCompose(null);
      } else if (r.error === "limit" || r.error === "premium") {
        setUpgrade(true);
      } else {
        notify(r.error === "too_many" ? c.errors.too_many : c.errors.failed);
      }
    } catch {
      notify(c.errors.failed);
    }
    setBusy(false);
  }

  async function close(id: string) {
    setState(s => s && { ...s, inbox: s.inbox.filter(n => n.id !== id) });
    const s = await closeNoteAction(id).catch(() => null);
    if (s) setState(s);
  }

  async function keep(id: string) {
    if (!premium) return setUpgrade(true);
    const r = await keepNoteAction(id).catch(() => null);
    if (r?.ok) { setState(r.state); notify(c.kept); }
    else if (r && !r.ok && r.error === "premium") setUpgrade(true);
  }

  const replyTo = compose?.reply && note ? [{ id: note.fromId, name: note.from }] : null;
  return (
    <NotesContext.Provider value={value}>
      {children}
      {note && !hold && !compose && !upgrade && (
        <NoteBanner key={note.id} note={note} premium={premium} onClose={() => void close(note.id)} onReply={() => canReplyTo(note, premium) ? setCompose({ reply: true }) : setUpgrade(true)} onKeep={() => void keep(note.id)} />
      )}
      {compose && (replyTo || others.length > 0) && (
        <NoteComposer recipients={replyTo ?? others} initialTo={compose.toId} premium={premium} left={state?.left ?? (premium ? null : 1)} reply={!!replyTo} busy={busy}
          onSend={d => void send(d)} onUpgrade={() => setUpgrade(true)} onClose={() => setCompose(null)} />
      )}
      {upgrade && (
        <Sheet title={c.upgradeTitle} kicker={c.kicker} onClose={() => setUpgrade(false)}>
          <div className="stack-sm">
            <p>{c.upgradeBody}</p>
            {inApp ? <AppStorePaywall account={account} notify={notify} /> : <Link className="btn btn--primary btn--block" href="/pricing?from=notes">{c.upgradeCta}</Link>}
          </div>
        </Sheet>
      )}
    </NotesContext.Provider>
  );
}
