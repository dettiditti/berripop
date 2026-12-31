"use client";

import { useState } from "react";
import { ArrowRight, Plus } from "lucide-react";
import { PLAN_LIMITS } from "@/lib/billing/plans";
import { CIRCLE_KINDS, kindIcon, type CircleKind } from "@/lib/circle/details";
import type { AccountDTO } from "@/lib/domain/types";
import { useI18n } from "@/lib/i18n/client";
import { createCircleAction, joinCircleAction, setCircleDetailsAction } from "@/lib/server/actions";
import UpgradePrompt from "../billing/UpgradePrompt";
import { Sheet } from "../Modals";
import type { Run } from "../screens/types";

/**
 * "Új kör": who it is with, what it is called, and the invitation comes right
 * after (onCreated). A code from somebody else goes in below. At the plan's
 * limit it says so instead of offering a form that would fail.
 */
export default function NewCircle({ account, run, onClose, onCreated, onJoined }: {
  account: AccountDTO; run: Run; onClose: () => void; onCreated: () => void; onJoined: () => void;
}) {
  const { d, t } = useI18n();
  const c = d.newCircle;
  const o = d.onboarding;
  const [kind, setKind] = useState<CircleKind | null>(null);
  // Null until they type: the name follows the chosen kind.
  const [typed, setTyped] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [codeError, setCodeError] = useState(false);
  const name = typed ?? (kind ? c.names[kind] : "");
  const { plan, limits } = account.entitlements;
  const full = account.ownedCircles >= limits.ownedCircles;

  async function create() {
    setBusy(true);
    const made = (await run(createCircleAction(name)))?.snapshot.circle;
    if (made?.details && kind) await run(setCircleDetailsAction(made.id, { kind }));
    setBusy(false);
    if (made) onCreated();
  }

  async function join() {
    setBusy(true);
    const r = await joinCircleAction(code).catch(() => null);
    const wrong = !!r && !r.ok && r.error === "not_found";
    setCodeError(wrong);
    const joined = !wrong && (await run(r ? Promise.resolve(r) : Promise.reject(new Error("offline"))));
    setBusy(false);
    if (joined) onJoined();
  }

  return (
    <Sheet kicker={d.navigation.circle} title={c.title} onClose={onClose}>
      <div className="stack-sm">
        {full ? (
          <>
            <p>{t(c.full, { n: limits.ownedCircles })}</p>
            {plan === "free" && <UpgradePrompt kind="circles" vars={{ n: PLAN_LIMITS.premium.ownedCircles }} force />}
          </>
        ) : (
          <form className="stack-sm" onSubmit={e => { e.preventDefault(); void create(); }}>
            <p className="muted">{c.intro}</p>
            <span className="field-label" id="new-circle-who">{c.who}</span>
            <div className="chip-row partner-invite-who" role="radiogroup" aria-labelledby="new-circle-who">
              {CIRCLE_KINDS.map(k => (
                <button key={k} type="button" role="radio" aria-checked={kind === k} className={`chip ${kind === k ? "is-active" : ""}`} onClick={() => setKind(k)}><span aria-hidden>{kindIcon(k)}</span> {d.together.inviteKinds[k]}</button>
              ))}
            </div>
            <label className="field-label" htmlFor="new-circle">{o.nameLabel}</label>
            <input id="new-circle" className="input" value={name} maxLength={60} placeholder={o.namePlaceholder} onChange={e => setTyped(e.target.value)} />
            <button type="submit" className="btn btn--primary btn--lg btn--block" disabled={busy || name.trim().length < 2}>{c.create} <ArrowRight size={18} aria-hidden /></button>
          </form>
        )}
        <form className="stack-sm new-circle-code" onSubmit={e => { e.preventDefault(); void join(); }}>
          <label className="field-label" htmlFor="join-code">{c.haveCode}</label>
          <div className="own-word-row">
            <input id="join-code" className="input input--code" value={code} maxLength={12} placeholder={o.codePlaceholder} autoCapitalize="characters" onChange={e => { setCode(e.target.value.toUpperCase()); setCodeError(false); }} />
            <button type="submit" className="btn btn--ghost btn--sm" disabled={busy || code.trim().length < 6}>{o.join}</button>
          </div>
          {codeError && <p className="field-hint" role="alert">{o.invalidCode}</p>}
        </form>
      </div>
    </Sheet>
  );
}

/** The way there, always at the top of the Közös út tab. */
export function NewCircleButton({ onClick }: { onClick: () => void }) {
  const { d } = useI18n();
  return <button type="button" className="btn btn--ghost btn--sm" onClick={onClick}><Plus size={16} aria-hidden /> {d.newCircle.button}</button>;
}
