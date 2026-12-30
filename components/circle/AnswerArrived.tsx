"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { ArrowRight, X } from "lucide-react";
import { freshAnswers, markAnswersRead, onAnswersRead, parseReadAnswers, readAnswersRaw } from "@/lib/circle/readAnswers";
import type { View } from "@/lib/domain/view";
import { useI18n } from "@/lib/i18n/client";
import { questionText } from "@/lib/i18n/content";
import { trackAction } from "@/lib/server/actions";
import BerripopMascot from "../berripop/BerripopMascot";

/**
 * "Bence is válaszolt" at the top of Today: someone shared their answer to a
 * question this member answered too. It goes away once opened (or closed), and
 * the next unread one takes its place.
 */
export default function AnswerArrived({ view, onOpen }: { view: View; onOpen: (ref: string) => void }) {
  const { d, t } = useI18n();
  const c = d.answerArrived;
  const me = view.me.id;
  const raw = useSyncExternalStore(onAnswersRead, () => readAnswersRaw(me), () => "");
  // Read the clock after mounting, so the server render and the first paint agree.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => setNow(Date.now()), [view]);
  if (now === null || !view.circle) return null;

  const answer = freshAnswers(view.circle.sharedAnswers, parseReadAnswers(raw), now).find(a => view.question(a.questionRef));
  const question = answer && view.question(answer.questionRef);
  if (!answer || !question) return null;

  function open(id: string, ref: string) {
    void trackAction("partner_answer_opened").catch(() => {});
    markAnswersRead(me, [id]);
    onOpen(ref);
  }

  return (
    <section className="card answer-arrived" aria-labelledby="answer-arrived-title">
      <button type="button" className="icon-btn answer-arrived-close" aria-label={d.common.close} onClick={() => markAnswersRead(me, [answer.id])}><X size={18} /></button>
      <div className="heard-from-head">
        <BerripopMascot size={52} mood="excited" motion="none" />
        <h2 id="answer-arrived-title">{t(c.title, { name: view.memberName(answer.authorId) })}</h2>
      </div>
      <p>{questionText(question, d)}</p>
      <button type="button" className="btn btn--primary btn--block" onClick={() => open(answer.id, answer.questionRef)}>{c.open} <ArrowRight size={18} /></button>
    </section>
  );
}
