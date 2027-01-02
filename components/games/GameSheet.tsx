"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { Check } from "lucide-react";
import type { AccountDTO, CircleDTO } from "@/lib/domain/types";
import { pairQuestion } from "@/lib/games/bank";
import { GAME_COPY } from "@/lib/games/copy";
import { missingIn, phaseOf, questionWords, validChoice, type GameDTO, type GameState } from "@/lib/games/rules";
import { useI18n } from "@/lib/i18n/client";
import { castVoteAction, hostGameAction, reactToResultAction } from "@/lib/server/actions";
import type { GameReply } from "@/lib/server/games";
import { nameList, TOGETHER_COPY } from "@/lib/togetherScreen";
import { BerriStill } from "../berripop/BerriVideo";
import { Confirm, Sheet } from "../Modals";
import GameResultView, { GameSummaryView } from "./GameResult";
import GameSetup from "./GameSetup";
import { markSeen } from "./useGame";

/** A circle game from start to end, played live: everyone into the waiting room, then question by question, vote in secret, open the result together, next. */
export default function GameSheet({ circle, account, game, seen, onSeen, onState, notify, onClose }: {
  circle: CircleDTO; account: AccountDTO; /** Null: a new one. */ game: GameDTO | null; seen: number; onSeen: (n: number) => void;
  onState: (s: GameState) => void; notify: (m: string) => void; onClose: () => void;
}) {
  const { locale } = useI18n();
  const lang = locale === "en" ? "en" : "hu";
  const c = GAME_COPY[lang];
  const [busy, setBusy] = useState(false);
  const phase = game ? phaseOf(game, seen) : null;

  const playing = game?.players.filter(p => !p.out) ?? [];
  const missing = game ? missingIn(game) : [];

  async function send(action: Promise<GameReply>) {
    setBusy(true);
    const r = await action.catch(() => null);
    setBusy(false);
    if (r?.ok) onState(r.state); else notify(c.failed);
    return !!r?.ok;
  }
  const see = (n: number) => { if (game) markSeen(game.id, n); onSeen(n); };
  const leave = () => { if (game && (phase?.at === "summary" || phase?.at === "closed")) see(game.results.length + 1); onClose(); };
  const now = game ? (phase?.at === "reveal" ? phase.n : Math.min(game.results.length, game.total - 1)) : 0;
  const title = !game || !phase ? c.setup : phase.at === "summary" ? c.over : phase.at === "closed" ? c.ended : phase.at === "reveal" ? c.result : phase.at === "lobby" ? c.lobby : phase.at === "pause" ? c.pause : c.question(now + 1, game.total);

  // Outside the card it was opened from, so the sheet covers the whole screen.
  return createPortal(
    <Sheet title={title} kicker={game && phase ? c.name[game.kind] : c.eyebrow} onClose={leave}>
      <div className="stack-sm game-sheet">
        {game && phase && phase.at !== "summary" && phase.at !== "closed" && phase.at !== "lobby" && (
          <div className="game-dots" aria-hidden>{Array.from({ length: game.total }, (_, i) => <i key={i} className={i < now ? "is-done" : i === now ? "is-now" : ""} />)}</div>
        )}
        {!game || !phase ? (
          <GameSetup circle={circle} account={account} notify={notify} onStarted={s => { onSeen(0); onState(s); }} />
        ) : phase.at === "reveal" ? (
          <GameResultView key={phase.n} game={game} n={phase.n} busy={busy} onReact={r => void send(reactToResultAction(game.id, phase.n, r))} onNext={() => see(phase.n + 1)} />
        ) : phase.at === "summary" ? (
          <GameSummaryView game={game} onAgain={() => see(game.results.length + 1)} onClose={leave} />
        ) : phase.at === "closed" ? (
          <><div className="game-center"><BerriStill pose="calm" /></div><p>{c.endedBody}</p><button type="button" className="btn btn--primary btn--block" onClick={leave}>{c.close}</button></>
        ) : phase.at === "lobby" ? (
          <div className="stack-sm game-wait" aria-live="polite">
            <div className="game-center"><BerriStill pose="hi" /></div>
            <h3>{c.inside(game.here.length, playing.length)}</h3>
            <ul className="game-lobby">
              {playing.map((p, i) => {
                const isIn = p.isMe || game.here.includes(p.id);
                return <li key={p.id} className={isIn ? "is-in" : ""}><i className={`game-tone-${i % 5}`} aria-hidden>{(p.name || "?")[0].toUpperCase()}</i><strong>{p.isMe ? c.me : p.name || "?"}</strong><small>{isIn ? <><Check size={16} strokeWidth={3} aria-hidden /> {c.isIn}</> : c.notIn}</small></li>;
              })}
            </ul>
            <p className="muted">{c.lobbyNote}</p>
          </div>
        ) : phase.at === "pause" ? (
          <div className="stack-sm game-wait" aria-live="polite">
            <div className="game-center"><BerriStill pose="calm" /></div>
            <h3>{c.left(nameList(missing.map(p => p.name || "?"), TOGETHER_COPY[lang].and))}</h3>
            <p className="muted">{c.pauseNote}{game.iHost ? ` ${c.pauseHost}` : ""}</p>
            {game.iHost && game.kind === "vote" && playing.length > 2 && missing.map(p => (
              <button key={p.id} type="button" className="btn btn--ghost btn--block" disabled={busy} onClick={() => void send(hostGameAction(game.id, { drop: p.id }))}>{c.goOn(p.name || "?")}</button>
            ))}
          </div>
        ) : phase.at === "vote" ? (
          <Ballot key={game.question} game={game} busy={busy} onVote={choice => send(castVoteAction(game.id, game.results.length, choice))} />
        ) : (
          <div className="stack-sm game-wait" aria-live="polite">
            <div className="game-center"><BerriStill pose="joy" /></div>
            <h3>{c.voted}</h3>
            <p><strong>{c.votedOf(playing.length - game.waiting.length, playing.length)}</strong></p>
            <p className="muted">{c.waitNote}</p>
          </div>
        )}
        {game?.iHost && phase && (phase.at === "vote" || phase.at === "lobby" || phase.at === "pause") && <div className="game-center"><Confirm label={c.end} question={c.endAsk} yes={c.endYes} onConfirm={() => void send(hostGameAction(game.id, { end: true }))} /></div>}
      </div>
    </Sheet>,
    document.querySelector(".app") ?? document.body,
  );
}

