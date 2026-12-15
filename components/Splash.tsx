"use client";

import BerripopMascot from "./berripop/BerripopMascot";
import { winterLookActive } from "@/lib/advent";
import { circleToday } from "@/lib/domain/rules";

/** From late November to the end of December Berri waits in a winter hat and scarf, looking around. */
export default function Splash({ label }: { label: string }) {
  const xmas = winterLookActive(circleToday());
  return (
    <div className="splash" aria-busy="true">
      {xmas
        // A transparent loop (HEVC with alpha for Safari, VP9 for the rest); the still under reduced motion.
        ? <span className="splash-berri-xmas" role="img" aria-label="Berripop">
            <video autoPlay muted loop playsInline disablePictureInPicture preload="auto" poster="/berri/berri-xmas-loop.png" aria-hidden>
              <source src="/berri/berri-xmas-hevc.mov" type='video/quicktime; codecs="hvc1"' />
              <source src="/berri/berri-xmas.webm" type="video/webm" />
            </video>
            {/* eslint-disable-next-line @next/next/no-img-element -- transparent still for reduced motion */}
            <img src="/berri/berri-xmas-loop.png" alt="" width={408} height={480} />
          </span>
        : <BerripopMascot size={96} mood="happy" label="Berripop" />}
      <span>berripop</span>
      <span className="sr-only">{label}</span>
    </div>
  );
}
