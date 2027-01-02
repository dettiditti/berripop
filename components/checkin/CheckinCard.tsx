"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ChevronUp, HeartHandshake, NotebookPen, Pencil, Sparkles, Trash2, X } from "lucide-react";
import { CHECKIN_NEEDS, CHECKIN_STATES, CHECKIN_TOPICS, MAX_NOTE, MAX_TOPICS, cleanCheckin, responseKeys, type CheckinNeed, type CheckinState, type CheckinTopic } from "@/lib/checkin/checkin";
import type { CheckinDTO } from "@/lib/domain/types";
import { HOME_COPY } from "@/lib/homeLayout";
import { useI18n } from "@/lib/i18n/client";
import { deleteCheckinAction, saveCheckinAction, thinkTogetherAction } from "@/lib/server/actions";
import { useAiConsent } from "../AiConsent";
import { crisisSignal } from "@/lib/safety/crisis";
import { SafetyCard, SafetyLink } from "../safety/SafetyCard";
import CalmButton from "../calm/CalmButton";
import { StepRow } from "../home/StepRow";
import type { Run } from "../screens/types";

/** After these, "Nyugodj meg Berrivel" is offered. */
const HARD_STATES = new Set<CheckinState>(["tense", "sad", "tired"]);

type Draft = { state: CheckinState | null; topics: CheckinTopic[]; note: string; need: CheckinNeed | null };
type Phase = "intro" | 1 | 2 | 3 | "done";

const draftOf = (c: CheckinDTO | null): Draft => ({ state: c?.state ?? null, topics: c?.topics ?? [], note: c?.note ?? "", need: c?.need ?? null });

/**
 * The daily check-in on Today: three skippable steps (how you are, what's on
 * your mind, what would help), then a prepared answer. No AI, no XP, no streak.
 * On Today it is one line until tapped (or asked for from elsewhere: `openRequest`).
 * "Think it through together" is a separate AI request the member starts.
 */
