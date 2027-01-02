"use client";

import { useState } from "react";
import { ArrowRight, CalendarHeart, Crown, Heart, Info, Lock, LogOut, Map as MapIcon, MessageCircle, MessageCircleHeart, Plus, Settings2, ShieldCheck, Sparkles, Trash2, Trophy, UserMinus, UserPlus, Users } from "lucide-react";
import { counterWords, sharedCounter } from "@/lib/device/counterWidget";
import { milestoneDefs } from "@/lib/domain/rules";
import { useI18n } from "@/lib/i18n/client";
import { questionText } from "@/lib/i18n/content";
import {
  deleteCircleAction, leaveCircleAction, removeMemberAction, renameCircleAction, switchCircleAction,
} from "@/lib/server/actions";
import { openFold } from "@/lib/openFold";
import { dailyState, nameList, TOGETHER_COPY } from "@/lib/togetherScreen";
import BerripopMascot from "../berripop/BerripopMascot";
import Feed from "../Feed";
import Fold, { RowButton, RowGroup } from "../Fold";
import { Confirm } from "../Modals";
import { useNotes } from "../notes/NotesLayer";
import CirclePicker from "../circle/CirclePicker";
import GameCard from "../games/GameCard";
import CounterStrip from "../circle/CounterStrip";
import TogetherCard from "../circle/TogetherCard";
import TogetherInvite from "../circle/TogetherInvite";
import type { ScreenProps } from "./types";

/** How many shared moments show before "Mutasd mindet". */
const MOMENTS = 3;

