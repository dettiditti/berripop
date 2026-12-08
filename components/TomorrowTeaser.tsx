"use client";

import { useEffect, useState } from "react";
import { Sunrise } from "lucide-react";
import { resolveQuestion } from "@/lib/domain/rules";
import { useI18n } from "@/lib/i18n/client";
import { questionText } from "@/lib/i18n/content";
import { tomorrowQuestionAction } from "@/lib/server/actions";
import { BerriStill } from "./berripop/BerriVideo";

/** How many words of tomorrow's question show; the rest stays blurred until tomorrow. */
const SHOWN_WORDS = 3;

/**
 * On a new member's first days, once they have done something today: Berri has
 * already picked tomorrow's question and shows its first words. A reason to
 * come back, with no AI and no cost; tomorrow it is really that question.
 */
export default function TomorrowTeaser() {
  const { d } = useI18n();
  const t = d.tomorrowTeaser;
  const [text, setText] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    tomorrowQuestionAction()
      .then(r => {
        if (!live || !r.ok) return;
        const q = resolveQuestion(r.ref, null);
        if (q) setText(questionText(q, d));
      })
      .catch(() => {});
    return () => { live = false; };
  }, [d]);

  if (!text) return null;
  const words = text.split(/\s+/);
  const shown = words.slice(0, SHOWN_WORDS).join(" ");
  const hidden = words.slice(SHOWN_WORDS).join(" ");
  return (
    <section className="card tomorrow-teaser" aria-labelledby="tomorrow-title">
      <BerriStill pose="wonder" className="tomorrow-teaser-berri" />
      <div className="tomorrow-teaser-copy">
        <span className="eyebrow"><Sunrise size={13} /> {t.eyebrow}</span>
        <h2 id="tomorrow-title">{t.title}</h2>
        <p className="tomorrow-teaser-q">
          {shown}{hidden && <> <span className="tomorrow-teaser-blur" aria-hidden>{hidden}</span><span className="sr-only">…</span></>}
        </p>
        <small className="muted">{t.opens}</small>
      </div>
    </section>
  );
}
