"use client";

import { useEffect, useState } from "react";
import { Check, Gift, Lock, Star } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { hapticSuccess } from "@/lib/nativeBridge";
import { trackAction } from "@/lib/server/actions";
import type { TodaySurprise } from "@/lib/surprise";
import StarShower from "../StarShower";

const OPENED = "berripop.surpriseOpened";

/** The date whose box this phone has already opened (the stars are counted by the server either way). */
function openedOn(): string | null {
  try {
    return window.localStorage.getItem(OPENED);
  } catch {
    return null;
  }
}
function markOpened(today: string) {
  try {
    window.localStorage.setItem(OPENED, today);
  } catch {
    // Blocked storage: the box may offer its opening once more, which is harmless.
  }
}

/**
 * Berri's daily surprise on Today (lib/surprise): locked until the day's first
 * feeding, then a box to open once (on this phone) for a star, a star shower or
 * a short message from Berri. The stars are already in the balance once Berri
 * has eaten: opening is only the moment of seeing them.
 */
export default function SurpriseBox({ today, surprise }: { today: string; surprise: TodaySurprise }) {
  const { d, t } = useI18n();
  const s = d.berriHome.surprise;
  // Unknown until mounted (localStorage), so the server render and the first client render match.
  const [opened, setOpened] = useState<boolean | null>(null);
  const [revealed, setRevealed] = useState(false);
  useEffect(() => { setOpened(openedOn() === today); }, [today]);

  const reward = surprise.kind === "shower" ? t(s.shower, { n: surprise.stars }) : t(s.star, { n: surprise.stars });

  if (!surprise.fed) {
    return (
      <div className="berri-surprise is-waiting">
        <span className="berri-surprise-icon" aria-hidden><Gift size={20} strokeWidth={2.4} /><Lock size={11} strokeWidth={3} className="berri-surprise-lock" /></span>
        <span><b>{s.title}</b><br />{s.waiting}</span>
      </div>
    );
  }
  if (opened === null) return null;

  if (revealed) {
    return (
      <div className="berri-surprise is-revealed" role="status">
        {surprise.kind === "shower" && <StarShower />}
        <p className="berri-surprise-reward"><Star size={18} fill="currentColor" aria-hidden /> {reward}</p>
        {surprise.message !== null && <p className="berri-surprise-message">„{s.messages[surprise.message]}”</p>}
        <p className="berri-surprise-tomorrow">{s.tomorrow}</p>
        <button type="button" className="btn btn--ghost" onClick={() => setRevealed(false)}>{s.close}</button>
      </div>
    );
  }

  if (opened) {
    return (
      <p className="berri-surprise is-done">
        <Check size={16} strokeWidth={3} aria-hidden /> {t(s.done, { n: surprise.stars })} · {s.tomorrow}
      </p>
    );
  }

  return (
    <button
      type="button"
      className="berri-surprise is-ready"
      onClick={() => {
        markOpened(today);
        setOpened(true);
        setRevealed(true);
        hapticSuccess();
        void trackAction("surprise_opened", surprise.kind).catch(() => {});
      }}
    >
      <span className="berri-surprise-icon" aria-hidden><Gift size={22} strokeWidth={2.4} /></span>
      <span><b>{s.title}</b></span>
      <span className="pill">{s.open}</span>
    </button>
  );
}
