"use client";

import { useState } from "react";
import { Wind } from "lucide-react";
import { CALM_COPY } from "@/lib/calm";
import { useI18n } from "@/lib/i18n/client";
import CalmSheet, { type CalmFrom } from "./CalmSheet";

/**
 * The way into "Nyugodj meg Berrivel": a card on Today next to Berri, or a
 * gentle offer after a hard check-in ("offer"), or a tile among the tools on Today.
 */
export default function CalmButton({ from, offer = false, tile = false }: { from: CalmFrom; offer?: boolean; tile?: boolean }) {
  const { locale } = useI18n();
  const c = CALM_COPY[locale];
  const [open, setOpen] = useState(false);
  return (
    <>
      {tile ? (
        <button type="button" className="card home-tool lift" onClick={() => setOpen(true)}><Wind size={20} aria-hidden /> {c.tile}</button>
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
