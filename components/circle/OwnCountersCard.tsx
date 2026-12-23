"use client";

import { useEffect, useState } from "react";
import { CalendarHeart, Lock } from "lucide-react";
import type { CounterDate } from "@/lib/circle/details";
import { COUNTER_TONES, countersOf, type CounterTone } from "@/lib/device/counterWidget";
import type { AccountDTO, CircleDTO } from "@/lib/domain/types";
import { useI18n } from "@/lib/i18n/client";
import { hasCounterWidget } from "@/lib/nativeBridge";
import { setOwnCounterAction, trackAction } from "@/lib/server/actions";
import type { Run } from "../screens/types";
import Counters, { CounterUpgrade } from "./Counters";
import { useCounterChoice } from "./useCounterChoice";

/** Profil: the member's own counters, with or without a circle, and in the iPhone app (1.2+) what the counter widget shows on this phone. */
export default function OwnCountersCard({ own, circle, account, today, run, notify }: { own?: CounterDate[]; circle: CircleDTO | null; account: AccountDTO; today: string; run: Run; notify: (m: string) => void }) {
  const { d } = useI18n();
  const c = d.counters;
  const premium = account.entitlements.tier !== "free";
  const [widget, setWidget] = useState(false);
  const [upgrade, setUpgrade] = useState(false);
  const [choice, saveChoice] = useCounterChoice();
  useEffect(() => setWidget(hasCounterWidget()), []);
  if (!own) return null;

  const all = countersOf(circle, own);
  const picked = all.find(x => x.id === choice.pick) ?? all[0];
  const tone = (premium && picked && choice.tones?.[picked.id]) || "lavender";
  function change(next: { pick?: string; tones?: Record<string, CounterTone> }) {
    saveChoice({ ...choice, ...next });
    void trackAction("counter_widget_set").catch(() => {});
  }

  return (
    <section className="card stack-sm together-card" aria-labelledby="own-counters-title">
      <h2 id="own-counters-title"><CalendarHeart size={20} aria-hidden /> {c.title}</h2>
      <p className="muted">{c.body}</p>
      <Counters id="own" dates={own} ideas={c.ideas} removeQuestion={c.removeConfirm} account={account} today={today} notify={notify} onSave={async p => !!(await run(setOwnCounterAction(p, circle?.id)))} />

      {widget && (
        <>
          <h3>{c.widgetTitle}</h3>
          <p className="muted">{c.widgetBody}</p>
          {picked && (
            <>
              {all.length > 1 && (
                <>
                  <span className="field-label" id="counter-pick">{c.widgetPick}</span>
                  <div className="chip-row" role="radiogroup" aria-labelledby="counter-pick">
                    {all.map(x => <button key={x.id} type="button" role="radio" aria-checked={x === picked} className={`chip ${x === picked ? "is-active" : ""}`} onClick={() => change({ pick: x.id })}>{x.title ?? c.sharedName}</button>)}
                  </div>
                </>
              )}
              <span className="field-label" id="counter-tone">{c.widgetTone}</span>
              <div className="counter-tones" role="radiogroup" aria-labelledby="counter-tone">
                {COUNTER_TONES.map((x, i) => {
                  const locked = !premium && i > 0;
                  return (
                    <button key={x} type="button" role="radio" aria-checked={tone === x} aria-label={locked ? `${c.tones[x]} (${c.premium})` : c.tones[x]} className={`counter-tone counter-tone--${x} ${tone === x ? "is-active" : ""}`}
                      onClick={() => (locked ? setUpgrade(true) : change({ tones: { ...choice.tones, [picked.id]: x } }))}>{locked && <Lock size={14} aria-hidden />}</button>
                  );
                })}
              </div>
              {premium && all.length > 1 && <p className="muted">{c.widgetMore}</p>}
            </>
          )}
        </>
      )}
      {upgrade && <CounterUpgrade account={account} notify={notify} onClose={() => setUpgrade(false)} />}
    </section>
  );
}
