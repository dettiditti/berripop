"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import "./day-scroll.css";

/*
 * The landing page's "A day with Berri" moments, played by scrolling: the sky
 * goes from sunrise through day and dusk to a starry night, the sun crosses
 * it and the moon rises, while the phone shows each moment's screen in turn.
 * The sky is drawn with CSS only (no images). The scroll position is written
 * to CSS variables on every frame; React only hears which moment is current.
 * With reduced motion the moments are shown as the plain list instead.
 */

type Moment = { time: string; title: string; body: string };
type Props = { moments: Moment[]; mocks: ReactNode[]; list: ReactNode };

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
/** 1 at `at`, fading to 0 one step either side. */
const near = (t: number, at: number) => clamp(1 - Math.abs(t - at));

export default function DayScroll({ moments, mocks, list }: Props) {
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [still, setStill] = useState(false);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setStill(reduce.matches);
    sync();
    reduce.addEventListener("change", sync);
    return () => reduce.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (still) return;
    const el = track.current;
    const st = stage.current;
    if (!el || !st) return;
    const last = moments.length - 1;
    let raf = 0;

    const paint = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const run = r.height - window.innerHeight;
      const p = run > 0 ? clamp(-r.top / run) : 0;
      // t runs 0 → last across the scroll, with a short hold at both ends.
      const t = clamp((p - 0.06) / 0.88) * last;
      const s = st.style;
      s.setProperty("--p", p.toFixed(4));
      // The four skies: morning, day, dusk ("when it's hard"), night.
      [0, 1, 2, 3].forEach(i => s.setProperty(`--sky${i}`, near(t, (i * last) / 3).toFixed(3)));
      // The sun rises bottom-left, peaks at midday and sets bottom-right before dusk ends.
      const sun = clamp(t / (last * 0.8));
      s.setProperty("--sun-x", `${(8 + sun * 84).toFixed(2)}%`);
      s.setProperty("--sun-y", `${(64 - Math.sin(sun * Math.PI) * 50).toFixed(2)}%`);
      s.setProperty("--sun-o", clamp(1.25 - sun * 1.25).toFixed(3));
      const night = clamp((t - last * 0.72) / (last * 0.28));
      s.setProperty("--night", night.toFixed(3));
      setActive(Math.round(t));
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(paint); };

    paint();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [still, moments.length]);

  if (still) return <>{list}</>;

  return (
    <div className="lp-dayscroll" ref={track} style={{ height: `${moments.length * 85 + 60}vh` }}>
      <div className="lp-dayscroll-sticky" ref={stage}>
        <div className="lp-sky" aria-hidden>
          <i className="lp-sky-layer is-morning" />
          <i className="lp-sky-layer is-day" />
          <i className="lp-sky-layer is-dusk" />
          <i className="lp-sky-layer is-night" />
          <i className="lp-sky-stars" />
          <i className="lp-sky-sun" />
          <i className="lp-sky-moon" />
          <i className="lp-sky-hill" />
        </div>
        <div className="lp-container lp-dayscroll-stage">
          <div className="lp-dayscroll-copy">
            <ol className="lp-dayscroll-dots" aria-hidden>
              {moments.map((m, i) => <li key={m.time} className={i === active ? "is-on" : i < active ? "is-done" : ""}>{m.time}</li>)}
            </ol>
            <div className="lp-dayscroll-text">
              {moments.map((m, i) => (
                <div key={m.time} className={i === active ? "is-on" : ""} aria-hidden={i !== active}>
                  <span className="lp2-day-time">{m.time}</span>
                  <h3>{m.title}</h3>
                  <p>{m.body}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="lp-dayscroll-device" aria-hidden>
            {mocks.map((mock, i) => <div key={i} className={`lp-dayscroll-screen${i === active ? " is-on" : ""}`}>{mock}</div>)}
          </div>
        </div>
      </div>
    </div>
  );
}
