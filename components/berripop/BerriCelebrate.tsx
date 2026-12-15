"use client";

import { useSyncExternalStore } from "react";
import { prefersReducedMotion } from "@/lib/motion";

const noSubscribe = () => () => {};

/**
 * Berri celebrating in confetti: one clip for every growing-up stage,
 * see-through and looping (HEVC with alpha for Safari, VP9 for the rest);
 * a still with reduced motion. Decorative: the text beside it carries the meaning.
 */
export default function BerriCelebrate({ className }: { className?: string }) {
  const still = useSyncExternalStore(noSubscribe, prefersReducedMotion, () => false);
  if (still) {
    // eslint-disable-next-line @next/next/no-img-element -- a frame of the clip, public/berri
    return <img className={className} src="/berri/berri-celebrate.png" alt="" aria-hidden />;
  }
  return (
    <video className={className} poster="/berri/berri-celebrate.png" muted playsInline autoPlay loop preload="auto" disablePictureInPicture aria-hidden>
      <source src="/berri/berri-celebrate-hevc.mov" type='video/quicktime; codecs="hvc1"' />
      <source src="/berri/berri-celebrate.webm" type="video/webm" />
    </video>
  );
}
