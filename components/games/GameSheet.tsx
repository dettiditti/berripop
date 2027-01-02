"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import type { AccountDTO, CircleDTO } from "@/lib/domain/types";
import { pairQuestion } from "@/lib/games/bank";
import { GAME_COPY } from "@/lib/games/copy";
import { phaseOf, questionWords, validChoice, type GameDTO, type GameState } from "@/lib/games/rules";
import { useI18n } from "@/lib/i18n/client";
import { castVoteAction, hostGameAction, reactToResultAction } from "@/lib/server/actions";
import type { GameReply } from "@/lib/server/games";
import { nameList, TOGETHER_COPY } from "@/lib/togetherScreen";
import { BerriStill } from "../berripop/BerriVideo";
import { Confirm, Sheet } from "../Modals";
import GameResultView, { GameSummaryView } from "./GameResult";
import GameSetup from "./GameSetup";
import { markSeen, markVoted } from "./useGame";

/** A circle game from start to end, one question at a time: vote in secret, wait, open the result together, next. */
export default function GameSheet({ circle, account, game, seen, onSeen, onState, notify, onClose }: {
  circle: CircleDTO; account: AccountDTO; /** Null: a new one. */ game: GameDTO | null; seen: number; onSeen: (n: number) => void;
  onState: (s: GameState) => void; notify: (m: string) => void; onClose: () => void;
}) {
  const { locale } = useI18n();
  const lang = locale === "en" ? "en" : "hu";
  const c = GAME_COPY[lang];
  const [busy, setBusy] = useState(false);
  const [again, setAgain] = useState(false);
  const phase = game && !again ? phaseOf(game, seen) : null;

  async function send(action: Promise<GameReply>) {
    setBusy(true);
    const r = await action.catch(() => null);
    setBusy(false);
    if (r?.ok) onState(r.state); else notify(c.failed);
    return !!r?.ok;
  }
  const see = (n: number) => { if (game) markSeen(game.id, n); onSeen(n); };
  const leave = () => { if (game && !again && (phase?.at === "summary" || phase?.at === "closed")) see(game.results.length + 1); onClose(); };
  const now = game ? (phase?.at === "reveal" ? phase.n : Math.min(game.results.length, game.total - 1)) : 0;
  const title = !game || !phase ? c.setup : phase.at === "summary" ? c.over : phase.at === "closed" ? c.ended : phase.at === "reveal" ? c.result : c.question(now + 1, game.total);

  // Outside the card it was opened from, so the sheet covers the whole screen.
  return createPortal(
    <Sheet title={title} kicker={game && phase ? c.name[game.kind] : c.eyebrow} onClose={leave}>
      <div className="stack-sm game-sheet">
        {game && phase && phase.at !== "summary" && phase.at !== "closed" && (
          <div className="game-dots" aria-hidden>{Array.from({ length: game.total }, (_, i) => <i key={i} className={i < now ? "is-done" : i === now ? "is-now" : ""} />)}</div>
        )}
        {!game || !phase ? (
          <GameSetup circle={circle} account={account} notify={notify} onStarted={s => { setAgain(false); onSeen(0); onState(s); }} />
        ) : phase.at === "reveal" ? (
          <GameResultView key={phase.n} game={game} n={phase.n} busy={busy} onReact={r => void send(reactToResultAction(game.id, phase.n, r))} onNext={() => see(phase.n + 1)} />
        ) : phase.at === "summary" ? (
          <GameSummaryView game={game} onAgain={() => { see(game.results.length + 1); setAgain(true); }} onClose={leave} />
        ) : phase.at === "closed" ? (
          <><div className="game-center"><BerriStill pose="calm" /></div><p>{c.endedBody}</p><button type="button" className="btn btn--primary btn--block" onClick={leave}>{c.close}</button></>
        ) : phase.at === "vote" ? (
          <Ballot key={game.question} game={game} busy={busy} onVote={async choice => {
            const ok = await send(castVoteAction(game.id, game.results.length, choice));
            if (ok) markVoted(game.id, game.results.length);
            return ok;
          }} />
        ) : (
          <div className="stack-sm" aria-live="polite">
            <div className="game-center"><BerriStill pose="hi" /></div>
            <h3>{c.voted}</h3>
            <p><strong>{c.votedOf(game.players.filter(p => !p.out).length - game.waiting.length, game.players.filter(p => !p.out).length)}</strong></p>
            {game.waiting.length > 0 && <p className="muted">{c.waitingFor(nameList(game.players.filter(p => game.waiting.includes(p.id)).map(p => p.name || "?"), TOGETHER_COPY[lang].and))}</p>}
            <p className="muted">{c.waitNote}</p>
            {game.iHost && game.kind === "vote" && game.players.filter(p => !p.out).length > 2 && game.players.filter(p => game.waiting.includes(p.id) && !p.isMe).map(p => (
              <button key={p.id} type="button" className="btn btn--ghost btn--block" disabled={busy} onClick={() => void send(hostGameAction(game.id, { drop: p.id }))}>{c.goOn(p.name || "?")}</button>
            ))}
          </div>
        )}
        {game?.iHost && phase && (phase.at === "vote" || phase.at === "wait") && <div className="game-center"><Confirm label={c.end} question={c.endAsk} yes={c.endYes} onConfirm={() => void send(hostGameAction(game.id, { end: true }))} /></div>}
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
