"use client";

import { useEffect, useState } from "react";
import { CalendarHeart } from "lucide-react";
import { CIRCLE_KINDS, MAX_KIND_LABEL } from "@/lib/circle/details";
import { sharedCounter } from "@/lib/device/counterWidget";
import type { AccountDTO, CircleDTO } from "@/lib/domain/types";
import { useI18n } from "@/lib/i18n/client";
import { hasCounterWidget } from "@/lib/nativeBridge";
import { setCircleDetailsAction } from "@/lib/server/actions";
import type { Run } from "../screens/types";
import Counters from "./Counters";

/** Közös út: what the circle counts together, and what its members are to each other (the ideas follow it). Shared by the circle. */
export default function TogetherCard({ circle, account, today, run, notify }: { circle: CircleDTO; account: AccountDTO; today: string; run: Run; notify: (m: string) => void }) {
  const { d } = useI18n();
  const c = d.together;
  const details = circle.details;
  // "Egyéb": opened here first, saved together with what they write.
  const [other, setOther] = useState(details?.kind === "other");
  const [label, setLabel] = useState(details?.label ?? "");
  const [busy, setBusy] = useState(false);
  const [widget, setWidget] = useState(false);
  useEffect(() => setWidget(hasCounterWidget()), []);
  useEffect(() => { setOther(details?.kind === "other"); setLabel(details?.label ?? ""); }, [details?.kind, details?.label]);
  if (!details) return null;
  const kind = other ? "other" : details.kind === "other" ? null : details.kind;

  async function save(patch: Parameters<typeof setCircleDetailsAction>[1]) {
    setBusy(true);
    const r = await run(setCircleDetailsAction(circle.id, patch));
    setBusy(false);
    return !!r;
  }
  const saveKind = async (patch: { kind: string; label?: string }) => { if (await save(patch)) notify(d.counters.saved); };

  return (
    <section className="card stack-sm counters-card" aria-labelledby="together-title">
      <h2 id="together-title"><CalendarHeart size={20} aria-hidden /> {c.title}</h2>
      <p className="muted">{c.body}</p>
      <Counters id="together" dates={details.dates} fixed={sharedCounter(circle)} ideas={c.ideas[kind ?? "other"]} removeQuestion={c.removeConfirm} account={account} today={today} notify={notify} onSave={save} />
      {widget && <p className="muted">{c.widgetHint}</p>}

      <h3 id="together-kind">{c.kindTitle}</h3>
      <div className="chip-row" role="radiogroup" aria-labelledby="together-kind">
        {CIRCLE_KINDS.map(k => (
          <button key={k} type="button" role="radio" aria-checked={kind === k} disabled={busy} className={`chip ${kind === k ? "is-active" : ""}`}
            onClick={() => { if (k === "other") return setOther(true); setOther(false); if (details.kind !== k) void saveKind({ kind: k }); }}>{c.kinds[k]}</button>
        ))}
      </div>
      {other && (
        <>
          <label className="field-label" htmlFor="together-label">{c.otherLabel}</label>
          <div className="own-word-row">
            <input id="together-label" className="input" value={label} maxLength={MAX_KIND_LABEL} placeholder={c.otherPlaceholder} onChange={e => setLabel(e.target.value)} />
            <button type="button" className="btn btn--ghost btn--sm" disabled={busy || !label.trim() || (details.kind === "other" && label.trim() === (details.label ?? ""))} onClick={() => void saveKind({ kind: "other", label })}>{c.save}</button>
          </div>
        </>
      )}
    </section>
  );
}
