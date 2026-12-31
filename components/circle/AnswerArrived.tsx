"use client";

import { useState } from "react";
import { ArrowRight, X } from "lucide-react";
import { kindIcon } from "@/lib/circle/details";
import { markAnswersRead, newsKey } from "@/lib/circle/readAnswers";
import type { CircleNewsDTO } from "@/lib/domain/types";
import type { View } from "@/lib/domain/view";
import { useI18n } from "@/lib/i18n/client";
import { questionText } from "@/lib/i18n/content";
import { switchCircleAction, trackAction } from "@/lib/server/actions";
import BerripopMascot from "../berripop/BerripopMascot";
import type { Run } from "../screens/types";
import { useCircleNews } from "./useCircleNews";

/**
 * "Bence is válaszolt" at the top of Today: someone shared an answer, in any of
 * the member's circles. It names the circle when there are several, and opening
 * it goes to that circle first. It goes away once opened (or closed), and the
 * next unread one takes its place. An answer still waiting for the member's own
 * one shows here only from another circle; the open circle's is on the question card.
 */
export default function AnswerArrived({ view, run, onOpen }: { view: View; run: Run; onOpen: (ref: string) => void }) {
  const { d, t } = useI18n();
  const c = d.answerArrived;
  const [busy, setBusy] = useState(false);
  const news = useCircleNews(view);
  const words = (n: CircleNewsDTO) => {
    const q = view.question(n.questionRef);
    return n.customText ?? (q ? questionText(q, d) : null);
  };
  const item = news.find(n => words(n));
  if (!item) return null;
  const circles = view.snapshot.circles;
  const from = circles.length > 1 ? circles.find(x => x.id === item.circleId) : undefined;
  const close = () => markAnswersRead(view.me.id, [newsKey(item)]);

  async function open(n: CircleNewsDTO) {
    if (n.circleId !== view.circle?.id) {
      setBusy(true);
      const r = await run(switchCircleAction(n.circleId));
      setBusy(false);
      if (!r) return;
    }
    void trackAction("partner_answer_opened").catch(() => {});
    markAnswersRead(view.me.id, [newsKey(n)]);
    onOpen(n.questionRef);
  }

  return (
    <section className="card answer-arrived" aria-labelledby="answer-arrived-title">
      <button type="button" className="icon-btn answer-arrived-close" aria-label={d.common.close} onClick={close}><X size={18} /></button>
      <div className="heard-from-head">
        <BerripopMascot size={52} mood="excited" motion="none" />
        <div>
          {from && <span className="eyebrow"><span aria-hidden>{kindIcon(from.kind)}</span> {from.name}</span>}
          <h2 id="answer-arrived-title">{t(item.locked ? c.titleLocked : c.title, { name: item.authorName || c.someone })}</h2>
        </div>
      </div>
      <p>{words(item)}</p>
      <button type="button" className="btn btn--primary btn--block" disabled={busy} aria-busy={busy} onClick={() => void open(item)}>{item.locked ? c.answerToo : c.open} <ArrowRight size={18} /></button>
    </section>
  );
}
