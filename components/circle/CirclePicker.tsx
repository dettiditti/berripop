"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Plus } from "lucide-react";
import { kindIcon } from "@/lib/circle/details";
import type { View } from "@/lib/domain/view";
import { useI18n } from "@/lib/i18n/client";
import { switchCircleAction } from "@/lib/server/actions";
import type { Run } from "../screens/types";
import { useCircleNews } from "./useCircleNews";

/**
 * "Válassz kört:" for members of two or more circles; nothing for everyone
 * else. The dot says another circle has an unread answer.
 */
export default function CirclePicker({ view, run, onNew, small = false }: { view: View; run: Run; onNew: () => void; /** A quiet line with a small pill (Ma, Együtt) instead of a full-width field. */ small?: boolean }) {
  const { d } = useI18n();
  const c = d.circlePicker;
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const news = useCircleNews(view);
  const circles = view.snapshot.circles;
  const current = circles.find(x => x.id === view.circle?.id);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); button.current?.focus(); } };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", key); };
  }, [open]);

  if (circles.length < 2 || !current) return null;
  const hasNews = (id: string) => news.some(n => n.circleId === id);
  const elsewhere = circles.some(x => x.id !== current.id && hasNews(x.id));

  async function pick(id: string) {
    setOpen(false);
    button.current?.focus();
    if (id === current?.id) return;
    setBusy(true);
    await run(switchCircleAction(id));
    setBusy(false);
  }

  return (
    <div className={`circle-picker ${small ? "circle-picker--small" : ""}`}>
      <span className="circle-picker-label" id="circle-picker-label">{small ? c.labelSmall : c.label}</span>
      <div className="circle-picker-box" ref={box}>
        <button ref={button} type="button" id="circle-picker-button" className="circle-picker-button" aria-expanded={open} aria-controls="circle-picker-menu" aria-labelledby="circle-picker-label circle-picker-button" disabled={busy} aria-busy={busy} onClick={() => setOpen(o => !o)}>
          <span aria-hidden>{kindIcon(current.kind)}</span>
          <strong>{current.name}</strong>
          {elsewhere && <i className="circle-picker-dot" role="img" aria-label={c.newsElsewhere} />}
          <ChevronDown size={20} aria-hidden />
        </button>
        {open && (
          <ul className="circle-picker-menu" id="circle-picker-menu">
            {circles.map(x => (
              <li key={x.id}>
                <button type="button" aria-current={x.id === current.id || undefined} onClick={() => void pick(x.id)}>
                  <span aria-hidden>{kindIcon(x.kind)}</span>
                  <span className="circle-picker-name"><strong>{x.name}</strong><small>{x.others?.filter(Boolean).join(", ") || c.alone}</small></span>
                  {hasNews(x.id) && <span className="circle-picker-new">{c.news}</span>}
                  {x.id === current.id && <Check size={20} aria-hidden />}
                </button>
              </li>
            ))}
            <li className="circle-picker-add"><button type="button" onClick={() => { setOpen(false); onNew(); }}><Plus size={20} aria-hidden /> {c.add}</button></li>
          </ul>
        )}
      </div>
    </div>
  );
}
