"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { Lock } from "lucide-react";
import { COUNTER_BERRIS, COUNTER_BGS, LOOK_COPY, lookOf, sameLook, type CounterLook } from "@/lib/circle/look";
import type { Counter } from "@/lib/device/counterWidget";
import { useI18n } from "@/lib/i18n/client";
import BerripopMascot from "../berripop/BerripopMascot";
import { BerriStill } from "../berripop/BerriVideo";
import { Sheet } from "../Modals";
import CounterScene from "./CounterScene";

/** The counter's background and Berri, tried on the card itself. Saving is Premium: others get the offer instead. */
export default function CounterLookSheet({ counter, today, shared, premium, onSave, onUpgrade, onClose }: {
  counter: Counter; today: string; /** A circle's counter: everyone there sees the look. */ shared: boolean; premium: boolean;
  onSave: (look: CounterLook) => Promise<boolean>; onUpgrade: () => void; onClose: () => void;
}) {
  const { d, locale } = useI18n();
  const c = LOOK_COPY[locale === "en" ? "en" : "hu"];
  const now = lookOf(counter);
  const [look, setLook] = useState(now);
  const [busy, setBusy] = useState(false);

  // Outside the card it was opened from, so the sheet covers the whole screen.
  return createPortal(
    <Sheet title={c.title} kicker={counter.title ?? d.counters.title} onClose={onClose}>
      <div className="stack-sm look-sheet">
        <CounterScene counter={{ ...counter, look }} today={today} pair={shared} />
        <span className="field-label" id="look-bg">{c.bg}</span>
        <div className="look-bgs" role="radiogroup" aria-labelledby="look-bg">
          {COUNTER_BGS.map(bg => (
            <button key={bg} type="button" role="radio" aria-checked={look.bg === bg} className={`look-bg counter-bg--${bg}`} onClick={() => setLook({ ...look, bg })}><i aria-hidden /><small>{c.bgs[bg]}</small></button>
          ))}
        </div>
        <span className="field-label" id="look-berri">{c.berri}</span>
        <div className="look-berris" role="radiogroup" aria-labelledby="look-berri">
          {COUNTER_BERRIS.map(berri => (
            <button key={berri} type="button" role="radio" aria-checked={look.berri === berri} className="look-berri" onClick={() => setLook({ ...look, berri })}>
              {berri === "pair" ? <BerripopMascot pair mood="happy" motion="none" size={38} /> : <BerriStill pose={berri === "auto" ? "hi" : berri} />}
              <small>{c.berris[berri]}</small>
            </button>
          ))}
        </div>
        {premium ? (
          <button type="button" className="btn btn--primary btn--block" disabled={busy || sameLook(look, now)} onClick={async () => { setBusy(true); const ok = await onSave(look); setBusy(false); if (ok) onClose(); }}>{c.save}</button>
        ) : (
          <button type="button" className="btn btn--primary btn--block" onClick={onUpgrade}><Lock size={16} aria-hidden /> {d.counters.upgradeCta}</button>
        )}
        <p className="muted look-hint">{premium ? shared && c.shared : c.locked}</p>
      </div>
    </Sheet>,
    document.querySelector(".app") ?? document.body,
  );
}
