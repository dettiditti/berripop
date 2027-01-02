"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Bookmark, Check, HeartHandshake, Languages, LibraryBig, Route } from "lucide-react";
import { questThemes } from "@/lib/content";
import type { QuestTheme } from "@/lib/types";
import { useI18n } from "@/lib/i18n/client";
import type { RelationshipState } from "@/lib/relationship/types";
import { SELF_COPY, type ExploreStart, type RelStart } from "@/lib/selfScreen";
import { getRelationshipStateAction } from "@/lib/server/actions";
import { BerriStill, type BerriPose } from "../berripop/BerriVideo";
import BerripopMascot from "../berripop/BerripopMascot";
import { RowButton } from "../Fold";
import { useRelCopy } from "../relationship/shared";
import type { ScreenProps } from "./types";

type Props = Pick<ScreenProps, "view" | "go" | "relationshipEnabled"> & {
  openRelationship: (start: RelStart) => void;
  openQuestions: (start: ExploreStart) => void;
  /** Sample state for the local preview; otherwise loaded here. */
  initial?: RelationshipState;
};

/** How Berri feels about each topic. */
const POSES: Record<QuestTheme, BerriPose> = { discover: "wonder", feel: "care", connect: "hi", recharge: "calm", grow: "celebrate" };

/**
 * Önismeret: the tests, the questions by topic and the relationship tools in
 * one place, each saying whether it is free. The cards work right away; the
 * member's results and the switched-on extras appear once their state loads.
 */
export default function SelfScreen({ view, go, relationshipEnabled, openRelationship, openQuestions, initial }: Props) {
  const { d, locale } = useI18n();
  const c = SELF_COPY[locale === "en" ? "en" : "hu"];
  const rel = useRelCopy();
  const [state, setState] = useState<RelationshipState | null>(initial ?? null);
  useEffect(() => {
    if (!relationshipEnabled || initial) return;
    let live = true;
    // Not counted as opening the Kapcsolati világ: only its own screen is.
    getRelationshipStateAction().then(r => { if (live && r.ok) setState(r.state); }).catch(() => {});
    return () => { live = false; };
  }, [relationshipEnabled, initial]);

  // Their state knows about a running trial of the relationship tools too; until it loads, the plan decides.
  const free = state ? !state.premium : view.snapshot.account.entitlements.tier === "free";
  const love = state?.loveLanguage;
  const attach = state?.attachment;
  const loveDone = love ? rel.love.langs[love.result.top[0]].name : null;
  const attachDone = attach ? (attach.result.main ? rel.attach.patterns[attach.result.main].name : rel.attach.mixedShort) : null;
  const premium = free ? <span className="tag">{c.premium}</span> : null;

  return (
    <div className="stack self-screen">
      <header className="page-head">
        <div>
          <span className="eyebrow">{c.eyebrow}</span>
          <h1>{c.title}</h1>
          <p>{c.intro}</p>
        </div>
      </header>

      {relationshipEnabled && (
        <section className="stack-sm" aria-labelledby="self-tests">
          <h2 id="self-tests" className="self-title">{c.tests}</h2>
          <div className="self-tests">
            <button type="button" className="self-test self-test--love lift" onClick={() => openRelationship("love")}>
              <strong>{c.love}</strong><small>{loveDone ? c.result : c.loveSub}</small>
              {loveDone ? <span className="self-done"><Check size={13} strokeWidth={3} aria-hidden /> {loveDone}</span> : <span className="tag self-free">{c.free}</span>}
              <BerriStill pose="joy" className="self-berri" />
            </button>
            <button type="button" className="self-test self-test--attach lift" onClick={() => openRelationship("attach")}>
              <strong>{c.attach}</strong><small>{attachDone ? c.result : c.attachSub}</small>
              {attachDone ? <span className="self-done"><Check size={13} strokeWidth={3} aria-hidden /> {attachDone}</span> : <span className="tag self-free">{c.free}</span>}
              <BerriStill pose="wonder" className="self-berri" />
            </button>
          </div>
          {state?.snapshotEnabled && (
            <button type="button" className="self-snap lift" onClick={() => openRelationship("snap")}>
              <span><strong>{c.snap}</strong><small>{c.snapSub}</small>{free && <span className="tag tag--sun">{c.premium}</span>}</span>
              <BerripopMascot pair mood="excited" size={72} />
            </button>
          )}
        </section>
      )}

      <section className="stack-sm" aria-labelledby="self-questions">
        <h2 id="self-questions" className="self-title">{c.questions}</h2>
        <div className="self-themes">
          {questThemes.map(theme => (
            <button key={theme} type="button" className={`self-theme self-theme--${theme} lift`} onClick={() => openQuestions({ tab: "browse", theme })}>
              <span><strong>{d.themes[theme].name}</strong><small>{d.themes[theme].tagline}</small></span>
              <BerriStill pose={POSES[theme]} className="self-theme-berri" />
            </button>
          ))}
        </div>
        <div className="card card--tight self-rows">
          <RowButton icon={<Bookmark size={20} />} tone="coral" title={c.saved} sub={c.savedSub} onClick={() => openQuestions({ tab: "saved", theme: "all" })} />
          <RowButton icon={<LibraryBig size={20} />} title={c.all} sub={c.allSub} onClick={() => openQuestions({ tab: "browse", theme: "all" })} />
        </div>
      </section>

      {relationshipEnabled && (
        <section className="stack-sm" aria-labelledby="self-tools">
          <h2 id="self-tools" className="self-title">{c.tools}</h2>
          <div className="card card--tight self-rows">
            <button type="button" className="self-row" onClick={() => openRelationship("translator")}>
              <span className="self-row-icon" aria-hidden><Languages size={20} /></span>
              <span><strong>{c.translator}</strong><small className="muted">{c.translatorSub}</small></span>
              {free && state ? (state.freeTranslationLeft ? <span className="tag tag--sun">{c.freeOnce}</span> : premium) : null}
              <ArrowRight size={17} aria-hidden />
            </button>
            <button type="button" className="self-row" onClick={() => openRelationship("trigger")}>
              <span className="self-row-icon" aria-hidden><Route size={20} /></span>
              <span><strong>{c.trigger}</strong><small className="muted">{c.triggerSub}</small></span>
              {premium}
              <ArrowRight size={17} aria-hidden />
            </button>
            <button type="button" className="self-row" onClick={() => go("relationship")}>
              <span className="self-row-icon" aria-hidden><HeartHandshake size={20} /></span>
              <span><strong>{c.more}</strong><small className="muted">{c.moreSub}</small></span>
              <ArrowRight size={17} aria-hidden />
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
