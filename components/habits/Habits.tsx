"use client";

import { useEffect, useState } from "react";
import { Check, ChevronUp, ListChecks, Lock, Pencil, Plus, X } from "lucide-react";
import type { AccountDTO, HabitDTO } from "@/lib/domain/types";
import { CUSTOM_ICON, CUSTOM_MAX, HABIT_ICONS, HABIT_KEYS, HABITS_COPY, cleanHabitTitle, habitLimit, popupDue, type HabitKey, type HabitPick } from "@/lib/habits";
import { HOME_COPY } from "@/lib/homeLayout";
import { useI18n } from "@/lib/i18n/client";
import { hapticSuccess, hapticTap } from "@/lib/nativeBridge";
import { checkHabitAction, saveHabitsAction, trackAction } from "@/lib/server/actions";
import { Sheet } from "../Modals";
import { StepRow } from "../home/StepRow";
import UpgradePrompt from "../billing/UpgradePrompt";
import type { Run } from "../screens/types";

/*
 * Daily habits (lib/habits): the card on Today, the picker, and the popup on
 * the first visit of the day. Ticks show at once and are then saved.
 */

const POPUP_KEY = "berripop-habits-popup";
const INTRO_KEY = "berripop-habits-intro";

type Props = { habits: HabitDTO[]; account: AccountDTO; today: string; run: Run };

function useCopy() {
  const { locale } = useI18n();
  return HABITS_COPY[locale === "en" ? "en" : "hu"];
}

const titleOf = (h: HabitDTO, c: ReturnType<typeof useCopy>) => (h.key ? c.habits[h.key as HabitKey] ?? h.title : h.title);
const iconOf = (h: HabitDTO) => (h.key ? HABIT_ICONS[h.key as HabitKey] ?? CUSTOM_ICON : CUSTOM_ICON);

/** Ticks with an instant answer: the box changes at once, the server follows. */
function useTicks(habits: HabitDTO[], run: Run) {
  const [pending, setPending] = useState<Record<string, boolean>>({});
  const list = habits.map(h => (h.id in pending ? { ...h, doneToday: pending[h.id] } : h));
  async function toggle(h: HabitDTO, from: "card" | "popup") {
    const done = !list.find(x => x.id === h.id)?.doneToday;
    setPending(p => ({ ...p, [h.id]: done }));
    if (done) {
      const rest = list.filter(x => x.id !== h.id && !x.doneToday).length;
      if (rest === 0) hapticSuccess(); else hapticTap();
    }
    await run(checkHabitAction(h.id, done, from));
    setPending(p => { const n = { ...p }; delete n[h.id]; return n; });
  }
  return { list, toggle };
}

