"use client";

import { ArrowRight, MessageCircle } from "lucide-react";
import { pairQuestion } from "@/lib/games/bank";
import { GAME_COPY } from "@/lib/games/copy";
import { agreed, GAME_REACTIONS, pickLine, pointsOf, questionWords, REVEAL_MS, summarize, winners, type GameDTO, type GameReaction } from "@/lib/games/rules";
import { useI18n } from "@/lib/i18n/client";
import { nameList, TOGETHER_COPY } from "@/lib/togetherScreen";
import { BerriStill } from "../berripop/BerriVideo";
import BerripopMascot from "../berripop/BerripopMascot";

function useWords(game: GameDTO) {
  const { locale } = useI18n();
  const lang = locale === "en" ? "en" as const : "hu" as const;
  const c = GAME_COPY[lang];
  const name = (id: string) => game.players.find(p => p.id === id)?.name || "?";
  return { lang, c, name, names: (ids: string[]) => nameList(ids.map(name), TOGETHER_COPY[lang].and) };
}

/** One opened question: who got the votes (or whether the two agreed), Berri's word, reactions, and something to talk about. */
export default function GameResultView({ game, n, left, busy, onReact, onNext }: { game: GameDTO; n: number; /** Until the next question, in ms. */ left: number; busy: boolean; onReact: (r: GameReaction) => void; onNext: () => void }) {
  const { lang, c, name, names } = useWords(game);
  const r = game.results[n];
  const key = `${game.id}:${n}`;
  const top = winners(r.counts);
  const all = agreed(r);
  const last = n + 1 >= game.total;
  const pick = <T,>(list: readonly T[], salt = "") => list[pickLine(key + salt, list.length)];
  const pair = game.kind === "pair";
  const one = top.length === 1 ? name(top[0]) : "";
  const me = game.players.find(p => p.isMe);
  // Only the member themself is told that they voted for themself; it stays secret from the others.
  const self = !pair && !!me && top.length === 1 && top[0] === me.id && r.mine === me.id;
  const line = pair ? pick(all ? c.lines.same : c.lines.different) : top.length > 1 ? pick(c.lines.tie) : pick(self ? c.lines.self : all ? c.lines.all : c.lines.clear)(one);
  const talk = pair ? pick(all ? c.talks.same : c.talks.different, "t") : top.length > 1 ? pick(c.talks.tie, "t") : pick(c.talks.one, "t")(one);
  const q = pairQuestion(r.ref);
  const label = (choice: string) => (choice === "a" ? q?.a?.[lang] : choice === "b" ? q?.b?.[lang] : name(choice)) ?? "?";
  // Names only: who was late is no secret, how anyone voted is.
  const late = game.players.filter(p => !p.out && !r.voted.includes(p.id)).map(p => p.id);
  const few = !top.length || (pair && late.length > 0);
  const most = Math.max(1, ...Object.values(r.counts));
  return (
    <>
      {!last && <p className="game-next" role="timer"><i aria-hidden><b style={{ transform: `scaleX(${Math.min(1, left / REVEAL_MS)})` }} /></i><strong className="tabular">{c.nextIn(Math.ceil(left / 1000))}</strong></p>}
      <p className="muted game-asked">{questionWords(r.ref, lang)}</p>
      {pair ? (
        <div className={`game-reveal ${all ? "is-same" : ""}`}>
          <BerripopMascot pair mood={all ? "excited" : "curious"} size={84} />
          <h3>{few ? c.few : all ? c.same : c.different}</h3>
          <small>{few ? c.missing : all ? c.sameSub : c.differentSub}</small>
          <div className="game-two">{game.players.map(p => <span key={p.id}><small>{p.isMe ? c.me : p.name || "?"}</small><strong>{r.choices?.[p.id] ? label(r.choices[p.id]) : "–"}</strong></span>)}</div>
        </div>
      ) : few ? (
        <div className="game-reveal"><BerriStill pose="wonder" /><h3>{c.few}</h3><small>{c.fewNote}</small></div>
      ) : (
        <div className="game-reveal is-same">
          <BerriStill pose="celebrate" />
          <small>{top.length > 1 ? c.tie : c.most}</small>
          <h3>{names(top)}</h3>
        </div>
      )}
      {!pair && !few && (
        <ul className="game-bars">
          {[...game.players].sort((a, b) => (r.counts[b.id] ?? 0) - (r.counts[a.id] ?? 0)).map(p => {
            const v = r.counts[p.id] ?? 0;
            return <li key={p.id} className={top.includes(p.id) ? "is-top" : ""}><strong>{p.name || "?"}</strong><small>{c.votes(v)}</small><i aria-hidden><b style={{ width: `${(v / most) * 100}%` }} /></i></li>;
          })}
        </ul>
      )}
      {late.length > 0 && <p className="muted game-note">{c.missed(names(late))}</p>}
      {!few && <p className="game-berri-says"><span aria-hidden>🫐</span> {line}</p>}
      <div className="game-reactions" role="group" aria-label={c.react}>
        {GAME_REACTIONS.map(x => <button key={x} type="button" aria-pressed={r.myReaction === x} disabled={busy || r.mine === null} onClick={() => onReact(x)}>{x} {r.reactions[x] ? <b>{r.reactions[x]}</b> : null}</button>)}
      </div>
      {!few && <p className="game-talk"><MessageCircle size={18} aria-hidden /><span><small>{c.talk}</small>{talk}</span></p>}
      {last && <button type="button" className="btn btn--primary btn--lg btn--block" onClick={onNext}>{c.toSummary} <ArrowRight size={18} aria-hidden /></button>}
    </>
  );
}

