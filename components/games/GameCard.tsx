"use client";

import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import type { AccountDTO, CircleDTO } from "@/lib/domain/types";
import { GAME_COPY } from "@/lib/games/copy";
import { gameKind, phaseOf, type GameState } from "@/lib/games/rules";
import { useI18n } from "@/lib/i18n/client";
import { nameList, TOGETHER_COPY } from "@/lib/togetherScreen";
import BerripopMascot from "../berripop/BerripopMascot";
import { BerriStill } from "../berripop/BerriVideo";
import GameSheet from "./GameSheet";
import { seenOf, useGame } from "./useGame";

/** The circle's game on Együtt: start one, take your turn, or see how it ended. Nothing until the circle has two members. */
export default function GameCard({ circle, account, notify, openRequest = 0, onRequestDone, initial = null }: {
  circle: CircleDTO; account: AccountDTO; notify: (m: string) => void;
  /** Changes when the line on Today was tapped: the game opens by itself. */ openRequest?: number; onRequestDone?: () => void;
  /** Sample state for the local preview. */ initial?: GameState | null;
}) {
  const { locale } = useI18n();
  const lang = locale === "en" ? "en" : "hu";
  const c = GAME_COPY[lang];
  const [open, setOpen] = useState(false);
  const [state, setState] = useGame(circle.members.length > 1 ? circle.id : undefined, open, circle.game ?? null, initial);
  const [seen, setSeen] = useState(0);
  const game = state?.game ?? null;
  useEffect(() => { if (game) setSeen(seenOf(game.id)); }, [game]);
  useEffect(() => {
    if (!openRequest || !state) return;
    onRequestDone?.();
    if (!state.busy) setOpen(true);
  }, [openRequest, onRequestDone, state]);
  if (!state || circle.members.length < 2) return null;

  const kind = game?.kind ?? gameKind(circle.members.length);
  const over = !!game && game.status !== "open" && seen > game.results.length;
  const phase = game && !over ? phaseOf(game, seen) : null;
  const waiting = game ? nameList(game.players.filter(p => game.waiting.includes(p.id)).map(p => p.name || "?"), TOGETHER_COPY[lang].and) : "";
  const line = state.busy ? c.busy : !phase || !game ? c.teaser[kind]
    : phase.at === "vote" ? c.yourTurn(game.results.length + 1, game.total)
    : phase.at === "wait" ? c.waitingFor(waiting)
    : phase.at === "reveal" ? c.result : c.finished;
  const cta = !phase ? c.play : phase.at === "reveal" || phase.at === "summary" ? c.seeResult : c.resume;
  return (
    <section className={`game-card ${phase && phase.at !== "wait" ? "is-hot" : ""}`} aria-labelledby="game-card-title">
      <span className="game-card-berri" aria-hidden>{kind === "pair" ? <BerripopMascot pair mood="excited" size={72} /> : <BerriStill pose="wonder" />}</span>
      <div className="game-card-words">
        <span className="eyebrow">{c.eyebrow}</span>
        <h2 id="game-card-title">{c.name[kind]}</h2>
        <p>{line}</p>
        {!phase && !state.busy && account.entitlements.tier === "free" && <span className="tag">{c.premium}</span>}
      </div>
      {!state.busy && <button type="button" className={`btn btn--block ${phase?.at === "wait" ? "btn--ghost" : "btn--primary"}`} onClick={() => setOpen(true)}>{cta} <ArrowRight size={18} aria-hidden /></button>}
      {open && <GameSheet circle={circle} account={account} game={over ? null : game} seen={seen} onSeen={setSeen} onState={setState} notify={notify} onClose={() => setOpen(false)} />}
    </section>
  );
}
