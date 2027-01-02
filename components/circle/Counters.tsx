"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarDays, Lock, Palette, Plus, Trash2 } from "lucide-react";
import { EARLIEST_DAY, FREE_DATES, isCounterDay, LATEST_DAY, MAX_DATE_TITLE, maxDates } from "@/lib/circle/details";
import { LOOK_COPY, type CounterLook } from "@/lib/circle/look";
import { counterWords, type Counter } from "@/lib/device/counterWidget";
import type { AccountDTO } from "@/lib/domain/types";
import { useI18n } from "@/lib/i18n/client";
import AppStorePaywall from "../billing/AppStorePaywall";
import { Confirm, Sheet } from "../Modals";
import { useNativeApp } from "../useNativeApp";
import CounterLookSheet from "./CounterLookSheet";

export type CounterPatch = { addDate?: { title: string; date: string }; removeDate?: string; look?: { id: string } & CounterLook };

/** The Premium offer behind a second counter and the widget's other colours. */
export function CounterUpgrade({ account, notify, onClose }: { account: AccountDTO; notify: (m: string) => void; onClose: () => void }) {
  const { d } = useI18n();
  const c = d.counters;
  const inApp = useNativeApp();
  return (
    <Sheet title={c.upgradeTitle} kicker={c.premium} onClose={onClose}>
      <div className="stack-sm">
        <p>{c.upgradeBody}</p>
        {inApp ? <AppStorePaywall account={account} notify={notify} /> : <Link className="btn btn--primary btn--block" href="/pricing">{c.upgradeCta}</Link>}
      </div>
    </Sheet>
  );
}

/**
 * "Mit számoljunk?": the counters, and adding one with a name and a day, past
 * ("214 napja") or coming ("12 nap múlva"). Used for the circle's shared ones
 * and the member's own. `fixed`: counted by itself, cannot be removed.
 */
export default function Counters({ id, dates, fixed = [], ideas, removeQuestion, account, today, notify, onSave }: {
  id: string; dates: Counter[]; fixed?: Counter[]; ideas: readonly string[]; removeQuestion: string;
  account: AccountDTO; today: string; notify: (m: string) => void; onSave: (patch: CounterPatch) => Promise<boolean>;
}) {
  const { d, num, locale } = useI18n();
  const c = d.counters;
  const premium = account.entitlements.tier !== "free";
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [upgrade, setUpgrade] = useState(false);
  const [styling, setStyling] = useState<Counter | null>(null);
  const lc = LOOK_COPY[locale === "en" ? "en" : "hu"];
  const locked = !premium && dates.length >= FREE_DATES;
  const open = (name: string) => { if (locked) return setUpgrade(true); setTitle(name); setAdding(true); };

  async function save(patch: CounterPatch) {
    setBusy(true);
    const ok = await onSave(patch);
    setBusy(false);
    return ok;
  }

  return (
    <>
      {dates.length + fixed.length > 0 && (
        <ul className="counter-list">
          {[...dates, ...fixed].map(x => {
            const w = counterWords(x, today, c);
            return (
              <li key={x.id}>
                <strong className="tabular">{w.n === null ? c.today : num(w.n)}</strong>
                <span>{x.title ? <>{w.unit && <small>{w.unit}</small>}{x.title}</> : w.unit}</span>
                {x.title && <button type="button" className="btn btn--text btn--inline" aria-label={`${lc.edit}: ${x.title}`} onClick={() => setStyling(x)}><Palette size={18} aria-hidden /> {lc.edit}</button>}
                {x.title && <Confirm label="" ariaLabel={`${c.remove}: ${x.title}`} icon={<Trash2 size={18} aria-hidden />} question={removeQuestion} yes={c.remove} onConfirm={() => void save({ removeDate: x.id })} />}
              </li>
            );
          })}
        </ul>
      )}
      {adding ? (
        <div className="stack-sm">
          <label className="field-label" htmlFor={`${id}-name`}>{c.name}</label>
          <input id={`${id}-name`} className="input" value={title} maxLength={MAX_DATE_TITLE} placeholder={c.namePlaceholder} onChange={e => setTitle(e.target.value)} />
          <label className="field-label" htmlFor={`${id}-date`}>{c.date}</label>
          <div className={`input date-field ${date ? "" : "is-empty"}`}>
            <CalendarDays size={20} aria-hidden />
            <span aria-hidden>{isCounterDay(date) ? new Date(`${date}T12:00:00Z`).toLocaleDateString(locale, { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" }) : c.datePick}</span>
            <input id={`${id}-date`} type="date" value={date} min={EARLIEST_DAY} max={LATEST_DAY} onChange={e => setDate(e.target.value)}
              onClick={e => { try { e.currentTarget.showPicker?.(); } catch { /* the browser opens it by itself */ } }} />
          </div>
          <p className="muted">{c.dateHint}</p>
          <div className="own-word-row">
            <button type="button" className="btn btn--primary btn--sm" disabled={busy || !title.trim() || !isCounterDay(date)}
              onClick={async () => { if (await save({ addDate: { title, date } })) { setTitle(""); setDate(""); setAdding(false); notify(c.saved); } }}>{c.start}</button>
            <button type="button" className="btn btn--text btn--sm" onClick={() => setAdding(false)}>{d.common.cancel}</button>
          </div>
        </div>
      ) : dates.length < maxDates(account.entitlements.tier) && (
        <>
          {dates.length === 0 && (
            <div className="chip-row">
              {ideas.map(x => <button key={x} type="button" className="chip" onClick={() => open(x)}>{x}</button>)}
            </div>
          )}
          <button type="button" className="btn btn--ghost btn--sm counter-add" onClick={() => open("")}>
            {locked ? <Lock size={16} aria-hidden /> : <Plus size={16} aria-hidden />} {dates.length ? c.addAnother : c.addOwn}{locked && <span className="tag">{c.premium}</span>}
          </button>
        </>
      )}
      {styling && (
        <CounterLookSheet counter={styling} today={today} shared={id === "together"} premium={premium} onClose={() => setStyling(null)}
          onUpgrade={() => { setStyling(null); setUpgrade(true); }}
          onSave={async look => { const ok = await save({ look: { id: styling.id, ...look } }); if (ok) notify(lc.saved); return ok; }} />
      )}
      {upgrade && <CounterUpgrade account={account} notify={notify} onClose={() => setUpgrade(false)} />}
    </>
  );
}
