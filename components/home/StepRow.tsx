import type { ReactNode } from "react";
import { ArrowRight, Check } from "lucide-react";

/** One of the day's steps on Today: a dot on the dashed line, ticked when done. */
export function DayStep({ done, children, id }: { done: boolean; children: ReactNode; id?: string }) {
  return (
    <li id={id} className={`day-step ${done ? "is-done" : ""}`}>
      <span className="day-step-dot" aria-hidden>{done && <Check size={14} strokeWidth={4} />}</span>
      {children}
    </li>
  );
}

/** A step folded into one line; tapping it opens the full card in its place. */
export function StepRow({ icon, tone, title, sub, onOpen }: { icon: ReactNode; tone: string; title: string; sub: string; onOpen: () => void }) {
  return (
    <button type="button" className={`card step-row tone-${tone}`} aria-expanded={false} onClick={onOpen}>
      <span className="step-row-icon" aria-hidden>{icon}</span>
      <span className="step-row-text"><strong>{title}</strong><small className="muted">{sub}</small></span>
      <ArrowRight size={17} aria-hidden />
    </button>
  );
}
