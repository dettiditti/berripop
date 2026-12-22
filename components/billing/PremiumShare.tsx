"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { HeartHandshake } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { premiumShareAction, setPremiumShareAction } from "@/lib/server/actions";
import type { ShareState } from "@/lib/server/share";
import { Confirm } from "../Modals";

const seenKey = (userId: string) => `berripop.shareNudge.${userId}`;

/**
 * One subscription for two: a paying member picks who has Premium with them.
 * In the subscription card it is always there; on Today (`nudgeFor`, the
 * member's id) only until someone is picked or the member says not now.
 */
export default function PremiumShare({ notify, nudgeFor, onInvite }: { notify: (m: string) => void; nudgeFor?: string; onInvite?: () => void }) {
  const [state, setState] = useState<ShareState | null>(null);
  const [hidden, setHidden] = useState(false);
  const { d } = useI18n();
  const c = d.billing.share;

  useEffect(() => {
    let live = true;
    premiumShareAction().then(s => {
      if (!live) return;
      try { if (nudgeFor && window.localStorage.getItem(seenKey(nudgeFor)) === "1") setHidden(true); } catch { /* shown */ }
      setState(s);
    }).catch(() => {});
    return () => { live = false; };
  }, [nudgeFor]);

  async function pick(partnerId: string | null, done: string) {
    const r = await setPremiumShareAction(partnerId).catch(() => null);
    if (!r?.ok) return notify(r?.error === "too_soon" ? c.tooSoon : c.failed);
    setState(r.state);
    notify(done);
  }

  function later() {
    try { if (nudgeFor) window.localStorage.setItem(seenKey(nudgeFor), "1"); } catch { /* comes back next time */ }
    setHidden(true);
  }

  if (!state || hidden || (nudgeFor && state.partner)) return null;
  return <PremiumShareView state={state} card={!!nudgeFor} onPick={pick} onInvite={onInvite} onLater={nudgeFor ? later : undefined} />;
}

export function PremiumShareView({ state, card = false, onPick, onInvite, onLater }: {
  state: ShareState; card?: boolean; onPick: (partnerId: string | null, done: string) => Promise<void>; onInvite?: () => void; onLater?: () => void;
}) {
  const { d, t, date } = useI18n();
  const c = d.billing.share;
  const { partner, people, changeableAt, keepFor } = state;
  const nameOf = (p: { name: string }) => p.name || c.unnamed;
  const open = people.filter(p => !changeableAt || p.id === keepFor);
  return (
    <section className={`premium-share ${card ? "card" : ""}`} aria-labelledby={card ? "share-title-home" : "share-title"}>
      <h3 id={card ? "share-title-home" : "share-title"}><HeartHandshake size={20} aria-hidden /> {c.title}</h3>
      {partner ? (
        <>
          <p><strong>{t(c.active, { name: nameOf(partner) })}</strong></p>
          <Confirm label={c.takeBack} question={t(c.takeBackConfirm, { name: nameOf(partner) })} yes={c.confirmYesTakeBack} onConfirm={() => onPick(null, c.takenBack)} />
        </>
      ) : people.length === 0 ? (
        <>
          <p>{c.alone}</p>
          {/* The link only works from another page (Settings): inside the app it would stay on the same screen. */}
          {onInvite ? <button type="button" className="btn btn--primary btn--sm" onClick={onInvite}>{c.invite}</button>
            : <Link className="btn btn--primary btn--sm" href="/?tab=circle">{c.invite}</Link>}
        </>
      ) : (
        <>
          <p>{c.body}</p>
          <ul>
            {open.map(p => (
              <li key={p.id}>
                <Confirm className="btn btn--primary btn--sm" label={t(c.giveTo, { name: nameOf(p) })} question={t(c.confirm, { name: nameOf(p) })} yes={c.confirmYes} onConfirm={() => onPick(p.id, t(c.given, { name: nameOf(p) }))} />
              </li>
            ))}
          </ul>
        </>
      )}
      {changeableAt && <p className="muted">{t(c.changeableAt, { date: date(changeableAt.slice(0, 10), "long") })}</p>}
      {onLater && <button type="button" className="btn btn--text btn--sm" onClick={onLater}>{c.later}</button>}
    </section>
  );
}
