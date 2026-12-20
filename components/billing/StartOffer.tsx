"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import type { AccountDTO } from "@/lib/domain/types";
import { useI18n } from "@/lib/i18n/client";
import { startTrialAction, trackAction } from "@/lib/server/actions";
import { BerriStill } from "../berripop/BerriVideo";
import { Sheet } from "../Modals";
import { useNativeApp } from "../useNativeApp";
import AppStorePaywall from "./AppStorePaywall";

const SEEN_KEY = "berripop.startOffer";

/** Whether the start offer may open: a Free member who has not seen it on this device (website: the trial is still unused). */
export function startOfferDue(account: AccountDTO, inApp: boolean): boolean {
  const ent = account.entitlements;
  if (ent.plan !== "free" || ent.tier === "trial") return false;
  if (!inApp && ent.trial.status !== "available") return false;
  try {
    return window.localStorage.getItem(SEEN_KEY) !== "1";
  } catch {
    return false;
  }
}

/**
 * Right after the start questions, when the member's own path is ready: one
 * calm Premium offer that can always be closed. In the iPhone app it shows
 * the App Store plans (with Apple's free trial); on the website the free
 * 4-day trial without a card. Shown once per device.
 */
export default function StartOffer({ account, notify, onClose }: { account: AccountDTO; notify: (m: string) => void; onClose: () => void }) {
  const { d, t, date } = useI18n();
  const c = d.billing.startOffer;
  const inApp = useNativeApp();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try { window.localStorage.setItem(SEEN_KEY, "1"); } catch { /* shown again next time: harmless */ }
    void trackAction("upgrade_prompt_shown", "start");
  }, []);

  function later() {
    void trackAction("upgrade_prompt_dismissed", "start");
    onClose();
  }

  async function startTrial() {
    setBusy(true);
    setError(null);
    try {
      const r = await startTrialAction("start");
      if (r.ok) {
        notify(t(d.billing.trial.started, { date: date(r.endsAt.slice(0, 10), "long") }));
        window.setTimeout(() => window.location.reload(), 900);
        return;
      }
      setError(r.error === "terms_required" ? d.billing.termsRequired : r.error === "already_used" ? d.billing.trial.alreadyUsed : d.billing.trial.failed);
    } catch {
      setError(d.billing.trial.failed);
    }
    setBusy(false);
  }

  return (
    <Sheet title={c.title} kicker={c.kicker} onClose={later}>
      <div className="start-offer stack-sm">
        <BerriStill pose="joy" className="start-offer-berri" />
        <p>{c.body}</p>
        <ul className="start-offer-points">
          {c.points.map(p => <li key={p}><Check size={16} aria-hidden /> {p}</li>)}
        </ul>
        {inApp ? <AppStorePaywall account={account} notify={notify} /> : (
          <>
            <p className="muted start-offer-note">{c.webNote}</p>
            <button type="button" className="btn btn--primary btn--block" disabled={busy} onClick={() => void startTrial()}>{busy ? d.billing.trial.starting : c.webCta}</button>
            {error && <p className="field-hint" role="alert">{error}</p>}
          </>
        )}
        <button type="button" className="btn btn--ghost btn--block" onClick={later}>{c.later}</button>
        <p className="muted start-offer-small">{c.laterHint}</p>
      </div>
    </Sheet>
  );
}
