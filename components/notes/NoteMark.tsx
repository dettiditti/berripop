import { stickerOf, type NoteEmoji } from "@/lib/notes/model";
import { BerriStill } from "../berripop/BerriVideo";

/** The emoji or Berri sticker on a note. */
export default function NoteMark({ mark, small, big }: { mark: NoteEmoji; small?: boolean; big?: boolean }) {
  const sticker = stickerOf(mark);
  const size = small ? "is-small" : big ? "is-big" : "";
  if (sticker) return <BerriStill pose={sticker} className={`note-sticker ${size}`} />;
  return <span className={`love-note-emoji ${size}`} aria-hidden>{mark}</span>;
}
