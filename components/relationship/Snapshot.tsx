"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, Lock, Notebook, Phone, RotateCcw, ShieldCheck, Sparkles } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { hapticSuccess } from "@/lib/nativeBridge";
import { SNAPSHOT_ITEMS, SNAPSHOT_ORDER, SNAPSHOT_SAFETY_COUNT, THEN_NOW_COUNT } from "@/lib/relationship/scoring";
import { SNAPSHOT_AREAS, THEN_NOW, type Likert, type RelationshipError, type SafetyFreq, type SnapshotArea, type SnapshotBand, type SnapshotRecordDTO, type ThenNow } from "@/lib/relationship/types";
import { deleteRelationshipRecordAction, relationshipEventAction, saveSnapshotAction } from "@/lib/server/actions";
import { BerriStill } from "../berripop/BerriVideo";
import { Bar, PremiumBadge, RelError, trackOnce, useRel, useRelCopy } from "./shared";

const ADVANCE_MS = 220;
const BAND_TONE: Record<SnapshotBand, string> = { strong: "mint", mixed: "purple", attention: "coral" };

type Step =
  | { kind: "gate" }
  | { kind: "item"; index: number }
  | { kind: "safety"; index: number }
  | { kind: "then"; index: number };

const STEPS: Step[] = [
  { kind: "gate" },
  ...SNAPSHOT_ORDER.map(index => ({ kind: "item" as const, index })),
  ...Array.from({ length: SNAPSHOT_SAFETY_COUNT }, (_, index) => ({ kind: "safety" as const, index })),
  ...Array.from({ length: THEN_NOW_COUNT }, (_, index) => ({ kind: "then" as const, index })),
];
const QUESTIONS = STEPS.length - 1;

