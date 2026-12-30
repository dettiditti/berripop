"use client";

import { useEffect, useState } from "react";
import { CIRCLE_KINDS, type CircleKind } from "@/lib/circle/details";
import type { CircleDTO } from "@/lib/domain/types";
import { useI18n } from "@/lib/i18n/client";
import { setCircleDetailsAction, trackAction } from "@/lib/server/actions";
import BerripopMascot from "../berripop/BerripopMascot";
import type { Run } from "../screens/types";

const keptKey = (circleId: string) => `berripop:kind-kept:${circleId}`;

/**
 * "Kik vagytok egymásnak?" on Today, only in a shared circle that has not said it
 * yet. One member's tap answers it for everyone; "Maradhat így is" hides it on
 * this device, and the circle keeps its general questions.
 */
export default function CircleKindAsk({ circle, run, notify }: { circle: CircleDTO; run: Run; notify: (m: string) => void }) {
  const { d } = useI18n();
  const c = d.together;
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const missing = !!circle.details && !circle.details.kind && circle.members.length > 1;

  // Read after mounting, so the server render and the first paint agree.
  useEffect(() => {
    let kept = false;
    try { kept = window.localStorage.getItem(keptKey(circle.id)) === "1"; } catch { /* private mode */ }
    setShow(!kept);
  }, [circle.id]);

  if (!missing || !show) return null;

  async function pick(kind: CircleKind) {
    setBusy(true);
    const r = await run(setCircleDetailsAction(circle.id, { kind }));
    setBusy(false);
    if (r) notify(kind === "other" ? c.ask.thanksOther : c.ask.thanks);
  }
  function keep() {
    try { window.localStorage.setItem(keptKey(circle.id), "1"); } catch { /* asked again next time */ }
    void trackAction("circle_kind_kept").catch(() => {});
    setShow(false);
  }

  return (
    <section className="card heard-from" aria-labelledby="kind-ask-title">
      <div className="heard-from-head">
        <BerripopMascot size={44} mood="curious" motion="none" />
        <strong id="kind-ask-title">{c.ask.title}</strong>
      </div>
      <p>{c.ask.body}</p>
      <div className="chip-row">
        {CIRCLE_KINDS.map(k => <button key={k} type="button" className="heard-from-chip" disabled={busy} onClick={() => void pick(k)}>{c.kinds[k]}</button>)}
      </div>
      <small className="muted">{c.ask.note}</small>
      <button type="button" className="btn btn--text btn--inline" disabled={busy} onClick={keep}>{c.ask.keep}</button>
    </section>
  );
}
