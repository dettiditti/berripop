"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { prefersReducedMotion } from "@/lib/motion";

const VIDEO = "/berri/berri-star.mp4";
const STILL = "/berri/berri-star.jpg";
/** A short pause on the last frame before the popup closes by itself. */
const LINGER_MS = 700;
const noSubscribe = () => () => {};

/**
 * Right after the member feeds Berri: a popup where Berri catches a star treat
 * (a 4-second clip, played once, muted and inline). It closes by itself when
 * the clip ends, or with a tap anywhere, the button or Esc. With reduced
 * motion, or if the clip cannot play, Berri holding the star is shown still
 * and the popup waits for a tap. `clip` swaps in a growing-up stage's own
 * eating scene (Tiny Berri munching a star in the member's backdrop).
 */
export default function BerriTreat({ onDone, clip }: { onDone: () => void; clip?: { video: string; poster: string } | null }) {
  const { d } = useI18n();
  const tr = d.berriHome.treat;
  const reduced = useSyncExternalStore(noSubscribe, prefersReducedMotion, () => false);
  const [failed, setFailed] = useState(false);
  const still = reduced || failed;
  const video = useRef<HTMLVideoElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") doneRef.current(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const v = video.current;
    if (still || !v) return;
    let timer = 0;
    const onEnded = () => { timer = window.setTimeout(() => doneRef.current(), LINGER_MS); };
    v.addEventListener("ended", onEnded);
    // Autoplay refused (e.g. low-power mode): Berri holding the star, still.
    v.play().catch(() => setFailed(true));
    return () => {
      v.removeEventListener("ended", onEnded);
      window.clearTimeout(timer);
    };
  }, [still]);

  // On the page itself, so no card or screen around Today can trap the fixed overlay.
  return createPortal(
    <div className="berri-treat-backdrop" role="dialog" aria-modal="true" aria-labelledby="berri-treat-title" onClick={() => onDone()}>
      <div className="berri-treat">
        <button type="button" className="berri-treat-x" onClick={() => onDone()} aria-label={tr.dismiss}><X size={20} strokeWidth={2.6} aria-hidden /></button>
        <div className="berri-treat-stage" aria-hidden>
          {still ? (
            // eslint-disable-next-line @next/next/no-img-element -- a plain still next to the clip, from public/berri
            <img src={clip?.poster ?? STILL} alt="" />
          ) : (
            <video ref={video} src={clip?.video ?? VIDEO} muted playsInline autoPlay preload="auto" disablePictureInPicture onError={() => setFailed(true)} />
          )}
        </div>
        <h2 id="berri-treat-title" className="berri-treat-title">{tr.title}</h2>
        <p className="berri-treat-body">{tr.body}</p>
        <button ref={closeRef} type="button" className="btn btn--primary btn--block" onClick={() => onDone()}>{tr.close}</button>
      </div>
    </div>,
    document.body,
  );
}