/** Kapcsolati pillanatkép: a gate (is there a relationship now?), 18 statements, 4 safety questions, 6 then-and-now. */
export function SnapshotQuiz({ onDone, onBack, toAttachment }: { onDone: () => void; onBack: () => void; toAttachment: () => void }) {
  const c = useRelCopy();
  const s = c.snap;
  const { setState } = useRel();
  const [step, setStep] = useState(0);
  const [noPartner, setNoPartner] = useState(false);
  const [answers, setAnswers] = useState<(Likert | undefined)[]>(() => Array(SNAPSHOT_ITEMS.length).fill(undefined));
  const [safety, setSafety] = useState<(SafetyFreq | undefined)[]>(() => Array(SNAPSHOT_SAFETY_COUNT).fill(undefined));
  const [thenNow, setThenNow] = useState<(ThenNow | undefined)[]>(() => Array(THEN_NOW_COUNT).fill(undefined));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<RelationshipError | null>(null);
  const timer = useRef<number | null>(null);
  useEffect(() => { void relationshipEventAction("snapshot_test_started"); return () => { if (timer.current) window.clearTimeout(timer.current); }; }, []);

  const cur = STEPS[step];
  const last = step === STEPS.length - 1;
  const answered = cur.kind === "item" ? answers[cur.index] !== undefined : cur.kind === "safety" ? safety[cur.index] !== undefined : cur.kind === "then" ? thenNow[cur.index] !== undefined : false;
  const done = answers.filter(x => x !== undefined).length + safety.filter(x => x !== undefined).length + thenNow.filter(x => x !== undefined).length;
  const complete = done === QUESTIONS;

  function advance() {
    if (!last) timer.current = window.setTimeout(() => setStep(x => Math.min(STEPS.length - 1, x + 1)), ADVANCE_MS);
  }
  function set<T>(list: (T | undefined)[], update: (l: (T | undefined)[]) => void, i: number, v: T) {
    const next = [...list];
    next[i] = v;
    update(next);
    advance();
  }

  async function save() {
    setBusy(true);
    setError(null);
    try {
      const r = await saveSnapshotAction({ answers: answers as number[], safety: safety as number[], thenNow: thenNow as string[] });
      if (r.ok) {
        setState(r.state);
        hapticSuccess();
        onDone();
        return;
      }
      setError(r.error);
    } catch {
      setError("ai_failed");
    }
    setBusy(false);
  }

  const back = () => (step === 0 ? onBack() : setStep(step - 1));

  if (cur.kind === "gate") {
    return (
      <section className="card rel-quiz rel-snap-intro" aria-labelledby="rel-quiz-title">
        <button type="button" className="btn btn--text world-back" onClick={onBack}><ArrowLeft size={16} /> {c.back}</button>
        <span className="eyebrow">{s.name}</span>
        <BerriStill pose="care" className="rel-empty-berri" />
        <p>{s.intro}</p>
        <p className="muted rel-small">{s.introHow}</p>
        <h2 id="rel-quiz-title" className="rel-quiz-q">{s.gateQ}</h2>
        {noPartner ? (
          <div className="stack-sm">
            <p className="rel-callout">{s.noPartner}</p>
            <button type="button" className="btn btn--primary btn--block" onClick={toAttachment}>{s.toAttach}</button>
            <button type="button" className="btn btn--ghost btn--block" onClick={() => setNoPartner(false)}>{c.prev}</button>
          </div>
        ) : (
          <div className="rel-pair">
            <button type="button" className="rel-pair-option" onClick={() => setStep(1)}>{s.gateYes}</button>
            <button type="button" className="rel-pair-option" onClick={() => setNoPartner(true)}>{s.gateNo}</button>
          </div>
        )}
      </section>
    );
  }

  const isSafetyStart = cur.kind === "safety" && cur.index === 0;
  return (
    <section className="card rel-quiz" aria-labelledby="rel-quiz-title">
      <button type="button" className="btn btn--text world-back" onClick={back}><ArrowLeft size={16} /> {c.prev}</button>
      <div className="rel-quiz-progress">
        <span className="rel-quiz-progress-bar" role="progressbar" aria-valuemin={0} aria-valuemax={QUESTIONS} aria-valuenow={done} aria-label={c.progress(step, QUESTIONS)}><i style={{ width: `${(done / QUESTIONS) * 100}%` }} /></span>
        <small>{c.progress(step, QUESTIONS)}</small>
      </div>

      {cur.kind === "item" && (
        <>
          <span className="eyebrow">{s.nowTitle}</span>
          <h2 id="rel-quiz-title" className="rel-quiz-q">{s.items[cur.index]}</h2>
          <div className="rel-likert" role="radiogroup" aria-labelledby="rel-quiz-title">
            {([1, 2, 3, 4, 5] as const).map(v => (
              <button key={v} type="button" role="radio" aria-checked={answers[cur.index] === v} className={`rel-likert-option ${answers[cur.index] === v ? "is-on" : ""}`} onClick={() => set(answers, setAnswers, cur.index, v)}>
                <i aria-hidden className={`rel-likert-dot rel-likert-dot--${v}`} />
                <span>{s.scale[v - 1]}</span>
              </button>
            ))}
          </div>
        </>
      )}

      {cur.kind === "safety" && (
        <>
          <span className="eyebrow"><ShieldCheck size={13} aria-hidden /> {s.safetyTitle}</span>
          {isSafetyStart ? <p className="rel-callout">{s.safetyIntro}</p> : <p className="muted rel-small">{s.safetyIntro.split(". ")[0]}.</p>}
          <h2 id="rel-quiz-title" className="rel-quiz-q">{s.safetyItems[cur.index]}</h2>
          <div className="rel-likert rel-likert--four" role="radiogroup" aria-labelledby="rel-quiz-title">
            {([0, 1, 2, 3] as const).map(v => (
              <button key={v} type="button" role="radio" aria-checked={safety[cur.index] === v} className={`rel-likert-option ${safety[cur.index] === v ? "is-on" : ""}`} onClick={() => set(safety, setSafety, cur.index, v)}>
                <span>{s.safetyScale[v]}</span>
              </button>
            ))}
          </div>
        </>
      )}

      {cur.kind === "then" && (
        <>
          <span className="eyebrow">{s.thenTitle}</span>
          <p className="muted rel-small">{s.thenIntro}</p>
          <h2 id="rel-quiz-title" className="rel-quiz-q">{s.thenItems[cur.index]}</h2>
          <div className="rel-likert rel-likert--four" role="radiogroup" aria-labelledby="rel-quiz-title">
            {THEN_NOW.map(v => (
              <button key={v} type="button" role="radio" aria-checked={thenNow[cur.index] === v} className={`rel-likert-option ${thenNow[cur.index] === v ? "is-on" : ""}`} onClick={() => set(thenNow, setThenNow, cur.index, v)}>
                <span>{s.thenOptions[v]}</span>
              </button>
            ))}
          </div>
        </>
      )}

      {last && (
        <button type="button" className="btn btn--primary btn--lg btn--block" disabled={!complete || busy} aria-busy={busy} onClick={() => void save()}>{busy ? c.saving : c.finish}</button>
      )}
      {!last && answered && <button type="button" className="btn btn--ghost btn--block" onClick={() => setStep(step + 1)}>{c.next}</button>}
      <RelError error={error} />
    </section>
  );
}

