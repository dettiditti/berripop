"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { ArrowRight, ChevronDown } from "lucide-react";

type Face = { icon: ReactNode; tone?: "coral" | "mint" | "sun" | "sky" | "grey"; title: string; sub?: ReactNode; tag?: ReactNode };

function FaceOf({ icon, tone, title, sub, tag }: Face) {
  return (
    <>
      <span className={`self-row-icon ${tone ? `row-tone-${tone}` : ""}`} aria-hidden>{icon}</span>
      <span><strong>{title}</strong>{sub && <small className="muted">{sub}</small>}</span>
      {tag}
    </>
  );
}

/**
 * One row that opens its card in place. A card that has nothing to show here
 * (e.g. the phone's lock on the website) hides its row too, in CSS. `lazy`:
 * the card is only built once opened, for the ones that load or count
 * something when shown.
 */
export default function Fold({ id, lazy = false, open = false, children, ...face }: Face & { id?: string; lazy?: boolean; open?: boolean; children: ReactNode }) {
  const [seen, setSeen] = useState(open || !lazy);
  return (
    <details id={id} className="fold" open={open} onToggle={e => { if (e.currentTarget.open) setSeen(true); }}>
      <summary className="self-row"><FaceOf {...face} /><ChevronDown size={18} aria-hidden /></summary>
      <div className={`fold-body ${lazy ? "" : "fold-body--live"}`}>{seen && children}</div>
    </details>
  );
}

/** A row of the same look that goes somewhere or opens a sheet. */
export function RowButton({ onClick, ...face }: Face & { onClick: () => void }) {
  return <button type="button" className="self-row" onClick={onClick}><FaceOf {...face} /><ArrowRight size={17} aria-hidden /></button>;
}

export function RowLink({ href, ...face }: Face & { href: string }) {
  return <Link className="self-row" href={href}><FaceOf {...face} /><ArrowRight size={17} aria-hidden /></Link>;
}

/** A titled group of rows. */
export function RowGroup({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section className="stack-sm row-group" aria-labelledby={id}>
      <h2 id={id} className="self-title">{title}</h2>
      <div className="card card--tight self-rows">{children}</div>
    </section>
  );
}
