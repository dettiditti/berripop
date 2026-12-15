"use client";

import { Check } from "lucide-react";
import { useSyncExternalStore } from "react";
import { growthLive, stageScene } from "@/lib/berriGrowth";
import { useI18n } from "@/lib/i18n/client";
import { SCENES, type SceneId, type World } from "@/lib/world";
import WorldScene from "./WorldScene";

/** A grown little world, so each card shows what the backdrop becomes. */
const preview = (scene: SceneId): World => ({
  plants: [2, 1, 2, 0, 2, 1],
  regions: { meadow: true, pond: true, isles: true },
  decorations: { lantern: false, bubbles: false, kite: false, chimes: false, bridge: false, signpost: false, arch: false },
  companions: { nubi: false, zing: false, kobi: false },
  glows: 0,
  grewToday: false,
  themesExplored: 0,
  scene,
  items: {},
});

const noSubscribe = () => () => {};
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Three tappable backdrop cards (meadow, city, exotic) for the start flow and Settings.
 * With `seed` (Berri is still a seed, lib/berriGrowth) each card shows the seed asleep
 * in that backdrop, side by side, and the chosen one breathes.
 */
export default function ScenePicker({ value, onPick, labelledBy, seed = false }: { value?: SceneId; onPick: (scene: SceneId) => void; labelledBy?: string; seed?: boolean }) {
  const { d } = useI18n();
  const w = d.worldScene;
  const still = useSyncExternalStore(noSubscribe, reducedMotion, () => true);
  if (seed && growthLive()) {
    return (
      <div className="scene-picker scene-picker--seed" role="radiogroup" aria-labelledby={labelledBy}>
        {SCENES.map(s => {
          const on = value === s;
          const clip = stageScene("seed", "sleepy", s)!;
          return (
            <button key={s} type="button" role="radio" aria-checked={on} className={`scene-option ${on ? "is-selected" : ""}`} onClick={() => onPick(s)}>
              <span className="scene-option-seed">
                {on && !still ? (
                  <video src={clip.video} poster={clip.poster} muted playsInline autoPlay loop preload="auto" disablePictureInPicture aria-hidden />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element -- the backdrop's seed still, public/berri/stage
                  <img src={clip.poster} alt="" />
                )}
              </span>
              <span className="scene-option-name">
                {on && <Check size={16} strokeWidth={3} aria-hidden />} {w.names[s]}
              </span>
            </button>
          );
        })}
      </div>
    );
  }
  return (
    <div className="scene-picker" role="radiogroup" aria-labelledby={labelledBy}>
      {SCENES.map(s => {
        const on = value === s;
        return (
          <button key={s} type="button" role="radio" aria-checked={on} className={`scene-option ${on ? "is-selected" : ""}`} onClick={() => onPick(s)}>
            <WorldScene world={preview(s)} label={w.names[s]} compact />
            <span className="scene-option-name">
              {on && <Check size={16} strokeWidth={3} aria-hidden />} {w.names[s]}
            </span>
          </button>
        );
      })}
    </div>
  );
}