/** The help card in safety mode: always in full, on every plan, before anything else. */
export function SnapshotSafetyCard() {
  const s = useRelCopy().snap.safetyCard;
  return (
    <section className="card safety-card" role="region" aria-labelledby="snap-safety-title">
      <div className="safety-head">
        <ShieldCheck size={22} aria-hidden />
        <h2 id="snap-safety-title">{s.title}</h2>
      </div>
      <p>{s.body}</p>
      <ul className="safety-lines">
        {s.lines.map(l => (
          <li key={l.number}>
            <span><strong>{l.name}</strong><small>{l.detail}</small></span>
            <a className="btn btn--white btn--block safety-call" href={`tel:${l.tel}`}><Phone size={16} aria-hidden /> <strong>{l.number}</strong></a>
          </li>
        ))}
      </ul>
      <small className="muted">{s.device}</small>
    </section>
  );
}

function LockedRow({ label }: { label: string }) {
  return <li className="rel-teaser-row"><span>{label}</span><Lock size={15} aria-hidden /></li>;
}

function AreaCard({ title, area, value, band, tone }: { title: string; area: SnapshotArea; value: number; band: SnapshotBand; tone: string }) {
  const s = useRelCopy().snap;
  return (
    <article className={`card rel-snap-card tone-${tone}`}>
      <span className="eyebrow">{title}</span>
      <div className="rel-snap-card-head"><h3>{s.areas[area]}</h3><strong className="tabular">{value}/100</strong></div>
      <p>{s.areaText[area][band]}</p>
    </article>
  );
}

