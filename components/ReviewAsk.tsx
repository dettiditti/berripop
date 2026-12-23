"use client";

import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { isNativeApp } from "@/lib/native";
import { homeScreen } from "@/lib/nativeBridge";
import { readReviewState, REVIEW_COPY, REVIEW_KEY, REVIEW_URL, reviewAskDue, reviewDismissed, reviewDone, type ReviewState } from "@/lib/reviewAsk";
import { trackAction } from "@/lib/server/actions";

/** The App Store review card on Today (lib/reviewAsk). Renders nothing until it is due on this device. */
export default function ReviewAsk({ activeDates, doneToday, today }: { activeDates: Iterable<string>; doneToday: boolean; today: string }) {
  const { locale } = useI18n();
  const c = REVIEW_COPY[locale === "en" ? "en" : "hu"];
  const [state, setState] = useState<ReviewState | null>(null);

  useEffect(() => {
    let raw: string | null = null;
    try { raw = window.localStorage.getItem(REVIEW_KEY); } catch { /* private mode */ }
    const s = readReviewState(raw);
    if (!reviewAskDue({ inApp: isNativeApp(navigator.userAgent), activeDates, doneToday, today, state: s })) return;
    // App 1.2+: the first time Apple's own stars, right in the app. The card with the link stays for a later time,
    // as iOS may decide not to show its window.
    const review = homeScreen()?.review;
    if (review && !s.native) {
      try { window.localStorage.setItem(REVIEW_KEY, JSON.stringify({ ...s, native: true, last: today })); } catch { return; }
      void review().catch(() => {});
      void trackAction("review_native_asked").catch(() => {});
      return;
    }
    setState(s);
    void trackAction("review_ask_shown").catch(() => {});
    // Decided once per visit and day.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [today, doneToday]);

  if (!state) return null;

  const save = (s: ReviewState) => { try { window.localStorage.setItem(REVIEW_KEY, JSON.stringify(s)); } catch { /* private mode */ } };

  return (
    <section className="card review-ask" aria-labelledby="review-ask-title">
      <span className="review-ask-stars" aria-hidden>{[0, 1, 2, 3, 4].map(i => <Star key={i} size={18} fill="currentColor" strokeWidth={0} />)}</span>
      <h2 id="review-ask-title">{c.title}</h2>
      <p>{c.body}</p>
      <div className="row-gap">
        <a className="btn btn--primary btn--sm" href={REVIEW_URL} target="_blank" rel="noopener" onClick={() => { save(reviewDone(state, today)); void trackAction("review_ask_clicked").catch(() => {}); window.setTimeout(() => setState(null), 400); }}>{c.cta}</a>
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => { save(reviewDismissed(state, today)); void trackAction("review_ask_dismissed").catch(() => {}); setState(null); }}>{c.later}</button>
      </div>
    </section>
  );
}
