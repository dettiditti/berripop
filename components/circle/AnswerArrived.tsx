"use client";

import { useState } from "react";
import { markAnswersRead, newsKey } from "@/lib/circle/readAnswers";
import type { CircleNewsDTO } from "@/lib/domain/types";
import type { View } from "@/lib/domain/view";
import { useI18n } from "@/lib/i18n/client";
import { questionText } from "@/lib/i18n/content";
import { switchCircleAction, trackAction } from "@/lib/server/actions";
import BerripopMascot from "../berripop/BerripopMascot";
import HomeNotice from "../home/HomeNotice";
import type { Run } from "../screens/types";
import { useCircleNews } from "./useCircleNews";

/**
 * "Bence is válaszolt" at the top of Today: someone shared an answer, in any of
 * the member's circles. It names the circle when there are several, and opening
 * it goes to that circle first. It goes away once opened (or closed), and the
 * next unread one takes its place. An answer still waiting for the member's own
 * one shows here too, except to today's question: that is on the question card.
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

  const title = t(item.locked ? c.titleLocked : c.title, { name: item.authorName || c.someone });
  return <HomeNotice icon={<BerripopMascot size={40} mood="excited" motion="none" />} title={from ? `${title} · ${from.name}` : title} sub={words(item) ?? ""} busy={busy} onOpen={() => void open(item)} onClose={close} />;
}
