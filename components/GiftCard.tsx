"use client";

import { Gift } from "lucide-react";
import type { AccountDTO } from "@/lib/domain/types";
import { useI18n } from "@/lib/i18n/client";
import { useNotes } from "./notes/NotesLayer";

/** On Today while the couple gift runs: what it is, until when, and one thing to try with it. */
export default function GiftCard({ account }: { account: AccountDTO }) {
  const { d, t, date } = useI18n();
  const notes = useNotes();
  const until = account.entitlements.gift;
  if (!until) return null;
  return (
    <section className="card stack-sm gift-card" aria-labelledby="gift-title">
      <h2 id="gift-title"><Gift size={20} aria-hidden /> {d.partnerInvite.giftTitle}</h2>
      <p className="muted">{t(d.partnerInvite.giftBody, { date: date(until.slice(0, 10), "long") })}</p>
      {notes.canSend && <button type="button" className="btn btn--primary btn--sm" onClick={() => notes.openComposer()}>💌 {d.notes.sendCta}</button>}
    </section>
  );
}
