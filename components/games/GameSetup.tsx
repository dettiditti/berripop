"use client";

import { useState } from "react";
import Link from "next/link";
import type { AccountDTO, CircleDTO } from "@/lib/domain/types";
import type { GameCategory } from "@/lib/games/bank";
import { GAME_COPY } from "@/lib/games/copy";
import { categoriesOf, GAME_MODES, gameKind, MAX_PLAYERS, type GameMode, type GameState } from "@/lib/games/rules";
import { useI18n } from "@/lib/i18n/client";
import { startGameAction } from "@/lib/server/actions";
import AppStorePaywall from "../billing/AppStorePaywall";
import { useNativeApp } from "../useNativeApp";

/** A new game: who plays, how long, and about what. On Free it can be looked at, and the button leads to Premium. */
export default function GameSetup({ circle, account, notify, onStarted }: { circle: CircleDTO; account: AccountDTO; notify: (m: string) => void; onStarted: (s: GameState) => void }) {
  const { locale } = useI18n();
  const c = GAME_COPY[locale === "en" ? "en" : "hu"];
  const inApp = useNativeApp();
  const others = circle.members.filter(m => !m.isMe);
  const [players, setPlayers] = useState(() => others.slice(0, MAX_PLAYERS - 1).map(m => m.id));
  const [mode, setMode] = useState<GameMode>("quick");
  const [category, setCategory] = useState<GameCategory | null>(null);
  const [busy, setBusy] = useState(false);
  const kind = gameKind(players.length + 1);
  const topics = categoriesOf(kind);
  const topic = category && topics.includes(category) ? category : kind === "vote" ? topics[0] : null;
  const free = account.entitlements.tier === "free";

  async function start() {
    setBusy(true);
    const r = await startGameAction({ circleId: circle.id, players, mode, category: mode === "full" ? topic : null }).catch(() => null);
    setBusy(false);
    if (r?.ok) onStarted(r.state);
    else notify(r?.error === "busy" ? c.startBusy : r?.error === "premium" ? c.upgradeBody : c.startFailed);
  }

  return (
    <>
      <p><strong>{c.name[kind]}</strong><br />{c.how[kind]}</p>
      {others.length > 1 && (
        <>
          <span className="field-label" id="game-who">{c.who}</span>
          <div className="chip-row" role="group" aria-labelledby="game-who">
            {others.map(m => {
              const on = players.includes(m.id);
              return <button key={m.id} type="button" className={`chip ${on ? "is-active" : ""}`} aria-pressed={on} disabled={on ? players.length === 1 : players.length >= MAX_PLAYERS - 1} onClick={() => setPlayers(on ? players.filter(p => p !== m.id) : [...players, m.id])}>{m.name || "?"}</button>;
            })}
          </div>
          <small className="muted">{c.whoHint}</small>
        </>
      )}
      <div className="game-modes" role="radiogroup" aria-label={c.setup}>
        {GAME_MODES.map(m => <button key={m} type="button" role="radio" aria-checked={mode === m} className="game-mode" onClick={() => setMode(m)}><strong>{c.modes[m].name}</strong><small>{c.modes[m].sub}</small></button>)}
      </div>
      {mode === "full" && (
        <>
          <span className="field-label" id="game-topic">{c.category}</span>
          <div className="chip-row" role="radiogroup" aria-labelledby="game-topic">
            {[...(kind === "pair" ? [null] : []), ...topics].map(t => <button key={t ?? "mix"} type="button" role="radio" aria-checked={topic === t} className={`chip ${topic === t ? "is-active" : ""}`} onClick={() => setCategory(t)}>{t ? c.categories[t] : c.mixed}</button>)}
          </div>
        </>
      )}
      {free ? (
        <>
          <p className="game-berri-says"><span aria-hidden>🫐</span> {c.upgradeBody}</p>
          {inApp ? <AppStorePaywall account={account} notify={notify} /> : <Link className="btn btn--primary btn--block" href="/pricing">{c.upgrade}</Link>}
        </>
      ) : <button type="button" className="btn btn--primary btn--lg btn--block" disabled={busy} aria-busy={busy} onClick={() => void start()}>{c.start}</button>}
    </>
  );
}
