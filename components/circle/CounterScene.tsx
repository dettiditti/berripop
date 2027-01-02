"use client";

import { dayDiff } from "@/lib/circle/details";
import { lookOf, type CounterBg } from "@/lib/circle/look";
import { berriSpot, nextRound, pathLine, pathY, SCENE_COPY } from "@/lib/counterScene";
import { counterWords, type Counter } from "@/lib/device/counterWidget";
import { useI18n } from "@/lib/i18n/client";
import { BerriStill } from "../berripop/BerriVideo";
import BerripopMascot from "../berripop/BerripopMascot";

/**
 * One counter, a quiet picture: one hill and Berri. A day to come: Berri walks to the
 * heart, closer every day. A day gone by: Berri (or the two of them) on the
 * hill, with the next round day. The day itself: a party. The background and
 * the Berri can be the member's choice (lib/circle/look).
 */
export default function CounterScene({ counter, today, pair, onOpen }: { counter: Counter; today: string; pair: boolean; /** Without it the card is only a picture. */ onOpen?: () => void }) {
  const { d, num, locale } = useI18n();
  const c = SCENE_COPY[locale === "en" ? "en" : "hu"];
  const w = counterWords(counter, today, d.counters);
  const ago = dayDiff(counter.date, today);
  const ahead = ago < 0;
  const at = ahead ? berriSpot(-ago) : ago === 0 ? 0.82 : 0.76;
  const round = ago > 0 ? nextRound(counter.date, today) : null;
  const note = ago === 0 ? c.here : ahead ? (ago >= -3 ? c.soon : null) : round && c.next(round.left, round.unit, round.n);
  const { bg, berri } = lookOf(counter);
  // The day itself is always a party; otherwise the chosen Berri, or the one that fits the day.
  const who = ago === 0 ? "celebrate" : berri !== "auto" ? berri : ago > 0 ? (pair ? "pair" : "joy") : ago < -3 ? "hi" : "joy";
  const Card = onOpen ? "button" : "div";
  const spot = (x: number) => ({ left: `${x * 100}%`, bottom: `${pathY(x) * 100}%` });
  return (
    <Card {...(onOpen ? { type: "button" as const, onClick: onOpen } : {})} className={`counter-scene counter-bg--${bg} ${ahead ? "is-ahead" : ago === 0 ? "is-today" : "is-past"}`}>
      <CounterSky bg={bg} />
      <span className="counter-ground" aria-hidden>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          <path className="counter-hill" d={`${pathLine(0, 1)} L100 100 L0 100 Z`} />
          {ahead && <path className="counter-path" d={pathLine(0, at)} />}
        </svg>
        {ahead && <svg className="counter-goal" style={spot(0.9)} viewBox="0 0 40 34"><path d={HEART} /></svg>}
        <span className="counter-berri" style={spot(at)}>
          {who === "pair" ? <BerripopMascot pair mood="happy" size={ahead ? 46 : 62} /> : <BerriStill pose={who} />}
        </span>
      </span>
      <span className="counter-words">
        <span className="counter-number"><strong className="tabular">{w.n === null ? d.counters.today : num(w.n)}</strong>{w.unit && <small>{w.unit}</small>}</span>
        <b>{counter.title}</b>
        {note && <span className="counter-note">{note}</span>}
      </span>
    </Card>
  );
}

/** One quiet sign of the chosen background: a sun, a moon, clouds, flowers or hearts. */
function CounterSky({ bg }: { bg: CounterBg }) {
  if (bg === "lavender") return null;
  return (
    <svg className="counter-sky" viewBox="0 0 120 80" aria-hidden>
      {bg === "sunrise" && <circle cx="82" cy="38" r="20" />}
      {bg === "night" && <><path d="M90 14 a17 17 0 1 0 14 26 a14 14 0 0 1 -14 -26 Z" /><circle cx="52" cy="20" r="1.6" /><circle cx="64" cy="44" r="1.2" /><circle cx="38" cy="40" r="1.1" /></>}
      {bg === "sky" && <><path d="M66 30 h30 a8 8 0 0 0 -3 -15 a11 11 0 0 0 -20 -2 a9 9 0 0 0 -7 17 Z" /><path d="M30 50 h20 a5.5 5.5 0 0 0 -2 -10 a7.5 7.5 0 0 0 -13 -1 a6 6 0 0 0 -5 11 Z" /></>}
      {bg === "rose" && <><path d={HEART} transform="translate(78 12) scale(0.62)" /><path d={HEART} transform="translate(56 34) scale(0.34)" /></>}
      {bg === "meadow" && [[62, 22, 1], [88, 14, 1.3], [98, 42, 0.9]].map(([x, y, k]) => <g key={x} transform={`translate(${x} ${y}) scale(${k})`}>{[0, 72, 144, 216, 288].map(a => <circle key={a} cx="0" cy="-5" r="3.6" transform={`rotate(${a})`} />)}<circle r="2.8" className="counter-sky-eye" /></g>)}
    </svg>
  );
}

const HEART = "M20 32 C2 21 2 3 12 3 C16 3 19 6 20 9 C21 6 24 3 28 3 C38 3 38 21 20 32 Z";
