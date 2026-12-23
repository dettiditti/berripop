import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { NoteWidgetState } from "@/lib/nativeBridge";
import { noteAlert } from "@/lib/push/partner";

/** What the note widget says. Only the sender's name, never the note; no invitation to write when there is nobody to write to. */
export function noteWidgetTexts(note: { from: string; isReply: boolean } | null, canSend: boolean, locale: string, w: Dictionary["noteWidget"]): NoteWidgetState {
  const texts = canSend ? { idle: w.idle, send: w.send } : { idle: w.alone, send: w.invite };
  if (!note) return texts;
  const alert = noteAlert(locale, note.from, note.isReply);
  return { ...texts, waiting: alert.title, hint: alert.body };
}
