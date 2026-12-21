"use client";

import { useState } from "react";
import { Archive, Lock, Reply, X } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { canReplyTo, type NoteColor, type NoteEmoji } from "@/lib/notes/model";
import NoteMark from "./NoteMark";

export type IncomingNote = { id: string; from: string; text: string; color: NoteColor; emoji: NoteEmoji; isReply?: boolean };

/**
 * A note waiting for this member, at the top of the screen: first a sealed
 * envelope, opened with a tap. Closing it (✕) is the end of it; "Megtartom"
 * puts it in the note box (Premium), "Válaszolok" opens a free reply.
 */
export default function NoteBanner({ note, premium, initiallyOpen = false, onClose, onReply, onKeep }: {
  note: IncomingNote; premium: boolean; initiallyOpen?: boolean;
  onClose: () => void; onReply: () => void; onKeep: () => void;
}) {
  const { d, t } = useI18n();
  const c = d.notes;
  const [open, setOpen] = useState(initiallyOpen);

  if (!open) {
    return (
      <div className="note-banner" role="status">
        <button type="button" className={`note-envelope love-note love-note--${note.color}`} onClick={() => setOpen(true)}>
          <span className="note-envelope-icon" aria-hidden>💌</span>
          <span><strong>{t(note.isReply ? c.repliedFrom : c.from, { name: note.from })}</strong><small>{c.tapToOpen}</small></span>
        </button>
      </div>
    );
  }
  return (
    <div className="note-banner" role="dialog" aria-label={t(c.from, { name: note.from })}>
      <div className={`love-note love-note--${note.color} note-open`}>
        <button type="button" className="icon-btn note-x" aria-label={d.common.close} onClick={onClose}><X size={18} /></button>
        <small className="note-from">{t(note.isReply ? c.repliedFrom : c.from, { name: note.from })}</small>
        <NoteMark mark={note.emoji} big />
        <p>{note.text}</p>
        <div className="note-actions">
          <button type="button" className="btn btn--white btn--sm" onClick={onReply}>{canReplyTo(note, premium) ? <Reply size={15} aria-hidden /> : <Lock size={14} aria-hidden />} {c.reply}</button>
          <button type="button" className="btn btn--ghost btn--sm" onClick={onKeep}>{premium ? <Archive size={15} aria-hidden /> : <Lock size={14} aria-hidden />} {c.keep}</button>
        </div>
      </div>
    </div>
  );
}
