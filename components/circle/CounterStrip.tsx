"use client";

import { ArrowRight, CalendarHeart, Plus } from "lucide-react";
import type { CounterDate } from "@/lib/circle/details";
import { counterWords, stripCounters } from "@/lib/device/counterWidget";
import type { CircleDTO } from "@/lib/domain/types";
import { useI18n } from "@/lib/i18n/client";
import { TOGETHER_COPY } from "@/lib/togetherScreen";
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
  const { d, num, locale } = useI18n();
  const g = TOGETHER_COPY[locale === "en" ? "en" : "hu"];
  const [choice] = useCounterChoice();
  const list = stripCounters(circle, own ?? [], choice.pick);
  if (!list.length) return onAdd ? (
    <button type="button" className="counter-strip-add" onClick={onAdd}><CalendarHeart size={20} aria-hidden /> <span>{g.countersSub}</span> <Plus size={18} aria-hidden /></button>
  ) : null;
  return (
    <ul className={`counter-strip ${list.length > 1 ? "counter-strip--many" : ""}`} aria-label={d.counters.title}>
      {list.map(x => {
        const w = counterWords(x, today, d.counters);
        return (
          <li key={x.id}>
            <button type="button" onClick={() => onOpen(!!own?.some(o => o.id === x.id))}>
              <strong className="tabular">{w.n === null ? d.counters.today : num(w.n)}</strong>
              <span>{w.unit && <small>{w.unit}</small>}<b>{x.title}</b></span>
              <ArrowRight size={17} aria-hidden />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
