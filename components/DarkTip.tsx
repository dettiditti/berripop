"use client";

import { useEffect, useRef } from "react";
import { useI18n } from "@/lib/i18n/client";
import { trackAction } from "@/lib/server/actions";
import { setThemePref } from "@/lib/theme";
import { poseSrc } from "./berripop/BerriVideo";

/**
 * Once per device on Today: the dark theme is here. "Try it" switches to dark
 * at once; the other button keeps (or brings back) light. Closes with a
 * button, a tap outside or Esc (nothing changes then).
 */
export default function DarkTip({ onDone }: { onDone: () => void }) {
  const { d } = useI18n();
  const w = d.darkTip;
  const dark = typeof document !== "undefined" && document.documentElement.getAttribute("data-theme") === "dark";
  const ctaRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    ctaRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onDone(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onDone]);

  const choose = (pref: "light" | "dark") => { setThemePref(pref); void trackAction("theme_chosen", pref).catch(() => {}); onDone(); };

  return (
    <div className="streak-welcome widget-tip dark-tip" role="dialog" aria-modal="true" aria-labelledby="dark-tip-title" onClick={e => { if (e.target === e.currentTarget) onDone(); }}>
      <div className="streak-welcome-rays" aria-hidden />
      <div className="streak-welcome-inner">
        {/* eslint-disable-next-line @next/next/no-img-element -- transparent still from public/berri/pose */}
        <img className="streak-welcome-berri" src={poseSrc("sleepy")} alt="" aria-hidden />
        <h2 className="widget-tip-title" id="dark-tip-title">🌙 {w.title}</h2>
        <p className="widget-tip-body">{w.body}</p>
        <button ref={ctaRef} type="button" className="btn btn--white btn--lg btn--block" onClick={() => choose("dark")}>{dark ? w.keepDark : w.tryIt}</button>
        <button type="button" className="widget-tip-later" onClick={() => choose("light")}>{dark ? w.toLight : w.stayLight}</button>
      </div>
    </div>
  );
}
