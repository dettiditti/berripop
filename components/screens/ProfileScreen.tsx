"use client";

import { useState } from "react";
import { AppWindow, Award, Bell, CalendarHeart, CreditCard, Flame, Languages, LockKeyhole, LogOut, Palette, Pencil, Settings, Shield, Sparkles, StickyNote, Trophy, UserRound } from "lucide-react";
import { useClerk } from "@clerk/nextjs";
import { XP_RULES } from "@/lib/content";
import { achievementDefs, SHARED_XP } from "@/lib/domain/rules";
import { useI18n } from "@/lib/i18n/client";
import { localeLabels } from "@/lib/i18n/config";
import { levelName } from "@/lib/i18n/content";
import { milestonesFrom } from "@/lib/milestones";
import { openFold } from "@/lib/openFold";
import { setDisplayNameAction } from "@/lib/server/actions";
import { PROFILE_COPY } from "@/lib/togetherScreen";
import AchievementBadge from "../AchievementBadge";
import SubscriptionCard from "../billing/SubscriptionCard";
import WeeklySummaryCard from "../billing/WeeklySummaryCard";
import Fold, { RowButton, RowGroup, RowLink } from "../Fold";
import LanguageSelector from "../LanguageSelector";
import LevelBadge from "../LevelBadge";
import StreakIndicator from "../StreakIndicator";
import XPProgress from "../XPProgress";
import MilestonesSection from "../profile/MilestonesSection";
import BerriKnows from "../profile/BerriKnows";
import NoteBox from "../notes/NoteBox";
import LockCard from "../device/LockCard";
import IconCard from "../device/IconCard";
import OwnCountersCard from "../circle/OwnCountersCard";
import type { ScreenProps } from "./types";

