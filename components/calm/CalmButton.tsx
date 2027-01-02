"use client";

import { useState } from "react";
import { Wind } from "lucide-react";
import { CALM_COPY } from "@/lib/calm";
import { HOME_COPY } from "@/lib/homeLayout";
import { useI18n } from "@/lib/i18n/client";
import { BerriStill } from "../berripop/BerriVideo";
import CalmSheet, { type CalmFrom } from "./CalmSheet";

/**
 * The way into "Nyugodj meg Berrivel": a card on Today next to Berri, or a
 * gentle offer after a hard check-in ("offer"), or the picture card on Today.
 */
export default function CalmButton({ from, offer = false, picture = false }: { from: CalmFrom; offer?: boolean; picture?: boolean }) {
  const { locale } = useI18n();
  const c = CALM_COPY[locale];
  const h = HOME_COPY[locale === "en" ? "en" : "hu"];
  const [open, setOpen] = useState(false);
  return (
    <>
      {picture ? (
        <button type="button" className="self-test self-test--calm lift" onClick={() => setOpen(true)}>
          <strong>{h.calm}</strong><small>{h.calmSub}</small>
          <BerriStill pose="calm" className="self-berri" />
        </button>
      ) : offer ? (
        <button type="button" className="btn btn--ghost btn--block calm-offer" onClick={() => setOpen(true)}><Wind size={16} aria-hidden /> {c.offer}</button>
      ) : (
        <button type="button" className="card calm-entry lift" onClick={() => setOpen(true)}>
          <span className="calm-entry-icon" aria-hidden><Wind size={20} /></span>
          <span className="calm-entry-text"><strong>{c.open}</strong><small className="muted">{c.openHint}</small></span>
        </button>
      )}
      {open && <CalmSheet from={from} onClose={() => setOpen(false)} />}
    </>
  );
}
