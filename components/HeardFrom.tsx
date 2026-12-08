"use client";

import { useEffect, useState } from "react";
import { SOURCES, type Source } from "@/lib/attribution";
import { useI18n } from "@/lib/i18n/client";
import { heardFromAction, heardFromAskAction } from "@/lib/server/actions";
import BerripopMascot from "./berripop/BerripopMascot";

/**
 * "Honnan hallottál rólunk?" on Today, in a new account's first days, once.
 * One tap (or "rather not say") and it is gone for good; only the answer's
 * name is kept (lib/server/attribution.ts).
 */
export default function HeardFrom({ notify }: { notify: (m: string) => void }) {
  const { d } = useI18n();
  const h = d.heardFrom;
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    heardFromAskAction().then(a => { if (live) setAsk(a); }).catch(() => {});
    return () => { live = false; };
  }, []);

  async function answer(a: Source | "skipped") {
    setBusy(true);
    try {
      await heardFromAction(a);
    } catch {
      // Not asked again in this visit either way.
    }
    setAsk(false);
    if (a !== "skipped") notify(h.thanks);
  }

  if (!ask) return null;
  return (
    <section className="card heard-from" aria-labelledby="heard-from-title">
      <div className="heard-from-head">
        <BerripopMascot size={44} mood="curious" motion="none" />
        <div>
          <span className="eyebrow">{h.title}</span>
          <strong id="heard-from-title">{h.question}</strong>
        </div>
      </div>
      <div className="chip-row">
        {SOURCES.map(s => <button key={s} type="button" className="heard-from-chip" disabled={busy} onClick={() => void answer(s)}>{h.options[s]}</button>)}
      </div>
      <small className="muted">{h.privacy}</small>
      <button type="button" className="btn btn--text btn--inline" disabled={busy} onClick={() => void answer("skipped")}>{h.skip}</button>
    </section>
  );
}