/** Profil: who the member is here, what they reached and keep, their plan, and the settings, each in one row. */
export default function ProfileScreen({ onInvite, view, run, notify, go, milestoneCounts, relationshipEnabled, berriKnowsOpen = false, setBerriKnowsOpen }: ScreenProps) {
  const { d, t, num, locale } = useI18n();
  const g = PROFILE_COPY[locale === "en" ? "en" : "hu"];
  const { signOut } = useClerk();
  const pr = d.profile;
  const { circle, facts } = view;
  const [name, setName] = useState(view.snapshot.me.name);
  const [editing, setEditing] = useState(!view.snapshot.me.name);
  const ent = view.snapshot.account.entitlements;
  const planLabel = ent.plan === "premium_plus" ? d.billing.plusName : ent.plan === "premium" ? d.billing.premiumName : d.billing.freeName;
  const mine = milestoneCounts ? milestonesFrom(milestoneCounts, view.streak.best) : null;
  const lvlName = levelName(d, view.level.level);
  const solo = !circle || circle.members.length < 2;
  const unlocked = achievementDefs.filter(a => view.achievementIds.has(a.id)).length;

  return (
    <div className="stack">
      <header className="profile-head card">
        <LevelBadge level={view.level.level} name={lvlName} size="lg" />
        <div className="profile-name">
          {editing ? (
            <>
              <label className="field-label" htmlFor="name">{pr.nameLabel}</label>
              <div className="own-word-row">
                <input id="name" className="input" value={name} placeholder={pr.namePlaceholder} onChange={e => setName(e.target.value)} maxLength={40} />
                <button className="btn btn--ghost btn--sm" disabled={!name.trim() || name === view.snapshot.me.name} onClick={async () => { if (await run(setDisplayNameAction(name))) { notify(pr.nameSaved); setEditing(false); } }}>{d.circle.save}</button>
              </div>
            </>
          ) : (
            <div className="profile-title"><h1>{view.snapshot.me.name}</h1><button type="button" className="icon-btn" aria-label={g.edit} onClick={() => setEditing(true)}><Pencil size={17} /></button></div>
          )}
          <span className="muted">{t(pr.summary, { level: view.level.level, name: lvlName, xp: num(view.xp) })}</span>
        </div>
        {!editing && <button type="button" className="icon-btn profile-gear" aria-label={g.settings} title={g.settings} onClick={() => openFold("profile-settings")}><Settings size={22} /></button>}
      </header>

      <BerriKnows open={berriKnowsOpen} onOpenChange={open => setBerriKnowsOpen?.(open)} go={go} notify={notify} relationshipEnabled={relationshipEnabled} />

      <RowGroup id="profile-progress" title={g.progress}>
        <Fold icon={<Flame size={20} />} tone="coral" title={g.streak} sub={g.streakSub}>
          <XPProgress xp={view.xp} />
          <StreakIndicator streak={view.streak} variant="card" />
          <section className="card how-xp">
        <span className="eyebrow">{pr.howXpTitle}</span>
        <ul>
          <li><span>{pr.howXp.daily}</span><strong>+{XP_RULES.daily}</strong></li>
          <li><span>{pr.howXp.reflection}</span><strong>+{XP_RULES.reflection}</strong></li>
          <li><span>{pr.howXp.newTopic}</span><strong>+{XP_RULES.newTopic}</strong></li>
          <li><span>{pr.howXp.bonus}</span><strong>+{XP_RULES.bonus}</strong></li>
          <li><span>{pr.howXp.weekly}</span><strong>+{XP_RULES.weekly}</strong></li>
          <li><span>{pr.howXp.step}</span><strong>+{XP_RULES.step}</strong></li>
          <li><span>{pr.howXp.journal}</span><strong>+{XP_RULES.journal}</strong></li>
          {circle && <li><span>{d.dashboard.circleXp}: {d.journey.doneTogether}</span><strong>+{SHARED_XP.journeyTogether}</strong></li>}
        </ul>
        <p className="muted">{t(pr.howXpGrowthCap, { n: XP_RULES.growthDailyCap })} {pr.howXpNote}</p>
      </section>
        </Fold>
        <Fold id="profile-badges" icon={<Award size={20} />} tone="sun" title={g.badges} sub={t(pr.badgesUnlocked, { n: unlocked, total: achievementDefs.length })}>
          <div className="badge-grid">
          {achievementDefs.map(def => {
            const isUnlocked = view.achievementIds.has(def.id);
            return (
              <AchievementBadge
                key={def.id}
                def={def}
                unlocked={isUnlocked}
                current={Math.min(def.target, def.metric(facts))}
                lockedHint={def.needsCircle && solo && !isUnlocked ? t(d.gamification.badgeNeedsCircle, { condition: d.gamification.badges[def.id].condition }) : undefined}
              />
            );
          })}
        </div>
        </Fold>
        {milestoneCounts !== null && (
          <Fold icon={<Trophy size={20} />} tone="mint" title={g.milestones} sub={mine ? `${mine.filter(m => m.done).length} / ${mine.length}` : undefined}>
            <MilestonesSection counts={milestoneCounts} bestStreak={view.streak.best} />
          </Fold>
        )}
        <RowButton icon={<Sparkles size={20} />} title={g.world} sub={d.innerWorld.homeBody} onClick={() => go("world")} />
      </RowGroup>

      <RowGroup id="profile-plan-title" title={g.plan}>
        <Fold id="profile-plan" lazy open={ent.paymentIssue} icon={<CreditCard size={20} />} title={g.planName} sub={ent.plan === "free" ? g.planFree : g.planPaid} tag={<span className={`tag ${ent.plan === "free" ? "" : "tag--sun"}`}>{planLabel}</span>}>
          <SubscriptionCard account={view.snapshot.account} notify={notify} onInvite={onInvite} />
        </Fold>
        <Fold lazy icon={<Sparkles size={20} />} tone="sun" title={g.summary} sub={g.summarySub} tag={ent.limits.weeklySummary ? undefined : <span className="tag tag--sun">{d.aiAssist.premiumTag}</span>}>
          <WeeklySummaryCard account={view.snapshot.account} circleId={circle?.id ?? null} notify={notify} />
        </Fold>
      </RowGroup>

      <RowGroup id="profile-keeps" title={g.keeps}>
        <Fold icon={<StickyNote size={20} />} tone="coral" title={g.notes} sub={g.notesSub}><NoteBox /></Fold>
        <Fold id="profile-counters" icon={<CalendarHeart size={20} />} tone="sun" title={g.counters} sub={g.countersSub}>
          <OwnCountersCard own={view.snapshot.counters} circle={view.circle ?? null} account={view.snapshot.account} today={view.today} run={run} notify={notify} />
        </Fold>
      </RowGroup>

      <RowGroup id="profile-settings" title={g.settings}>
        <RowLink href="/settings#reminders" icon={<Bell size={20} />} tone="sun" title={g.reminders} sub={g.remindersSub} />
        <RowLink href="/settings#look" icon={<Palette size={20} />} title={g.look} sub={g.lookSub} />
        <Fold icon={<LockKeyhole size={20} />} tone="mint" title={g.lock} sub={g.lockSub}><LockCard notify={notify} /></Fold>
        <Fold icon={<AppWindow size={20} />} tone="sky" title={g.icon} sub={g.iconSub}><IconCard account={view.snapshot.account} notify={notify} /></Fold>
        <Fold icon={<Languages size={20} />} tone="sky" title={g.language} sub={localeLabels[locale].label}><LanguageSelector onChanged={notify} persist /></Fold>
        <RowLink href="/privacy" icon={<Shield size={20} />} tone="mint" title={g.privacy} sub={g.privacySub} />
        <RowLink href="/settings" icon={<UserRound size={20} />} tone="grey" title={g.account} sub={g.accountSub} />
      </RowGroup>

      <button className="btn btn--ghost btn--block" onClick={() => signOut({ redirectUrl: "/" })}><LogOut size={18} /> {d.auth.signOut}</button>
    </div>
  );
}