export default function CheckinCard({ checkin, run, notify, onJournal, openRequest = 0 }: {
  checkin: CheckinDTO | null;
  run: Run;
  notify: (m: string) => void;
  /** Opens a new journal entry starting with this text. */
  onJournal: (starter: string) => void;
  /** Each new number opens the card. */
  openRequest?: number;
}) {
  const { d, t, locale } = useI18n();
  const h = HOME_COPY[locale === "en" ? "en" : "hu"];
  const c = d.checkin;
  const [phase, setPhase] = useState<Phase>(checkin ? "done" : "intro");
  const [open, setOpen] = useState(false);
  const openCard = () => { setOpen(true); setPhase(p => (p === "intro" ? 1 : p)); };
  const asked = useRef(openRequest);
  useEffect(() => {
    if (asked.current === openRequest) return;
    asked.current = openRequest;
    openCard();
  }, [openRequest]);
  const [draft, setDraft] = useState<Draft>(() => draftOf(checkin));
  const [busy, setBusy] = useState(false);
  const [thinking, setThinking] = useState(false);
  // The AI flagged today's check-in as a possible crisis (this session only, never stored).
  const [aiSafety, setAiSafety] = useState(false);
  const withAiConsent = useAiConsent();
  const set = (patch: Partial<Draft>) => setDraft(v => ({ ...v, ...patch }));

  const toggleTopic = (id: CheckinTopic) =>
    set({ topics: draft.topics.includes(id) ? draft.topics.filter(x => x !== id) : draft.topics.length < MAX_TOPICS ? [...draft.topics, id] : draft.topics });

  async function finish(final: Draft) {
    if (!cleanCheckin(final)) {
      notify(c.empty);
      close();
      return;
    }
    setBusy(true);
    const r = await run(saveCheckinAction(final));
    setBusy(false);
    if (r) { setPhase("done"); setOpen(true); }
  }

  async function remove() {
    setBusy(true);
    const r = await run(deleteCheckinAction());
    setBusy(false);
    if (r) {
      setDraft(draftOf(null));
      setPhase("intro");
      setOpen(false);
      notify(c.removed);
    }
  }

  async function together() {
    setThinking(true);
    const res = await withAiConsent(() => thinkTogetherAction()).catch(() => undefined);
    setThinking(false);
    if (res === undefined) return notify(d.auth.error);
    if (!res) return;
    const r = await run(Promise.resolve(res));
    if (r?.data?.safety) setAiSafety(true);
  }

  const close = () => { setDraft(draftOf(checkin)); setPhase(checkin ? "done" : "intro"); setOpen(!!checkin && open); };
  const forward = (from: 1 | 2 | 3, next: Draft = draft) => (from === 3 ? void finish(next) : setPhase((from + 1) as 2 | 3));

  // A possible crisis in today's note is never folded away.
  const urgent = phase === "done" && (crisisSignal((checkin ?? draft).note) || aiSafety);
  if ((phase === "intro" || phase === "done") && (phase === "intro" || !open) && !urgent) {
    const line = [checkin?.state && c.states[checkin.state], checkin?.topics.map(x => c.topics[x]).join(", ")].filter(Boolean).join(" · ");
    return <StepRow icon={<HeartHandshake size={20} />} tone="coral" title={c.title} sub={phase === "intro" ? h.checkinSub : line || c.doneTitle} onOpen={openCard} />;
  }

  if (phase === "done") {
    const shown = checkin ?? { ...draft, date: "", aiReply: null, updatedAt: "" };
    const keys = responseKeys(shown);
    const summary = [shown.state && c.states[shown.state], shown.topics.map(x => c.topics[x]).join(", ")].filter(Boolean).join(" · ");
    const starter = `${t(c.journalStarter, { summary: summary || c.doneTitle })}${shown.note ? `\n${shown.note}` : ""}\n\n`;
    return (
      <section className="card checkin-card" aria-labelledby="checkin-title">
        <div className="checkin-top">
          <span className="eyebrow"><HeartHandshake size={14} /> {c.doneTitle}</span>
          {!urgent && <button type="button" className="icon-btn" aria-label={h.collapse} onClick={() => setOpen(false)}><ChevronUp size={22} aria-hidden /></button>}
        </div>
        {summary && <h2 id="checkin-title" className="checkin-summary">{summary}</h2>}
        {shown.note && <p className="checkin-note">{shown.note}</p>}
        {(crisisSignal(shown.note) || aiSafety) && <SafetyCard />}
        <div className="checkin-response" aria-live="polite">
          <strong>{c.responseTitle}</strong>
          <p>{c.responses.state[keys.state]}</p>
          <p>{c.responses.need[keys.need]}</p>
        </div>
        {checkin?.aiReply ? (
          <div className="checkin-response checkin-ai" aria-live="polite">
            <strong><Sparkles size={14} /> {c.togetherTitle}</strong>
            <p><small className="eyebrow">{c.togetherHeard}</small><br />{checkin.aiReply.heard}</p>
            <p><small className="eyebrow">{c.togetherQuestion}</small><br />{checkin.aiReply.question}</p>
            {checkin.aiReply.idea && <p><small className="eyebrow">{c.togetherIdea}</small><br />{checkin.aiReply.idea}</p>}
          </div>
        ) : checkin && (
          <div className="checkin-together">
            <button type="button" className="btn btn--ghost btn--block" disabled={thinking || busy} onClick={together}><Sparkles size={16} /> {thinking ? c.togetherBusy : c.together}</button>
            <small className="muted">{c.togetherDisclosure}</small>
          </div>
        )}
        {shown.state && HARD_STATES.has(shown.state) && <CalmButton from="checkin" offer />}
        <button type="button" className="btn btn--primary btn--block" onClick={() => onJournal(starter)}><NotebookPen size={16} /> {c.toJournal}</button>
        <div className="checkin-actions">
          <button type="button" className="btn btn--ghost btn--sm" disabled={busy} onClick={() => { setDraft(draftOf(checkin)); setPhase(1); }}><Pencil size={14} /> {c.edit}</button>
          <button type="button" className="btn btn--text btn--sm" disabled={busy} onClick={remove}><Trash2 size={14} /> {c.remove}</button>
        </div>
        <small className="muted checkin-privacy">{c.privacy}</small>
        <SafetyLink />
      </section>
    );
  }

  const step = phase;
  return (
    <section className="card checkin-card" aria-labelledby="checkin-q">
      <div className="checkin-top">
        <span className="eyebrow">{c.eyebrow} · {t(c.step, { n: step })}</span>
        <button type="button" className="icon-btn" aria-label={c.close} onClick={close}><X size={18} /></button>
      </div>

      {step === 1 && (
        <fieldset className="checkin-step">
          <legend id="checkin-q"><h2>{c.stateQuestion}</h2></legend>
          <p className="muted checkin-hint">{c.intro}</p>
          <div className="chip-row" role="radiogroup" aria-labelledby="checkin-q">
            {CHECKIN_STATES.map(id => (
              <button key={id} type="button" role="radio" aria-checked={draft.state === id} className={`chip ${draft.state === id ? "is-active" : ""}`} onClick={() => set({ state: draft.state === id ? null : id })}>{c.states[id]}</button>
            ))}
          </div>
        </fieldset>
      )}

      {step === 2 && (
        <fieldset className="checkin-step">
          <legend id="checkin-q"><h2>{c.topicQuestion}</h2></legend>
          <p className="muted checkin-hint">{c.topicHint}</p>
          <div className="chip-row">
            {CHECKIN_TOPICS.map(id => (
              <button key={id} type="button" aria-pressed={draft.topics.includes(id)} className={`chip ${draft.topics.includes(id) ? "is-active" : ""}`} onClick={() => toggleTopic(id)}>{c.topics[id]}</button>
            ))}
          </div>
          <label className="field-label" htmlFor="checkin-note">{c.noteLabel}</label>
          <textarea id="checkin-note" className="answer-box answer-box--small" rows={2} maxLength={MAX_NOTE} value={draft.note} placeholder={c.notePlaceholder} onChange={e => set({ note: e.target.value })} />
        </fieldset>
      )}

      {step === 3 && (
        <fieldset className="checkin-step">
          <legend id="checkin-q"><h2>{c.needQuestion}</h2></legend>
          <div className="chip-row" role="radiogroup" aria-labelledby="checkin-q">
            {CHECKIN_NEEDS.map(id => (
              <button key={id} type="button" role="radio" aria-checked={draft.need === id} className={`chip ${draft.need === id ? "is-active" : ""}`} onClick={() => set({ need: draft.need === id ? null : id })}>{c.needs[id]}</button>
            ))}
          </div>
        </fieldset>
      )}

      <div className="checkin-nav">
        {step > 1
          ? <button type="button" className="btn btn--ghost btn--sm" onClick={() => setPhase((step - 1) as 1 | 2)}><ArrowLeft size={16} /> {c.back}</button>
          : <span />}
        <span className="checkin-nav-right">
          <button type="button" className="btn btn--text btn--sm" disabled={busy} onClick={() => {
            const skipped: Draft = step === 1 ? { ...draft, state: null } : step === 2 ? { ...draft, topics: [], note: "" } : { ...draft, need: null };
            setDraft(skipped);
            forward(step, skipped);
          }}>{c.skip}</button>
          <button type="button" className="btn btn--primary btn--sm" disabled={busy} onClick={() => forward(step)}>
            {step === 3 ? c.finish : c.next} {step < 3 && <ArrowRight size={16} />}
          </button>
        </span>
      </div>
      {step === 1 && <SafetyLink />}
    </section>
  );
}