function HabitRows({ list, onToggle }: { list: HabitDTO[]; onToggle: (h: HabitDTO) => void }) {
  const c = useCopy();
  return (
    <ul className="habit-list">
      {list.map(h => (
        <li key={h.id}>
          <button type="button" className={`habit-row ${h.doneToday ? "is-done" : ""}`} aria-pressed={h.doneToday} onClick={() => onToggle(h)}>
            <span className="habit-icon" aria-hidden>{iconOf(h)}</span>
            <span className="habit-title">{titleOf(h, c)}</span>
            <span className="habit-box" aria-hidden>{h.doneToday && <Check size={16} strokeWidth={3} />}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** The "Mai szokásaim" card on Today: one line until tapped, then the ticks. */
export function HabitsCard({ habits, account, run }: Props) {
  const c = useCopy();
  const { list, toggle } = useTicks(habits, run);
  const { locale } = useI18n();
  const h = HOME_COPY[locale === "en" ? "en" : "hu"];
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const done = list.filter(h => h.doneToday).length;
  const all = list.length > 0 && done === list.length;
  const names = (ticked: boolean) => list.filter(x => x.doneToday === ticked).map(x => titleOf(x, c)).join(", ");
  const picker = editing && <HabitsPicker habits={habits} account={account} run={run} onClose={() => setEditing(false)} />;
  if (!open || list.length === 0) {
    const sub = list.length === 0 ? h.habitsPick : all ? c.allDone
      : [done > 0 && `${h.habitsDone}: ${names(true)}`, `${h.habitsLeft}: ${names(false)}`].filter(Boolean).join(" · ");
    return (
      <>
        <StepRow icon={<ListChecks size={20} />} tone="mint" title={h.habits} sub={sub} sheet={list.length === 0} onOpen={() => (list.length === 0 ? setEditing(true) : setOpen(true))} />
        {picker}
      </>
    );
  }
  return (
    <section className={`card habits-card ${all ? "is-all-done" : ""}`} aria-labelledby="habits-title">
      <div className="habits-head">
        <h2 id="habits-title">{h.habits}</h2>
        <span className="pill habits-count">{c.progress(done, list.length)}</span>
        <button type="button" className="habits-edit" onClick={() => setEditing(true)}><Pencil size={14} aria-hidden /> {c.edit}</button>
        <button type="button" className="icon-btn" aria-label={h.collapse} onClick={() => setOpen(false)}><ChevronUp size={22} aria-hidden /></button>
      </div>
      <HabitRows list={list} onToggle={x => void toggle(x, "card")} />
      {all && <p className="habits-all"><strong>{c.allDone}</strong> <span className="muted">{c.allDoneBody}</span></p>}
      {picker}
    </section>
  );
}

/** Choosing the habits: the ready list, and own words with Premium. */
export function HabitsPicker({ habits, account, run, onClose }: { habits: HabitDTO[]; account: AccountDTO; run: Run; onClose: () => void }) {
  const c = useCopy();
  const premium = account.entitlements.tier !== "free";
  const plus = account.entitlements.tier === "premium_plus";
  const limit = habitLimit(premium, plus);
  const [picks, setPicks] = useState<HabitPick[]>(() => habits.map(h => (h.key ? { key: h.key as HabitKey } : { title: h.title })));
  const [own, setOwn] = useState("");
  const [locked, setLocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const has = (k: HabitKey) => picks.some(p => "key" in p && p.key === k);
  const full = picks.length >= limit;

  function flip(k: HabitKey) {
    if (has(k)) { setPicks(p => p.filter(x => !("key" in x && x.key === k))); return; }
    if (full) { if (!premium) setLocked(true); return; }
    setPicks(p => [...p, { key: k }]);
  }
  function addOwn() {
    if (!premium) { setLocked(true); return; }
    const title = cleanHabitTitle(own);
    if (!title || full || picks.some(p => "title" in p && p.title.toLocaleLowerCase() === title.toLocaleLowerCase())) return;
    setPicks(p => [...p, { title }]);
    setOwn("");
  }
  async function save() {
    setBusy(true);
    const r = await run(saveHabitsAction(picks));
    setBusy(false);
    if (r) onClose();
  }

  return (
    <Sheet title={c.title} kicker={c.kicker} onClose={onClose}>
      <div className="habit-picker">
        <p className="muted">{c.pickerIntro}</p>
        <p className="habit-limit">{plus ? c.limitPlus : premium ? c.limitPremium(limit) : c.limitFree(limit)} <strong>{plus ? picks.length : `${picks.length}/${limit}`}</strong></p>
        <div className="habit-choices">
          {HABIT_KEYS.map(k => (
            <button key={k} type="button" aria-pressed={has(k)} className={`habit-choice ${has(k) ? "is-active" : ""} ${!has(k) && full ? "is-full" : ""}`} onClick={() => flip(k)}>
              <span aria-hidden>{HABIT_ICONS[k]}</span> {c.habits[k]}
            </button>
          ))}
          {picks.filter((p): p is { title: string } => "title" in p).map(p => (
            <button key={p.title} type="button" aria-pressed className="habit-choice is-active" onClick={() => setPicks(x => x.filter(y => !("title" in y && y.title === p.title)))}>
              <span aria-hidden>{CUSTOM_ICON}</span> {p.title} <X size={14} aria-label={c.remove} />
            </button>
          ))}
        </div>
        <div className="habit-own">
          <label htmlFor="habit-own">{premium ? c.ownLabel : <><Lock size={12} aria-hidden /> {c.ownPremium}</>}</label>
          <div className="habit-own-row">
            <input id="habit-own" className="input" value={own} maxLength={CUSTOM_MAX} placeholder={c.ownPlaceholder}
              onFocus={() => { if (!premium) setLocked(true); }} readOnly={!premium}
              onChange={e => setOwn(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addOwn(); } }} />
            <button type="button" className="btn btn--ghost" onClick={addOwn} disabled={premium && (!cleanHabitTitle(own) || full)}>{c.ownAdd}</button>
          </div>
        </div>
        {locked && <UpgradePrompt kind="habits" force atLimit />}
        <button type="button" className="btn btn--primary btn--block" disabled={busy || (picks.length === 0 && habits.length === 0)} onClick={() => void save()}>{c.save}</button>
      </div>
    </Sheet>
  );
}

/**
 * "Mai szokásaid": on the first visit of the day, while something is left to
 * tick. A member with no habits yet is invited to pick some, once, but not on
 * their first day (holdIntro): then Today's first-day list comes first, and
 * the invitation waits for the next visit.
 */
export function HabitsPopup({ habits, account, today, run, name, holdIntro = false }: Props & { name: string; holdIntro?: boolean }) {
  const c = useCopy();
  const { list, toggle } = useTicks(habits, run);
  const [open, setOpen] = useState(false);
  const [picking, setPicking] = useState(false);
  const intro = habits.length === 0;

  useEffect(() => {
    let seen: string | null = null;
    try { seen = window.localStorage.getItem(intro ? INTRO_KEY : POPUP_KEY); } catch { /* private mode */ }
    if (intro && holdIntro) return;
    if (intro ? seen !== null : !popupDue(habits, seen, today)) return;
    // Let other first-visit sheets go first: wait until none is open.
    const t = window.setTimeout(() => {
      if (document.querySelector(".sheet-backdrop")) return;
      try { window.localStorage.setItem(intro ? INTRO_KEY : POPUP_KEY, today); } catch { /* private mode */ }
      setOpen(true);
      void trackAction("habits_popup_seen").catch(() => {});
    }, 1200);
    return () => window.clearTimeout(t);
    // Decided once per visit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [today]);

  const all = list.length > 0 && list.every(h => h.doneToday);
  if (picking) return <HabitsPicker habits={habits} account={account} run={run} onClose={() => setPicking(false)} />;
  if (!open) return null;
  if (intro) {
    return (
      <Sheet title={c.popupTitle(name)} kicker={c.kicker} onClose={() => close(true)}>
        <div className="habit-popup">
          {/* eslint-disable-next-line @next/next/no-img-element -- transparent still from public/berri */}
          <img className="habit-popup-berri" src="/berri/pose/hi.webp" alt="" />
          <p>{c.empty}</p>
          <button type="button" className="btn btn--primary btn--block" onClick={() => { setOpen(false); setPicking(true); }}><Plus size={16} /> {c.pick}</button>
          <button type="button" className="btn btn--ghost btn--block" onClick={() => close(true)}>{c.later}</button>
        </div>
      </Sheet>
    );
  }
  function close(later: boolean) {
    if (later && !all && !intro) void trackAction("habits_popup_later").catch(() => {});
    setOpen(false);
  }
  return (
    <Sheet title={c.popupTitle(name)} kicker={c.kicker} onClose={() => close(true)}>
      <div className="habit-popup">
        {/* eslint-disable-next-line @next/next/no-img-element -- transparent still from public/berri */}
        <img className="habit-popup-berri" src={all ? "/berri/pose/celebrate.webp" : "/berri/pose/hi.webp"} alt="" />
        <p className="muted">{all ? c.allDoneBody : c.popupBody}</p>
        <HabitRows list={list} onToggle={h => void toggle(h, "popup")} />
        {all && <p className="habits-all"><strong>{c.allDone}</strong></p>}
        <button type="button" className={`btn btn--block ${all ? "btn--primary" : "btn--ghost"}`} onClick={() => close(!all)}>{all ? c.done : c.later}</button>
      </div>
    </Sheet>
  );
}
