"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Clock, Lightbulb, Lock, Sparkles, Users, X } from "lucide-react";
import { categoryTone, XP_RULES } from "@/lib/content";
import { isDeepKindQuestion } from "@/lib/content";
import { baseRef, bankQuestion } from "@/lib/questions/bank";
import { splitChoice } from "@/lib/questions/choices";
import type { LookBack } from "@/lib/questions/lookBack";
import { journeyNodes } from "@/lib/content";
import { berripopSays, moodFor, type MessageKey } from "@/lib/berripop-messages";
import { isUnlimited, PLAN_LIMITS } from "@/lib/billing/plans";
import type { AccountDTO, AnswerContext, AnswerDTO } from "@/lib/domain/types";
import UpgradePrompt from "./billing/UpgradePrompt";
import { useI18n } from "@/lib/i18n/client";
import { questionPrompts, questionText } from "@/lib/i18n/content";
import type { Question } from "@/lib/types";
import { chooseFollowUp, restoredSuggestion } from "@/lib/ai/follow-up";
import { trackAction } from "@/lib/server/actions";
import BerripopMascot from "./berripop/BerripopMascot";
import BerripopReaction from "./berripop/BerripopReaction";
import BerripopSpeechBubble from "./berripop/BerripopSpeechBubble";
import ThemeGlyph from "./world/ThemeGlyph";

export type Draft = { text: string; reflection: string; prompt: string };

type Props = {
  question: Question;
  context: AnswerContext;
  existing?: AnswerDTO;
  draft?: Draft;
  /** Other circle members' names. Sharing needs at least one. */
  circleNames: string[];
  /** XP this save would earn, for the preview pill (0 = just for you). */
  xp: number;
  onDraft: (d: Draft) => void;
  onClose: () => void;
  onSave: (d: Draft, share: boolean) => Promise<void>;
  /** On the journey's look-back days: the member's own earlier answers, shown as written (lib/questions/lookBack). */
  lookBack?: LookBack;
  /** On today's own daily bank question: set it aside and get a light one instead (lib/server/dailyQuestion). */
  onSetAside?: (outcome: "not_this_time" | "swapped") => Promise<void>;
  /** AI follow-up suggestions (metered on the server). */
  ai?: { account: AccountDTO; ask: (draft: string) => Promise<{ question: string } | { error: string } | null> };
};

/**
 * Optional "Ask Berripop" follow-up. Never required; reaching the allowance
 * never blocks writing. The suggestion lives in the parent, so it survives
 * moving between steps, and choosing it never sends another request.
 */
function AiFollowUp({ ai, draft, suggestion, onSuggestion, selected, onUse }: {
  ai: NonNullable<Props["ai"]>;
  draft: string;
  suggestion: string | null;
  onSuggestion: (q: string) => void;
  selected: boolean;
  onUse: (q: string) => void;
}) {
  const { d, t, plural, date } = useI18n();
  const a = d.aiAssist;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const usage = ai.account.ai;

  if (!ai.account.aiConfigured) return null;

  async function ask() {
    setBusy(true);
    setError(null);
    const r = await ai.ask(draft);
    setBusy(false);
    if (!r) return; // consent declined: nothing was sent
    if ("question" in r) onSuggestion(r.question);
    else setError(r.error);
  }

  const reached = usage.reached || error === "limit_ai";
  return (
    <div className="ai-follow-up">
      {suggestion ? (
        <div className="ai-suggestion">
          <span className="shared-progress-label">{a.result}</span>
          <p>{suggestion}</p>
          <button type="button" className={`btn btn--sm ${selected ? "btn--primary" : "btn--ghost"}`} aria-pressed={selected} disabled={selected} onClick={() => onUse(suggestion)}>
            {selected ? a.selected : a.use}
          </button>
          {selected && <small className="muted" role="status">{a.selectedHint}</small>}
        </div>
      ) : !reached ? (
        <button type="button" className="btn btn--ghost btn--sm" disabled={busy} onClick={ask}>
          <Sparkles size={15} /> {busy ? a.working : a.button}
        </button>
      ) : null}
      {!reached && <small className="muted">{isUnlimited(usage.remaining) ? "" : `${plural(a.remaining, usage.remaining)} · `}{a.disclosure}</small>}
      {error === "ai_unavailable" && <small className="field-hint">{a.unavailable}</small>}
      {error === "ai_consent_required" && <small className="field-hint">{a.consentRequired}</small>}
      {reached && (
        <>
          <small className="muted">{t(d.billing.prompts.ai.body, { date: date(usage.resets), n: PLAN_LIMITS.premium.aiPerPeriod })}</small>
          {ai.account.entitlements.plan === "free" && <UpgradePrompt kind="ai" vars={{ date: date(usage.resets), n: PLAN_LIMITS.premium.aiPerPeriod }} atLimit />}
        </>
      )}
    </div>
  );
}