/** The end: how alike the two think, or the circle's favourite and what united and divided them. */
export function GameSummaryView({ game, onAgain, onClose }: { game: GameDTO; onAgain: () => void; onClose: () => void }) {
  const { lang, c, names } = useWords(game);
  const s = summarize(game.kind, game.results, game.players.map(p => p.id));
  return (
    <>
      {game.kind === "pair" ? (
        <div className="game-reveal is-same">
          <BerripopMascot pair mood="excited" size={84} />
          <small>{c.howAlike}</small>
          <strong className="game-percent tabular">{s.percent}%</strong>
          <small>{c.matches(s.matches, game.results.length)}</small>
        </div>
      ) : !!s.favourites?.votes && (
        <div className="game-reveal is-same">
          <BerriStill pose="celebrate" />
          <small>{c.favourite}</small>
          <h3>{names(s.favourites.ids)}</h3>
          <small>{c.votes(s.favourites.votes)}</small>
        </div>
      )}
      {game.kind === "pair" ? <p className="game-berri-says"><span aria-hidden>🫐</span> {c.lines.score.find(([from]) => s.percent >= from)![1]}</p> : (
        <dl className="game-facts">
          <div><dt>{c.points}</dt><dd>{[...game.players].map(p => ({ name: p.name || "?", n: pointsOf(game.kind, game.results, p.id) })).sort((a, b) => b.n - a.n).map(p => `${p.name} ${p.n}`).join(" · ")}</dd></div>
          {s.surprise && <div><dt>{c.surprise}</dt><dd>{names(s.surprise.ids)} · {c.votes(s.surprise.votes)}</dd></div>}
          {!!s.everywhere?.questions && <div><dt>{c.everywhere}</dt><dd>{names(s.everywhere.ids)} · {c.inQuestions(s.everywhere.questions)}</dd></div>}
          {s.mostAgreed && <div><dt>{c.agreed}</dt><dd>{questionWords(s.mostAgreed, lang)}</dd></div>}
          {s.mostDivided && <div><dt>{c.divided}</dt><dd>{questionWords(s.mostDivided, lang)}</dd></div>}
        </dl>
      )}
      <button type="button" className="btn btn--primary btn--lg btn--block" onClick={onAgain}>{c.again}</button>
      <button type="button" className="btn btn--text btn--block" onClick={onClose}>{c.close}</button>
    </>
  );
}
