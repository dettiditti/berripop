"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n/client";
import { noteBoxAction, removeKeptNoteAction } from "@/lib/server/actions";
import type { NoteDTO } from "@/lib/server/notes";
import NoteMark from "./NoteMark";

/** The note box in Profile: notes this member kept ("Megtartom"). Hidden until there is one. */
export default function NoteBox() {
  const { d, t, date } = useI18n();
  const c = d.notes;
  const [notes, setNotes] = useState<NoteDTO[] | null>(null);
  useEffect(() => { void noteBoxAction().then(setNotes).catch(() => setNotes([])); }, []);
  if (!notes?.length) return null;
  return (
    <section className="stack-sm note-box">
      <div className="section-head"><div><span className="eyebrow">{c.boxEyebrow}</span><h2>{c.boxTitle}</h2></div></div>
      <ul className="note-box-list">
        {notes.map(n => (
          <li key={n.id} className={`love-note love-note--${n.color} note-preview`}>
            <NoteMark mark={n.emoji} />
            <div className="note-box-body">
              <p>{n.text}</p>
              <small>{t(c.boxFrom, { name: n.from, date: date(n.createdAt.slice(0, 10), "long") })}</small>
            </div>
            <button type="button" className="btn btn--text btn--sm" onClick={() => void removeKeptNoteAction(n.id).then(setNotes)}>{c.boxRemove}</button>
          </li>
        ))}
      </ul>
    </section>
  );
}
