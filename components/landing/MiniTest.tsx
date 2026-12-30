"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, Lock, Smartphone } from "lucide-react";
import { readSource } from "@/lib/attribution";
import { useI18n } from "@/lib/i18n/client";
import { appStoreLink } from "@/lib/native";
import { RELATIONSHIP_COPY } from "@/lib/relationship/copy";
import { saveMini } from "@/lib/relationship/miniTest";
import { MINI_ATTACHMENT_ITEMS, scoreMiniAttachment } from "@/lib/relationship/scoring";
import type { Likert } from "@/lib/relationship/types";
import { trackAction } from "@/lib/server/actions";
import { BerriStill } from "../berripop/BerriVideo";
import BerripopMascot from "../berripop/BerripopMascot";
import { trackAppStoreClick } from "./AppDownload";

const ADVANCE_MS = 220;

/** Anonymous step counts with the link tag as context (tiktok, …, or direct); once per tab. */
function step(event: "mini_test_started" | "mini_test_completed" | "mini_test_signup_clicked") {
  const key = `berripop.mini.${event}`;
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
  } catch {
    // Without storage it is simply counted.
  }
  void trackAction(event, readSource() ?? "direct").catch(() => {});
}

/**
 * berripop.com/teszt: six statements of the attachment test (one per area),
 * a first direction right away, and the full result after a free sign-up. The
 * answers stay in this browser (lib/relationship/miniTest) and fill in the
 * full test in the app; nothing is sent, only anonymous step counts.
 * On an iPhone the result offers the app first (sign-up is easiest there), and
 * carrying on in the browser second.
 */
export default function MiniTest({ inApp, iphone = false }: { inApp: boolean; iphone?: boolean }) {
  const { d, locale } = useI18n();
  const m = d.miniTest;
  const a = RELATIONSHIP_COPY[locale].attach;
  const total = MINI_ATTACHMENT_ITEMS.length;
  const [phase, setPhase] = useState<"intro" | "quiz" | "result">("intro");
  const [answers, setAnswers] = useState<Likert[]>([]);
  const [i, setI] = useState(0);
  const timer = useRef<number | null>(null);
  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);

  function begin() {
    step("mini_test_started");
    setAnswers([]);
    setI(0);
    setPhase("quiz");
  }

  function pick(v: Likert) {
    const next = [...answers];
    next[i] = v;
    setAnswers(next);
    timer.current = window.setTimeout(() => {
      if (i < total - 1) return setI(i + 1);
      saveMini(next);
      step("mini_test_completed");
      setPhase("result");
      window.scrollTo({ top: 0 });
    }, ADVANCE_MS);
  }

  return (
    <main className="mini-test">
      <header className="mini-test-head">
        <Link className="auth-brand" href="/"><BerripopMascot mood="happy" size={36} motion="none" /><span>berripop</span></Link>
      </header>

      {phase === "intro" && (
        <section className="card mini-test-card">
          <BerriStill pose="wonder" className="mini-test-berri" />
          <span className="eyebrow">{m.eyebrow}</span>
          <h1>{m.title}</h1>
          <p className="muted">{m.body}</p>
          <button type="button" className="btn btn--primary btn--lg btn--block" onClick={begin}>{m.start} <ArrowRight size={18} /></button>
          <small className="muted mini-test-note"><Lock size={12} /> {m.privacy}</small>
        </section>
      )}

      {phase === "quiz" && (
        <section className="card rel-quiz mini-test-card" aria-labelledby="mini-q">
          <button type="button" className="btn btn--text world-back" onClick={() => (i === 0 ? setPhase("intro") : setI(i - 1))}><ArrowLeft size={16} /> {m.back}</button>
          <div className="rel-quiz-progress">
            <span className="rel-quiz-progress-bar" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={answers.filter(Boolean).length}><i style={{ width: `${(answers.filter(Boolean).length / total) * 100}%` }} /></span>
            <small>{m.progress(i + 1, total)}</small>
          </div>
          <h2 id="mini-q" className="rel-quiz-q">{a.items[MINI_ATTACHMENT_ITEMS[i]]}</h2>
          <div className="rel-likert" role="radiogroup" aria-labelledby="mini-q">
            {([1, 2, 3, 4, 5] as const).map(v => (
              <button key={v} type="button" role="radio" aria-checked={answers[i] === v} className={`rel-likert-option ${answers[i] === v ? "is-on" : ""}`} onClick={() => pick(v)}>
                <i aria-hidden className={`rel-likert-dot rel-likert-dot--${v}`} />
                <span>{a.scale[v - 1]}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {phase === "result" && <Result answers={answers} inApp={inApp} appFirst={iphone && !inApp} onAgain={begin} />}
    </main>
  );
}

function Result({ answers, inApp, appFirst, onAgain }: { answers: Likert[]; inApp: boolean; appFirst: boolean; onAgain: () => void }) {
  const { d, locale } = useI18n();
  const m = d.miniTest;
  const a = RELATIONSHIP_COPY[locale].attach;
  const r = scoreMiniAttachment(answers);
  const p = r.main ? a.patterns[r.main] : null;
  return (
    <section className="card mini-test-card mini-test-result" aria-live="polite">
      <BerriStill pose="care" className="mini-test-berri" />
      <span className="eyebrow">{m.resultEyebrow}</span>
      <h1>{p ? m.resultTitle(p.name) : m.mixedTitle}</h1>
      <p>{p ? `${p.short} ${p.body}` : m.mixedBody}</p>

      <div className="mini-test-locked">
        <h2><Lock size={16} /> {m.lockedTitle}</h2>
        <ul>{m.locked.map(x => <li key={x}><Check size={16} strokeWidth={3} aria-hidden /> {x}</li>)}</ul>
      </div>

      {appFirst && (
        <>
          <a className="btn btn--primary btn--lg btn--block" href={appStoreLink("mini_test")} target="_blank" rel="noopener" onClick={() => trackAppStoreClick("mini_test")}>
            <Smartphone size={18} /> {m.ctaIphone}
          </a>
          <small className="muted mini-test-note">{m.ctaIphoneNote}</small>
        </>
      )}

      <Link className={`btn btn--block ${appFirst ? "btn--ghost" : "btn--primary btn--lg"}`} href="/sign-up" onClick={() => step("mini_test_signup_clicked")}>{appFirst ? m.ctaWeb : m.cta} <ArrowRight size={18} /></Link>
      <small className="muted mini-test-note">{m.ctaNote}</small>

      {!inApp && !appFirst && (
        <>
          <a className="btn btn--ghost btn--block" href={appStoreLink("mini_test")} target="_blank" rel="noopener" onClick={() => trackAppStoreClick("mini_test")}>
            <Smartphone size={16} /> {m.iphone}
          </a>
          <small className="muted mini-test-note">{m.iphoneNote}</small>
        </>
      )}

      <p className="muted mini-test-fine">{m.notLabel}</p>
      <button type="button" className="btn btn--text btn--inline" onClick={onAgain}>{m.again}</button>
    </section>
  );
}
