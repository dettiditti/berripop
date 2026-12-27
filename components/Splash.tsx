"use client";

import { winterLookActive } from "@/lib/advent";
import { circleToday } from "@/lib/domain/rules";

/** The waving Berri of the loading screens, the same as on the app's own launch screen. */
export function SplashBerri() {
  // eslint-disable-next-line @next/next/no-img-element -- small transparent still, shown before anything else
  return <img className="splash-berri" src="/berri/berri-wave.webp" alt="Berripop" width={480} height={536} />;
}

/** From late November to the end of December Berri waits in a winter hat and scarf. */
export default function Splash({ label }: { label: string }) {
  const xmas = winterLookActive(circleToday());
  return (
    <div className="splash" aria-busy="true">
      {xmas
        // eslint-disable-next-line @next/next/no-img-element -- transparent still, shown before anything else
        ? <img className="splash-berri-xmas" src="/berri/berri-xmas-still.webp" alt="Berripop" width={611} height={720} />
        : <SplashBerri />}
      <span>berripop</span>
      <span className="sr-only">{label}</span>
    </div>
  );
}