/** The open question and the choices. Chosen first, then sent with its own button: a vote cannot be taken back. */
function Ballot({ game, busy, onVote }: { game: GameDTO; busy: boolean; onVote: (choice: string) => Promise<boolean> }) {
  const { locale } = useI18n();
  const lang = locale === "en" ? "en" : "hu";
  const c = GAME_COPY[lang];
  const [choice, setChoice] = useState<string | null>(null);
  const ref = game.question ?? "";
  const q = pairQuestion(ref);
  const options = game.kind === "pair" && q?.a && q.b
    ? [{ id: "a", label: q.a[lang], mark: "A" }, { id: "b", label: q.b[lang], mark: "B" }]
    : game.players.map(p => ({ id: p.id, label: p.isMe ? c.me : p.name || "?", mark: (p.name || "?")[0].toUpperCase() }));
  return (
    <>
      <h3 className="game-question" id="game-question">{questionWords(ref, lang)}</h3>
      <div className={`game-options ${options.length === 2 ? "is-two" : ""}`} role="radiogroup" aria-labelledby="game-question">
        {options.map((o, i) => (
          <button key={o.id} type="button" role="radio" aria-checked={choice === o.id} className={`game-option game-tone-${i % 5}`} disabled={busy} onClick={() => setChoice(o.id)}><i aria-hidden>{o.mark}</i><strong>{o.label}</strong></button>
        ))}
      </div>
      <button type="button" className="btn btn--primary btn--lg btn--block" disabled={busy || !choice || !validChoice(game.kind, ref, choice, game.players.map(p => p.id))} aria-busy={busy} onClick={() => choice && void onVote(choice)}>{c.vote}</button>
      <p className="muted game-note">{game.kind === "pair" ? c.pairSecret : c.secret} {c.once}</p>
    </>
  );
}