/** Együtt: today's shared question first, then what the circle has together, then the circle itself (members, settings) in rows. */
export default function CircleScreen({ view, run, notify, go, startQuest, openQuestion, onInvite, onNewCircle, openJourney, gameRequest, gameOpened }: ScreenProps) {
  const { d, t, num, locale } = useI18n();
  const c = d.circle;
  const g = TOGETHER_COPY[locale === "en" ? "en" : "hu"];
  const { circle, facts } = view;
  const [name, setName] = useState(circle?.name ?? "");
  const [allMoments, setAllMoments] = useState(false);
  const notes = useNotes();
  // Közös út without a circle shows the setup instead (see the app shell).
  if (!circle) return null;
  const isOwner = circle.role === "owner";

  const others = circle.members.filter(m => !m.isMe);
  const alone = others.length === 0;

  const ref = circle.daily.questionRef;
  const question = view.question(ref);
  const state = dailyState(view.me.id, circle.daily.completedBy);
  const answered = nameList(others.filter(m => circle.daily.completedBy.includes(m.id)).map(m => m.name || "?"), g.and);
  const locked = view.sharedFor(ref).some(a => a.locked);

  const reached = milestoneDefs.filter(m => view.milestoneIds.has(m.id)).length;
  const counter = [...(circle.details?.dates ?? []), ...sharedCounter(circle)][0];
  const words = counter ? counterWords(counter, view.today, d.counters) : null;
  const counterLine = counter && words ? [words.n === null ? d.counters.today : num(words.n), words.unit, counter.title && `· ${counter.title}`].filter(Boolean).join(" ") : g.countersSub;

  return (
    <div className="stack">
      <header className="page-head">
        <div>
          <span className="eyebrow">{alone ? g.aloneEyebrow : c.eyebrow}</span>
          <h1>{circle.name}</h1>
        </div>
      </header>
      {/* Under the title: the top right corner belongs to the account button. */}
      <CirclePicker small view={view} run={run} onNew={onNewCircle} />

      {circle.details && !alone && <CounterStrip circle={circle} today={view.today} onOpen={() => openFold("circle-counters")} onAdd={() => openFold("circle-counters")} />}

      {alone ? <TogetherInvite onInvite={onInvite} /> : question && (
        <section className="together-hero" aria-labelledby="together-daily">
          <BerripopMascot pair mood="excited" size={104} className="together-pair" />
          <span className="eyebrow">{g.daily}</span>
          <h2 id="together-daily">{questionText(question, d)}</h2>
          <p>{state === "answer" ? (answered ? `${g.answered(answered)}${locked ? ` ${g.opensAfter}` : ""}` : g.nobody) : state === "wait" ? g.wait : `${g.answered(answered)} ${g.read}`}</p>
          {state === "answer"
            ? <button type="button" className="btn btn--primary btn--lg btn--block" onClick={() => startQuest(ref, { kind: "daily" })}>{g.answer} <ArrowRight size={18} aria-hidden /></button>
            : <button type="button" className={`btn ${state === "read" ? "btn--primary" : "btn--ghost"} btn--block`} onClick={() => openQuestion(ref)}>{g.look} <ArrowRight size={18} aria-hidden /></button>}
        </section>
      )}

      {!alone && <GameCard key={circle.id} circle={circle} account={view.snapshot.account} notify={notify} openRequest={gameRequest} onRequestDone={gameOpened} />}

      <RowGroup id="together-things" title={alone ? g.forOne : others.length === 1 ? g.forTwo : g.forMore}>
        {notes.canSend && <RowButton icon={<MessageCircleHeart size={20} />} tone="coral" title={g.note} sub={g.noteSub} onClick={() => notes.openComposer()} />}
        <RowButton icon={<MapIcon size={20} />} title={g.path} sub={g.pathSub(Object.keys(circle.sharedJourney).length)} onClick={() => openJourney("shared")} />
        {circle.details && (
          <Fold id="circle-counters" icon={<CalendarHeart size={20} />} tone="sun" title={g.counters} sub={counterLine}>
            <TogetherCard key={circle.id} circle={circle} account={view.snapshot.account} today={view.today} run={run} notify={notify} />
          </Fold>
        )}
        <Fold icon={<Trophy size={20} />} tone="mint" title={g.milestones} sub={g.milestonesSub(reached, milestoneDefs.length)}>
          <div className="stack-sm">
        {circle.members.length > 1 && <p className="muted">{t(d.today.dailyCircle, { done: circle.daily.completedBy.length, total: circle.members.length })}</p>}
        <div className="shared-progress">
          <span className="shared-progress-icon"><Sparkles size={18} /></span>
          <div className="shared-progress-body">
            <span className="shared-progress-label">{d.dashboard.circleXp}</span>
            <strong>{num(circle.xp.circle)} XP</strong>
            {circle.members.length < 2 ? <small className="muted">{d.dashboard.soloMilestones}</small> : view.nextMilestone ? (
              <>
                <small className="muted">{d.dashboard.nextMilestone}: {d.gamification.milestones[view.nextMilestone.id].title}</small>
                <div className="bar bar--thin tone-coral"><span style={{ width: `${(view.nextMilestone.current / view.nextMilestone.target) * 100}%` }} /></div>
              </>
            ) : <small className="muted">{d.dashboard.allMilestones}</small>}
          </div>
        </div>
      </div>
          <ul className="milestone-list">
          {milestoneDefs.map(m => {
            const done = view.milestoneIds.has(m.id);
            const current = Math.min(m.target, m.metric(facts));
            const text = d.gamification.milestones[m.id];
            const solo = circle.members.length < 2;
            return (
              <li key={m.id} className={`card milestone ${done ? "is-done" : ""} ${solo && !done ? "is-locked" : ""}`}>
                <span className="milestone-icon">{done ? <Trophy size={20} /> : solo ? <Lock size={18} /> : <Heart size={20} />}</span>
                <div>
                  <strong>{done ? text.done : text.title}</strong>
                  {!done && (solo ? <small>{c.milestoneLocked}</small> : m.target > 1 ? <div className="bar bar--thin"><span style={{ width: `${(current / m.target) * 100}%` }} /></div> : null)}
                </div>
                {!done && !solo && m.target > 1 && <span className="milestone-count tabular">{current}/{m.target}</span>}
              </li>
            );
          })}
        </ul>
        </Fold>
      </RowGroup>

      {circle.feed.length > 0 && (
        <section className="stack-sm">
          <h2 className="self-title">{d.dashboard.feedTitle}</h2>
          <Feed view={view} events={allMoments ? circle.feed : circle.feed.slice(0, MOMENTS)} onOpen={openQuestion} />
          {!allMoments && circle.feed.length > MOMENTS && <button type="button" className="btn btn--text btn--inline self-all" onClick={() => setAllMoments(true)}>{g.allMoments}</button>}
        </section>
      )}

      <RowGroup id="together-circles" title={g.circles}>
        <Fold icon={<Users size={20} />} tone="coral" title={g.members} sub={nameList(circle.members.map(m => m.isMe ? d.common.you : m.name || "?"), g.and)}>
          <ul className="member-list">
          {circle.members.map(m => (
            <li key={m.id}>
              <span className="avatar tone-purple">{(m.name || d.common.you)[0]?.toUpperCase()}</span>
              <span>
                <strong>{m.name || d.common.you}{m.isMe && ` (${d.common.you})`}</strong>
                <small>{m.role === "owner" ? <><Crown size={12} /> {c.owner}</> : null}</small>
              </span>
              {isOwner && !m.isMe && (
                <Confirm
                  label={c.remove}
                  icon={<UserMinus size={14} />}
                  question={t(c.removeConfirm, { name: m.name })}
                  yes={c.removeYes}
                  onConfirm={async () => { if (await run(removeMemberAction(circle.id, m.id))) notify(c.removed); }}
                />
              )}
            </li>
          ))}
        </ul>
        </Fold>
        {!alone && <RowButton icon={<UserPlus size={20} />} title={g.invite} sub={g.inviteSub} onClick={onInvite} />}
        <RowButton icon={<Plus size={20} />} tone="mint" title={g.newCircle} sub={g.newCircleSub} onClick={onNewCircle} />
        <Fold icon={<Settings2 size={20} />} tone="grey" title={g.settings} sub={g.settingsSub}>
          <ul className="circle-switch">
          {view.snapshot.circles.map(x => (
            <li key={x.id}>
              <span>{x.name}</span>
              {x.id === circle.id ? <span className="tag">{c.current}</span> : (
                <button className="btn btn--text btn--inline" onClick={async () => { if (await run(switchCircleAction(x.id))) go("home"); }}>{c.switchTo}</button>
              )}
            </li>
          ))}
        </ul>
          {isOwner && (
        <div className="stack-sm">
          <label className="field-label" htmlFor="circle-rename">{c.renameLabel}</label>
          <div className="own-word-row">
            <input id="circle-rename" className="input" value={name} maxLength={60} onChange={e => setName(e.target.value)} />
            <button className="btn btn--ghost btn--sm" disabled={name.trim().length < 2 || name === circle.name} onClick={async () => { if (await run(renameCircleAction(circle.id, name))) notify(c.renamed); }}>{c.save}</button>
          </div>
        </div>
      )}
          {isOwner && (
          <Confirm
            label={c.end}
            icon={<Trash2 size={14} />}
            question={t(circle.members.length > 1 ? c.endConfirm : c.endConfirmAlone, { name: circle.name })}
            yes={c.endYes}
            onConfirm={async () => { if (await run(deleteCircleAction(circle.id))) { notify(c.ended); go("home"); } }}
          />
        )}
        {!isOwner && (
          <Confirm
            label={c.leave}
            icon={<LogOut size={14} />}
            question={c.leaveConfirm}
            yes={c.leaveYes}
            onConfirm={async () => { if (await run(leaveCircleAction(circle.id))) { notify(c.left); go("home"); } }}
          />
        )}
        </Fold>
        <Fold icon={<Info size={20} />} tone="grey" title={g.how} sub={g.howSub}>
          <p className="muted">{c.intro}</p>
          <section className="principles">
        <div className="card principle"><ShieldCheck size={22} /><strong>{c.principles.privateTitle}</strong><p>{c.principles.privateBody}</p></div>
        <div className="card principle"><Heart size={22} /><strong>{c.principles.competitionTitle}</strong><p>{c.principles.competitionBody}</p></div>
        <div className="card principle"><MessageCircle size={22} /><strong>{c.principles.skipTitle}</strong><p>{c.principles.skipBody}</p></div>
      </section>
        </Fold>
      </RowGroup>
    </div>
  );
}
