"use client";

import { CalendarHeart, Plus } from "lucide-react";
import { dayDiff, type CounterDate } from "@/lib/circle/details";
import { berriSpot, nextRound, pathLine, pathY, SCENE_COPY } from "@/lib/counterScene";
import { counterWords, stripCounters, type Counter } from "@/lib/device/counterWidget";
import type { CircleDTO } from "@/lib/domain/types";
import { useI18n } from "@/lib/i18n/client";
import { TOGETHER_COPY } from "@/lib/togetherScreen";
import { BerriStill } from "../berripop/BerriVideo";
import BerripopMascot from "../berripop/BerripopMascot";
import { useCounterChoice } from "./useCounterChoice";

/**
 * What Berri counts, in plain sight at the top of Ma and Együtt: the one
 * picked for the phone's widget first, more to the side. Tapping one opens
 * where it is edited. Without any, only `onAdd` offers to start one.
 */
export default function CounterStrip({ circle, own, today, onOpen, onAdd }: {
  circle: CircleDTO | null; own?: CounterDate[]; today: string;
  /** `mine`: the member's own (Profil), otherwise the circle's (Együtt). */
  onOpen: (mine: boolean) => void;
  onAdd?: () => void;
}) {
  const { d, locale } = useI18n();
  const g = TOGETHER_COPY[locale === "en" ? "en" : "hu"];
  const [choice] = useCounterChoice();
  const list = stripCounters(circle, own ?? [], choice.pick);
  if (!list.length) return onAdd ? (
    <button type="button" className="counter-strip-add" onClick={onAdd}><CalendarHeart size={20} aria-hidden /> <span>{g.countersSub}</span> <Plus size={18} aria-hidden /></button>
  ) : null;
  return (
    <ul className={`counter-strip ${list.length > 1 ? "counter-strip--many" : ""}`} aria-label={d.counters.title}>
      {list.map(x => {
        const mine = !!own?.some(o => o.id === x.id);
        return <li key={x.id}><CounterScene counter={x} today={today} pair={!mine} onOpen={() => onOpen(mine)} /></li>;
      })}
    </ul>
  );
}

/**
 * One counter as a small landscape. A day to come: Berri walks the path to the
 * heart, closer every day. A day gone by: Berri (or the two of them) on the
 * hill, with the next round day. The day itself: a party.
 */
function CounterScene({ counter, today, pair, onOpen }: { counter: Counter; today: string; pair: boolean; onOpen: () => void }) {
  const { d, num, locale } = useI18n();
  const c = SCENE_COPY[locale === "en" ? "en" : "hu"];
  const w = counterWords(counter, today, d.counters);
  const ago = dayDiff(counter.date, today);
  const ahead = ago < 0;
  const at = ahead ? berriSpot(-ago) : ago === 0 ? 0.8 : 0.72;
  const round = ago > 0 ? nextRound(counter.date, today) : null;
  const note = ago === 0 ? c.here : ahead ? (ago >= -3 ? c.soon : null) : round && c.next(round.left, round.unit, round.n);
  const spot = (x: number) => ({ left: `${x * 100}%`, bottom: `${pathY(x) * 100}%` });
  return (
    <button type="button" className={`counter-scene ${ahead ? "is-ahead" : ago === 0 ? "is-today" : "is-past"}`} onClick={onOpen}>
      <span className="counter-sky" aria-hidden>{STARS.map(([x, y, r], i) => <i key={i} style={{ left: `${x}%`, top: `${y}%`, width: r, height: r, animationDelay: `${i * 0.37}s` }} />)}</span>
      <span className="counter-ground" aria-hidden>
        <span className="counter-orb" />
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          <path className="counter-hill--back" d="M0 52 C18 22 34 30 52 50 S82 62 100 26 V100 H0 Z" />
          <path className="counter-hill" d={`${pathLine(0, 1)} L100 100 L0 100 Z`} />
          <path className="counter-path" d={pathLine(0.05, 0.9)} />
          {ahead && <path className="counter-path is-lit" d={pathLine(0.05, at)} />}
        </svg>
        {ahead && <svg className="counter-goal" style={spot(0.89)} viewBox="0 0 40 60"><path d="M20 26 V58" /><path d="M20 30 C4 20 4 4 13 4 C17 4 19 7 20 10 C21 7 23 4 27 4 C36 4 36 20 20 30 Z" /></svg>}
        <span className="counter-berri" style={spot(at)}>
          {ago > 0 && pair ? <BerripopMascot pair mood="happy" size={62} /> : <BerriStill pose={ago === 0 ? "celebrate" : ahead && ago < -3 ? "hi" : "joy"} />}
        </span>
      </span>
      <span className="counter-words">
        <span className="counter-number"><strong className="tabular">{w.n === null ? d.counters.today : num(w.n)}</strong>{w.unit && <small>{w.unit}</small>}</span>
        <b>{counter.title}</b>
      </span>
      {note && <span className="counter-note">{note}</span>}
    </button>
  );
}

/** Stars by night, drifting sparkles by day: left %, top %, size. */
const STARS: [number, number, number][] = [[46, 12, 4], [58, 26, 3], [70, 9, 5], [80, 30, 3], [90, 16, 4], [64, 44, 3], [95, 40, 3], [38, 34, 3]];
