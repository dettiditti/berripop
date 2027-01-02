"use client";

import type { ReactNode } from "react";
import { CalendarHeart, Dices, Map as MapIcon, MessageCircleHeart, StickyNote, UserPlus } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { TOGETHER_COPY } from "@/lib/togetherScreen";
import { BerriStill } from "../berripop/BerriVideo";

/** Nobody is here yet: the invitation, and what the two of them get. `children`: other ways in (a code, a named circle). */
export default function TogetherInvite({ onInvite, children }: { onInvite: () => void; children?: ReactNode }) {
  const { locale } = useI18n();
  const c = TOGETHER_COPY[locale === "en" ? "en" : "hu"];
  const gives: { icon: ReactNode; tone: string; text: string; sub?: string }[] = [
    { icon: <MessageCircleHeart size={20} />, tone: "coral", text: c.giveList.question },
    { icon: <Dices size={20} />, tone: "sky", text: c.giveList.game, sub: c.giveList.gameSub },
    { icon: <StickyNote size={20} />, tone: "coral", text: c.giveList.notes },
    { icon: <MapIcon size={20} />, tone: "mint", text: c.giveList.path },
    { icon: <CalendarHeart size={20} />, tone: "sun", text: c.giveList.counters },
  ];
  return (
    <>
      <section className="together-hero together-hero--alone" aria-labelledby="together-invite-title">
        <BerriStill pose="joy" className="together-berri" />
        <h2 id="together-invite-title">{c.aloneHead}</h2>
        <p>{c.aloneBody}</p>
        <button type="button" className="btn btn--primary btn--lg btn--block" onClick={onInvite}><UserPlus size={18} aria-hidden /> {c.invite}</button>
        {children}
      </section>
      <section className="stack-sm" aria-labelledby="together-gives">
        <h2 id="together-gives" className="self-title">{c.gives}</h2>
        <ul className="card card--tight self-rows">
          {gives.map(g => <li key={g.text} className="self-row"><span className={`self-row-icon row-tone-${g.tone}`} aria-hidden>{g.icon}</span><span><strong>{g.text}</strong>{g.sub && <small className="muted">{g.sub}</small>}</span></li>)}
        </ul>
      </section>
    </>
  );
}
