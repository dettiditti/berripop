"use client";

import { useEffect, useState } from "react";
import { Check, Lock } from "lucide-react";
import type { AccountDTO } from "@/lib/domain/types";
import { APP_ICONS, iconAllowed, iconPicture, isAppIcon, type AppIconId } from "@/lib/device/icons";
import { useI18n } from "@/lib/i18n/client";
import { homeScreen } from "@/lib/nativeBridge";
import { trackAction } from "@/lib/server/actions";
import AppStorePaywall from "../billing/AppStorePaywall";
import { Sheet } from "../Modals";

/** Profile, in the iPhone app (1.2+): Berri's look on the Home Screen. An icon already picked stays when Premium ends. */
export default function IconCard({ account, notify }: { account: AccountDTO; notify: (m: string) => void }) {
  const { d } = useI18n();
  const c = d.appIcons;
  const [current, setCurrent] = useState<AppIconId | null>(null);
  const [upgrade, setUpgrade] = useState(false);
  const premium = account.entitlements.tier !== "free";
  useEffect(() => { homeScreen()?.icon().then(r => setCurrent(isAppIcon(r.icon) ? r.icon : "default")).catch(() => {}); }, []);

  async function pick(id: AppIconId) {
    if (id === current) return;
    if (!iconAllowed(id, premium)) return setUpgrade(true);
    const r = await homeScreen()?.setIcon({ icon: id }).catch(() => null);
    if (!r) return notify(c.failed);
    setCurrent(id);
    void trackAction("app_icon_chosen").catch(() => {});
  }

  if (!current) return null;
  return (
    <section className="card device-card" aria-labelledby="icon-title">
      <h2 id="icon-title">{c.title}</h2>
      <p className="muted">{c.body}</p>
      <div className="icon-grid" role="radiogroup" aria-labelledby="icon-title">
        {APP_ICONS.map(id => {
          const locked = !iconAllowed(id, premium);
          return (
            <button key={id} type="button" role="radio" aria-checked={current === id} className={`icon-option ${current === id ? "is-active" : ""}`} onClick={() => void pick(id)}>
              <span className="icon-picture">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={iconPicture(id)} alt="" width={64} height={64} />
                {current === id ? <i aria-hidden><Check size={13} strokeWidth={3} /></i> : locked && <i className="is-lock" aria-hidden><Lock size={12} /></i>}
              </span>
              <small>{c.names[id]}{locked && <span className="sr-only"> ({c.premium})</span>}</small>
            </button>
          );
        })}
      </div>
      {upgrade && (
        <Sheet title={c.upgradeTitle} kicker={c.premium} onClose={() => setUpgrade(false)}>
          <div className="stack-sm"><p>{c.upgradeBody}</p><AppStorePaywall account={account} notify={notify} /></div>
        </Sheet>
      )}
    </section>
  );
}
