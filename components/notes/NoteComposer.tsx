"use client";

import { useState } from "react";
import { Lock, Send } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { colorAllowed, markAllowed, NOTE_COLORS, NOTE_EMOJIS, NOTE_MAX, NOTE_STICKERS, NOTE_TEMPLATES, type NoteColor, type NoteEmoji } from "@/lib/notes/model";
import NoteMark from "./NoteMark";
import { Sheet } from "../Modals";

export type NoteDraft = { toId: string; text: string; color: NoteColor; emoji: NoteEmoji };

/**
 * Writing a note to a circle member: a ready line or one's own words, a colour
 * and an emoji, with a live preview. `left` is how many notes a Free member
 * may still send this week (null: Premium, unlimited); replies are free.
 */
export default function NoteComposer({ recipients, initialTo, premium, left, reply, busy, onSend, onUpgrade, onClose }: {
  recipients: { id: string; name: string }[]; initialTo?: string; premium: boolean; left: number | null; reply?: boolean; busy?: boolean;
  onSend: (d: NoteDraft) => void; onUpgrade: () => void; onClose: () => void;
}) {
  const { d, t } = useI18n();
  const c = d.notes;
  const [toId, setToId] = useState(initialTo ?? recipients[0]?.id ?? "");
  const to = recipients.find(r => r.id === toId)?.name ?? "";
  const [text, setText] = useState("");
  const [color, setColor] = useState<NoteColor>("lavender");
  const [emoji, setEmoji] = useState<NoteEmoji>("💜");
  const out = !reply && left === 0;

  return (
    <Sheet title={reply ? t(c.replyTitle, { name: to }) : t(c.title, { name: to })} kicker={c.kicker} onClose={onClose}>
      <div className="note-composer stack-sm">
        {!reply && recipients.length > 1 && (
          <div className="note-templates" role="radiogroup" aria-label={c.toLabel}>
            {recipients.map(r => <button key={r.id} type="button" role="radio" aria-checked={toId === r.id} className={`chip${toId === r.id ? " is-active" : ""}`} onClick={() => setToId(r.id)}>{r.name}</button>)}
          </div>
        )}
        <div className={`love-note love-note--${color} note-preview`}>
          <NoteMark mark={emoji} />
          <p>{text.trim() || c.placeholder}</p>
        </div>

        <div className="note-templates" role="group" aria-label={c.templatesLabel}>
          {NOTE_TEMPLATES.map(k => (
            <button key={k} type="button" className="chip" onClick={() => setText(c.templates[k])}>{c.templates[k]}</button>
          ))}
        </div>

        <label className="sr-only" htmlFor="note-text">{c.textLabel}</label>
        <textarea id="note-text" className="input note-text" rows={2} maxLength={NOTE_MAX} value={text} placeholder={c.placeholder} onChange={e => setText(e.target.value)} />
        <small className="muted note-count">{text.length}/{NOTE_MAX}</small>

        <div className="note-pick" role="radiogroup" aria-label={c.colorLabel}>
          {NOTE_COLORS.map(k => {
            const ok = colorAllowed(k, premium);
            return (
              <button key={k} type="button" role="radio" aria-checked={color === k} aria-label={ok ? c.colors[k] : `${c.colors[k]} (${c.premiumOnly})`}
                className={`note-swatch love-note--${k}${color === k ? " is-active" : ""}${ok ? "" : " is-locked"}`}
                onClick={() => (ok ? setColor(k) : onUpgrade())}>
                {!ok && <Lock size={12} aria-hidden />}
              </button>
            );
          })}
        </div>
        <div className="note-pick" role="radiogroup" aria-label={c.emojiLabel}>
          {[...NOTE_EMOJIS, ...NOTE_STICKERS.map(s => `berri:${s}` as const)].map(e => {
            const ok = markAllowed(e, premium);
            return (
              <button key={e} type="button" role="radio" aria-checked={emoji === e} aria-label={ok ? undefined : c.premiumOnly}
                className={`note-emoji${emoji === e ? " is-active" : ""}${ok ? "" : " is-locked"}`} onClick={() => (ok ? setEmoji(e) : onUpgrade())}>
                <NoteMark mark={e} small />
                {!ok && <Lock size={10} className="note-lock" aria-hidden />}
              </button>
            );
          })}
        </div>

        {out ? (
          <div className="note-limit card">
            <p><strong>{c.limitTitle}</strong> {c.limitBody}</p>
            <button type="button" className="btn btn--primary btn--block" onClick={onUpgrade}>{c.limitCta}</button>
          </div>
        ) : (
          <>
            <button type="button" className="btn btn--primary btn--block" disabled={!text.trim() || !toId || busy} onClick={() => onSend({ toId, text: text.trim(), color, emoji })}>
              <Send size={16} aria-hidden /> {reply ? c.sendReply : c.send}
            </button>
            <small className="muted note-foot">{reply ? c.replyFree : left === null ? c.unlimited : t(c.leftThisWeek, { n: left })}</small>
          </>
        )}
      </div>
    </Sheet>
  );
}
