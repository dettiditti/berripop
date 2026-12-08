"use client";

import { useEffect, useState } from "react";
import { ArrowRight, HeartHandshake } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { readMini } from "@/lib/relationship/miniTest";
import { BerriStill } from "../berripop/BerriVideo";

/**
 * On Today, for a member who began with the website mini test (/teszt) in this
 * browser: carry on with the full attachment test, six answers already in.
 * Gone once the full test is saved (the answers are then cleared).
 */
export default function MiniTestContinue({ onOpen }: { onOpen: () => void }) {
  const { d } = useI18n();
  const m = d.miniTest;
  const [show, setShow] = useState(false);
  useEffect(() => setShow(!!readMini()), []);
  if (!show) return null;
  return (
    <section className="card rel-home-card" aria-labelledby="mini-continue-title">
      <div className="rel-home-card-copy">
        <span className="eyebrow"><HeartHandshake size={13} /> {m.continueEyebrow}</span>
        <h2 id="mini-continue-title">{m.continueTitle}</h2>
        <p className="muted">{m.continueBody}</p>
        <button type="button" className="btn btn--primary btn--sm" onClick={onOpen}>{m.continueCta} <ArrowRight size={16} /></button>
      </div>
      <BerriStill pose="wonder" className="rel-home-card-berri" />
    </section>
  );
}
