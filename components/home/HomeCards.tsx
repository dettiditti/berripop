"use client";

import { useEffect, useState } from "react";
import { HOME_COPY, suggestFor, type Suggestion } from "@/lib/homeLayout";
import { useI18n } from "@/lib/i18n/client";
import { SELF_COPY, type ExploreStart, type RelStart } from "@/lib/selfScreen";
import { getRelationshipStateAction } from "@/lib/server/actions";
import { BerriStill } from "../berripop/BerriVideo";
import CalmButton from "../calm/CalmButton";

// What was suggested last, so coming back to Today does not start with an empty card.
let last: { member: string; what: Suggestion } | null = null;

/** The two picture cards under the day's steps: a calm moment, and one thing worth trying next. */
export default function HomeCards({ memberId, relationshipEnabled, openRelationship, openQuestions }: {
  memberId: string;
  relationshipEnabled?: boolean;
  openRelationship: (start: RelStart) => void;
  openQuestions: (start: ExploreStart) => void;
}) {
  const { locale } = useI18n();
  const l = locale === "en" ? "en" : "hu";
  const c = HOME_COPY[l];
  const s = SELF_COPY[l];
  const [what, setWhat] = useState<Suggestion | null>(() => (!relationshipEnabled ? "questions" : last?.member === memberId ? last.what : null));
  useEffect(() => {
    if (!relationshipEnabled) return;
    let live = true;
    const show = (w: Suggestion) => { if (live) { last = { member: memberId, what: w }; setWhat(w); } };
    getRelationshipStateAction().then(r => show(suggestFor(r.ok ? r.state : null))).catch(() => show("questions"));
    return () => { live = false; };
  }, [relationshipEnabled, memberId]);

  return (
    <div className="self-tests">
      <CalmButton from="home" picture />
      {what === null ? <span className="self-test self-test--love" aria-hidden /> : what === "questions" ? (
        <button type="button" className="self-test self-test--love lift" onClick={() => openQuestions({ tab: "browse", theme: "all" })}>
          <strong>{c.questions}</strong><small>{c.questionsSub}</small>
          <BerriStill pose="wonder" className="self-berri" />
        </button>
      ) : (
        <button type="button" className={`self-test self-test--${what} lift`} onClick={() => openRelationship(what)}>
          <strong>{what === "love" ? s.love : s.attach}</strong><small>{what === "love" ? s.loveSub : s.attachSub}</small>
          <span className="tag self-free">{s.free}</span>
          <BerriStill pose={what === "love" ? "care" : "wonder"} className="self-berri" />
        </button>
      )}
    </div>
  );
}