type Step = "intro" | "write" | "save";

export default function QuestFlow({ question, context, existing, draft, circleNames, xp, onDraft, onClose, onSave, lookBack, onSetAside, ai }: Props) {
  const { d, t, plural, date } = useI18n();
  const f = d.questions.flow;
  const [step, setStep] = useState<Step>(existing ? "write" : "intro");
  // Questions with answer buttons or a 1-10 scale: the chosen one is the answer, words can be added after it.
  const bankQ = bankQuestion(question.id);
  const choiceList = bankQ?.choices === "buttons"
    ? [...(d.content.choices[baseRef(question.id)] ?? []), f.choiceNone, f.choiceDontKnow]
    : bankQ?.choices === "scale" ? [...Array.from({ length: 10 }, (_, i) => `${i + 1}/10`), f.choiceDontKnow] : null;
  const [initialChoice, initialText] = splitChoice(draft?.text ?? existing?.text ?? "", choiceList);
  const [choice, setChoice] = useState(initialChoice);
  const [text, setText] = useState(initialText);
  const answer = choice ? (text.trim() ? `${choice} – ${text.trim()}` : choice) : text;
  const [settingAside, setSettingAside] = useState(false);
  const [reflection, setReflection] = useState(draft?.reflection ?? existing?.reflection ?? "");
  const [prompt, setPrompt] = useState(draft?.prompt ?? existing?.reflectionPrompt ?? "");
  const prompts = questionPrompts(question, d);
  // Berripop's AI question for this answer; kept here so it isn't lost (or asked for again) between steps.
  const [aiQuestion, setAiQuestion] = useState<string | null>(() => restoredSuggestion(draft?.prompt ?? "", prompts));
  const tracked = useRef<string | null>(null);
  const reflectionRef = useRef<HTMLTextAreaElement>(null);
  const [share, setShare] = useState(!!existing?.shared);
  const [saving, setSaving] = useState(false);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  const tone = categoryTone[question.category];
  const topic = d.themes[question.theme].name;
  const tagline = d.themes[question.theme].tagline;
  const text0 = questionText(question, d);
  // A thinking-it-through version of some challenges: either one completes the day.
  const altText = context.kind === "journey" ? d.journey.challengeAlt[String(context.day)] : undefined;
  // Bank questions that are not marked circle-safe get a gentle note before sharing.
  const personal = bankQuestion(question.id)?.circleSafe === false || isDeepKindQuestion(question.id);
  const isChallenge = context.kind === "journey" && journeyNodes[context.day - 1]?.kind === "challenge";
  // Challenge days: do it, or think it through instead (both complete the day the same way).
  const [thinking, setThinking] = useState(false);
  const thinkText = altText?.replace(/^(Vagy|Or): /, "");
  const heading = thinking && thinkText ? thinkText.charAt(0).toLocaleUpperCase() + thinkText.slice(1) : text0;
  // Follow-ups (63-day plan 3.3): one at a time, never on challenge days, quieter after a very short answer
  // or when the member said "that's enough" the last two times.
  const [promptIndex, setPromptIndex] = useState(0);
  const [followUp, setFollowUp] = useState<"open" | "quiet" | "closed">("open");
  const [declined, setDeclined] = useState(0);
  useEffect(() => { setDeclined(readDeclined()); }, []);
  const words = answer.trim().split(/\s+/).filter(Boolean).length;
  const quiet = followUp === "quiet" || (followUp === "open" && !prompt && (words < 4 || declined >= 2));
  const warm = bankQuestion(question.id)?.resource === true;
  const canShare = circleNames.length > 0;
  const alreadyShared = !!existing?.shared;
  const ready = answer.trim().length >= 2;
  // Berripop reacts to effort only, never to what the answer says.
  const writeKey: MessageKey = reflection.trim() ? "quest.deeper" : words >= 4 ? (warm ? "quest.answeredWarm" : "quest.answered") : answer.trim() ? "quest.writing" : "quest.empty";
  const label =
    context.kind === "journey" || context.kind === "goal"
      ? t(f.dayQuest, { day: context.day })
      : context.kind === "daily"
        ? canShare ? d.dashboard.dailyEyebrow : d.today.ownDailyEyebrow
        : f.bonus;

  useEffect(() => {
    overlayRef.current?.scrollTo({ top: 0 });
    if (step === "write") textRef.current?.focus();
  }, [step]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function chooseAiQuestion(q: string) {
    const next = chooseFollowUp({ text: answer, reflection, prompt }, q);
    if (next.prompt === prompt) return;
    setPrompt(next.prompt);
    if (tracked.current !== q) {
      tracked.current = q;
      void trackAction("journal_question_selected", context.kind);
    }
    // The answer field for the chosen question opens right below it.
    window.requestAnimationFrame(() => reflectionRef.current?.focus());
  }

  function close() {
    if (!existing) onDraft({ text: answer, reflection, prompt });
    onClose();
  }

  async function setAside(outcome: "not_this_time" | "swapped") {
    if (!onSetAside) return;
    setSettingAside(true);
    try { await onSetAside(outcome); } finally { setSettingAside(false); }
  }

  async function save() {
    setSaving(true);
    try {
      if (prompt && reflection.trim()) writeDeclined(0);
      await onSave({ text: answer, reflection: prompt ? reflection : "", prompt }, share);
    } finally {
      setSaving(false);
    }
  }

  const steps: Step[] = ["intro", "write", "save"];

  return (
    <div ref={overlayRef} className={`overlay quest-flow tone-${tone}`} role="dialog" aria-modal="true" aria-label={f.dialogLabel}>
      <header className="quest-flow-top">
        <button className="icon-btn" onClick={step === "save" ? () => setStep("write") : close} aria-label={step === "save" ? d.common.back : d.common.close}>
          {step === "save" ? <ArrowLeft size={22} /> : <X size={22} />}
        </button>
        <div className="quest-steps" aria-hidden>
          {steps.map((s, i) => <i key={s} className={steps.indexOf(step) >= i ? "on" : ""} />)}
        </div>
        <span className="pill pill--sun"><Sparkles size={14} /> {xp ? t(d.common.plusXp, { n: xp }) : d.common.justForYou}</span>
      </header>

      {step === "intro" && (
        <div className="quest-flow-body quest-intro" key="intro">
          <BerripopMascot mood="curious" size={132} motion="lively" className="quest-intro-mascot" />
          <BerripopSpeechBubble tail="top">{berripopSays(d, "quest.intro", question.id)}</BerripopSpeechBubble>
          <span className="eyebrow">{label} · {topic}</span>
          <span className="theme-badge"><ThemeGlyph theme={question.theme} size={16} /> {tagline}</span>
          <h1 className="quest-intro-question">{text0}</h1>
          {altText && <p className="quest-alt">{altText}</p>}
          <p className="quest-meta"><Clock size={16} /> {plural(d.common.aboutMinutes, question.minutes)} · {f.noWrong}</p>
          <div className="quest-flow-actions">
            {isChallenge && altText ? (
              <>
                <button className="btn btn--primary btn--lg btn--block" onClick={() => { setThinking(false); setStep("write"); }}>{f.challengeDo} <ArrowRight size={20} /></button>
                <button className="btn btn--white btn--lg btn--block" onClick={() => { setThinking(true); setStep("write"); }}>{f.challengeThink}</button>
                <button className="btn btn--text" onClick={close}>{f.challengeLater}</button>
              </>
            ) : (
              <>
                <button className="btn btn--primary btn--lg btn--block" onClick={() => setStep("write")}>{f.ready} <ArrowRight size={20} /></button>
                <button className="btn btn--text" onClick={close}>{f.later}</button>
              </>
            )}
            {onSetAside && (
              <div className="quest-set-aside">
                {bankQ?.depth === 1 && <button className="btn btn--text btn--sm" disabled={settingAside} onClick={() => setAside("not_this_time")}>{f.notThisTime}</button>}
                <button className="btn btn--text btn--sm" disabled={settingAside} onClick={() => setAside("swapped")}>{f.askAnother}</button>
              </div>
            )}
          </div>
        </div>
      )}

      {step === "write" && (
        <div className="quest-flow-body quest-write" key="write">
          <span className="eyebrow">{topic}</span>
          <h1 className="quest-write-question">{heading}</h1>
          {altText && !thinking && <p className="quest-alt">{altText}</p>}
          {lookBack && lookBack.length > 0 && (
            <details className="look-back" open={lookBack.some(g => g.key === "pair") || lookBack.reduce((n, g) => n + g.items.length, 0) <= 7}>
              <summary>{f.lookBackTitle}</summary>
              <p className="muted">{f.lookBackIntro}</p>
              {lookBack.map(g => (
                <div key={String(g.key)} className="look-back-group">
                  <span className="shared-progress-label">{g.key === "pair" ? f.lookBackPair : t(f.lookBackWeek, { n: g.key })}</span>
                  <ul>
                    {g.items.map(i => (
                      <li key={i.day}><small>{t(d.journey.day, { n: i.day })} · {i.question}</small><p>{i.answer}</p></li>
                    ))}
                  </ul>
                  {g.key === "pair" && <p className="look-back-ask">{f.lookBackThreeWords}</p>}
                </div>
              ))}
            </details>
          )}
          {existing && <p className="note"><Check size={15} /> {t(f.answeredOn, { date: date(existing.date) })}</p>}
          {choiceList && (
            <div className="answer-choices" role="group" aria-label={f.choicesLabel}>
              <span className="shared-progress-label">{bankQ?.choices === "scale" ? f.scaleLabel : f.choicesLabel}</span>
              <div className={bankQ?.choices === "scale" ? "answer-choices-scale" : "answer-choices-list"}>
                {choiceList.map(c => (
                  <button key={c} type="button" className={`chip${choice === c ? " is-active" : ""}`} aria-pressed={choice === c} onClick={() => setChoice(choice === c ? "" : c)}>
                    {bankQ?.choices === "scale" && c.endsWith("/10") ? c.slice(0, -3) : c}
                  </button>
                ))}
              </div>
            </div>
          )}
          <label className="sr-only" htmlFor="answer">{f.answerLabel}</label>
          <textarea
            id="answer"
            ref={textRef}
            className="answer-box"
            value={text}
            onChange={e => setText(e.target.value)}
            placeholder={choiceList ? f.choiceMore : f.placeholder}
            aria-describedby="answer-hint"
            rows={choiceList ? 3 : 6}
            maxLength={2000}
          />
          <div className="answer-hint" id="answer-hint"><Lock size={13} /> {d.privacy.answerHint}</div>
          <BerripopReaction mood={moodFor[writeKey]} message={berripopSays(d, writeKey, question.id)} size={52} className="quest-reaction" />

          {!isChallenge && (prompts.length > 0 || ai) && followUp !== "closed" && (quiet ? (
            <button type="button" className="btn btn--text nudges-quiet" onClick={() => setFollowUp("open")}><Lightbulb size={16} /> {f.deeperTitle}</button>
          ) : (
            <div className="nudges">
              <span className="nudges-title"><Lightbulb size={16} /> {f.deeperTitle} <em>{context.kind !== "bonus" && !existing?.reflection ? t(f.optionalXp, { n: XP_RULES.reflection }) : f.optional}</em></span>
              {prompts.length > 0 && !(prompt && prompts.includes(prompt)) && !(prompt && prompt === aiQuestion) && (
                <div className="follow-up-card">
                  <p className="follow-up-question">{prompts[promptIndex % prompts.length]}</p>
                  <div className="chip-row">
                    <button type="button" className="chip" onClick={() => { setPrompt(prompts[promptIndex % prompts.length]); window.requestAnimationFrame(() => reflectionRef.current?.focus()); }}>{f.followUpWrite}</button>
                    {promptIndex < prompts.length - 1 && <button type="button" className="chip" onClick={() => setPromptIndex(i => i + 1)}>{f.followUpAnother}</button>}
                    <button type="button" className="chip" onClick={() => { const n = declined + 1; setDeclined(n); writeDeclined(n); setFollowUp("closed"); }}>{f.followUpEnough}</button>
                  </div>
                </div>
              )}
              {prompt && prompts.includes(prompt) && (
                <div className="chip-row">
                  <button type="button" className="chip is-active" aria-pressed onClick={() => setPrompt("")}>{prompt}</button>
                </div>
              )}
              {ai && <AiFollowUp ai={ai} draft={answer} suggestion={aiQuestion} onSuggestion={setAiQuestion} selected={!!aiQuestion && prompt === aiQuestion} onUse={chooseAiQuestion} />}
              {prompt && (
                <textarea ref={reflectionRef} className="answer-box answer-box--small" aria-label={prompt} value={reflection} onChange={e => setReflection(e.target.value)} placeholder={prompt} rows={3} maxLength={1000} />
              )}
            </div>
          ))}

          <div className="quest-flow-actions">
            {!ready && answer.length > 0 && <p className="field-hint" role="status">{d.validation.answerTooShort}</p>}
            <button className="btn btn--primary btn--lg btn--block" disabled={!ready} onClick={() => setStep("save")}>
              {d.common.continue} <ArrowRight size={20} />
            </button>
          </div>
        </div>
      )}

      {step === "save" && (
        <div className="quest-flow-body quest-save" key="save">
          <BerripopReaction mood="happy" message={berripopSays(d, "quest.save", question.id)} size={88} layout="stack" />
          <h1>{f.saveTitle}</h1>
          <p className="muted">{f.saveSubtitle}</p>
          <div className="choice-list" role="radiogroup" aria-label={f.visibility}>
            <button type="button" role="radio" aria-checked={!share} disabled={alreadyShared} className={`choice ${!share ? "is-active" : ""}`} onClick={() => setShare(false)}>
              <span className="choice-icon tone-purple"><Lock size={22} /></span>
              <span><strong>{f.justMe}</strong><small>{f.justMeBody}</small></span>
            </button>
            <button type="button" role="radio" aria-checked={share} disabled={!canShare} className={`choice ${share ? "is-active" : ""}`} onClick={() => setShare(true)}>
              <span className="choice-icon tone-coral"><Users size={22} /></span>
              <span>
                <strong>{f.withCircle}</strong>
                <small>{alreadyShared ? f.alreadyShared : canShare ? t(f.circleCanRead, { names: circleNames.join(", ") }) : f.inviteToShare}</small>
              </span>
            </button>
          </div>
          {personal && canShare && !alreadyShared && <p className="note quest-share-note">{f.personalShare}</p>}
          <div className="quest-flow-actions">
            <button className="btn btn--primary btn--lg btn--block" disabled={saving} onClick={save}>
              {existing ? f.saveChanges : share ? f.saveShare : f.saveAnswer} <Check size={20} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/** How many times in a row the member chose "that's enough" (a per-device convenience; fine to lose). */
const DECLINED_KEY = "berripop.followUpDeclined";
function readDeclined(): number {
  try { return Number(window.localStorage.getItem(DECLINED_KEY)) || 0; } catch { return 0; }
}
function writeDeclined(n: number) {
  try { window.localStorage.setItem(DECLINED_KEY, String(n)); } catch { /* private mode: fine */ }
}