export function SnapshotResultView({ record, fresh = false, onBack, onRetake, onDeleted, writeInJournal }: {
  record: SnapshotRecordDTO; fresh?: boolean; onBack: () => void; onRetake: () => void; onDeleted: () => void; writeInJournal: (s: string) => void;
}) {
  const c = useRelCopy();
  const s = c.snap;
  const { date } = useI18n();
  const { state, setState, notify, paywall } = useRel();
  const r = record.result;
  const teaser = "teaser" in r;
  const [confirm, setConfirm] = useState(false);
  const [helpOpen, setHelpOpen] = useState(fresh);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (teaser) trackOnce("premium_feature_previewed", "snapshot"); }, [teaser]);

  const ordered = [...SNAPSHOT_AREAS].sort((x, y) => r.areas[y] - r.areas[x]);
  const berriQ = r.safety ? s.berriQSafety : !teaser && r.attention ? s.berriQ[r.attention] : s.berriQAllStrong;

  async function remove() {
    setBusy(true);
    const res = await deleteRelationshipRecordAction(record.id).catch(() => null);
    setBusy(false);
    if (res?.ok) {
      setState(res.state);
      notify(s.deleted);
      onDeleted();
    }
  }

  return (
    <div className="stack rel-result">
      <button type="button" className="btn btn--text world-back" onClick={onBack}><ArrowLeft size={16} /> {c.back}</button>
      <header className="page-head rel-result-head">
        <div>
          <span className="eyebrow">{c.name}</span>
          <h1>{s.resultTitle}</h1>
          <p className="muted">{c.takenOn(date(record.createdAt.slice(0, 10), "long"))}</p>
        </div>
        {state.retest.snapshot ? (
          <small className="muted rel-retest-note">{c.retakeFrom(date(state.retest.snapshot, "long"))}</small>
        ) : (
          <button type="button" className="btn btn--ghost btn--sm" onClick={onRetake}><RotateCcw size={15} /> {c.retake}</button>
        )}
      </header>

      {r.safety && (helpOpen ? <SnapshotSafetyCard /> : (
        <button type="button" className="btn btn--text btn--inline rel-safety-link" aria-expanded={false} onClick={() => setHelpOpen(true)}><ShieldCheck size={15} aria-hidden /> {s.safetyLink}</button>
      ))}

      <section className="card rel-hero tone-purple">
        <BerriStill pose="care" className="rel-hero-berri" />
        <div><p className="rel-hero-line">{r.safety ? s.overallSafety : s.overall[r.overall]}</p></div>
      </section>

      {teaser && <span className="rel-teaser-badge">{c.teaser.badge}</span>}

      <AreaCard title={s.strongestTitle} area={r.strongest} value={r.areas[r.strongest]} band={r.bands[r.strongest]} tone="mint" />
      {!teaser && (r.attention
        ? <AreaCard title={s.attentionTitle} area={r.attention} value={r.areas[r.attention]} band={r.bands[r.attention]} tone="coral" />
        : <p className="rel-callout">{s.noAttention}</p>)}

      <section className="card stack-sm">
        <h2>{s.areasTitle}</h2>
        <div className="rel-bars">
          <ul>
            {ordered.map(a => (
              <li key={a}>
                <span className="rel-bars-name">{s.areas[a]}</span>
                <Bar value={r.areas[a]} tone={BAND_TONE[r.bands[a]]} label={`${s.areas[a]}: ${r.areas[a]}/100, ${s.bandNames[r.bands[a]]}`} />
                <strong className="tabular">{r.areas[a]}</strong>
              </li>
            ))}
          </ul>
        </div>
        <ul className="rel-snap-legend">
          {(["strong", "mixed", "attention"] as const).map(b => <li key={b} className={`tone-${BAND_TONE[b]}`}><i aria-hidden /> {s.bandNames[b]}</li>)}
        </ul>
        {!teaser && (
          <ul className="rel-snap-area-notes">
            {ordered.map(a => <li key={a}><strong>{s.areas[a]} · {s.bandNames[r.bands[a]]}.</strong> {s.areaText[a][r.bands[a]]}</li>)}
          </ul>
        )}
        <p className="muted rel-small">{s.note}</p>
      </section>

      {(!teaser || r.safety) && (
        <section className="card rel-daily">
          <span className="eyebrow"><Sparkles size={13} aria-hidden /> {s.berriTitle}</span>
          <p className="rel-daily-q">„{berriQ}”</p>
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => writeInJournal(berriQ)}><Notebook size={15} aria-hidden /> {s.writeIt}</button>
        </section>
      )}

      {!teaser && (
        <section className="card stack-sm">
          <h2>{s.thenResultTitle}</h2>
          <p>{r.safety ? s.thenSummarySafety : r.thenNow.faded >= 3 ? s.thenSummary.faded : r.thenNow.kept + r.thenNow.grew > r.thenNow.faded ? s.thenSummary.kept : s.thenSummary.mixed}</p>
          <ul className="rel-snap-then">
            {r.thenNow.items.map((v, i) => (
              <li key={s.thenShort[i]} className={`is-${v}`}><span>{s.thenShort[i]}</span><small>{v === "kept" || v === "grew" ? <Check size={13} strokeWidth={3} aria-hidden /> : null} {s.thenLabels[v]}</small></li>
            ))}
          </ul>
        </section>
      )}

      {teaser && (
        <section className="card rel-premium-card stack-sm" aria-labelledby="snap-locked-title">
          <div className="rel-premium-head"><PremiumBadge label={c.premiumBadge} /><h2 id="snap-locked-title">{s.teaserMore}</h2></div>
          <ul className="rel-teaser-rows">
            {r.hasAttention && <LockedRow label={s.lockedAttention} />}
            {!r.safety && <LockedRow label={s.lockedBerri} />}
            <LockedRow label={s.lockedThen} />
          </ul>
          <div className="rel-teaser-lock">
            <p className="muted rel-small">{c.teaser.unlockNote}</p>
            <button type="button" className="btn btn--premium btn--sm" onClick={() => paywall("snapshot")}><Sparkles size={15} aria-hidden /> {c.teaser.cta}</button>
          </div>
        </section>
      )}

      <p className="muted rel-small">{s.disclaimer}</p>
      {confirm ? (
        <div className="rel-confirm-box" role="alertdialog" aria-label={s.deleteResult}>
          <p>{s.deleteConfirm}</p>
          <div className="rel-compose-actions">
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => setConfirm(false)}>{c.data.cancel}</button>
            <button type="button" className="btn btn--coral btn--sm" disabled={busy} onClick={() => void remove()}>{s.deleteYes}</button>
          </div>
        </div>
      ) : (
        <button type="button" className="btn btn--text btn--inline rel-delete" onClick={() => setConfirm(true)}>{s.deleteResult}</button>
      )}
    </div>
  );
}
