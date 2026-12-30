"use client";

import { useEffect, useState } from "react";
import { ListChecks, Wind } from "lucide-react";
import type { AccountDTO, HabitDTO } from "@/lib/domain/types";
import { useI18n } from "@/lib/i18n/client";
import { trackAction } from "@/lib/server/actions";
import { WHATS_NEW_COPY, WHATS_NEW_KEY, whatsNewDue } from "@/lib/whatsNew";
import { Sheet } from "../Modals";
import CalmSheet from "../calm/CalmSheet";
import type { Run } from "../screens/types";
import { HabitsPicker } from "./Habits";

/** The one-time "what's new" popup for existing members (lib/whatsNew). */
export default function WhatsNew({ activeDates, today, habits, account, run }: { activeDates: Iterable<string>; today: string; habits: HabitDTO[]; account: AccountDTO; run: Run }) {
  const { locale } = useI18n();
  const c = WHATS_NEW_COPY[locale === "en" ? "en" : "hu"];
  const [open, setOpen] = useState(false);
  const [next, setNext] = useState<"habits" | "calm" | null>(null);

  useEffect(() => {
    let seen: string | null = null;
    try { seen = window.localStorage.getItem(WHATS_NEW_KEY); } catch { /* private mode */ }
    if (!whatsNewDue(activeDates, today, seen)) return;
    // Before the daily habits popup (which waits for no sheet to be open).
    const t = window.setTimeout(() => {
      if (document.querySelector(".sheet-backdrop")) return;
      try { window.localStorage.setItem(WHATS_NEW_KEY, today); } catch { /* private mode */ }
      setOpen(true);
      void trackAction("whats_new_seen").catch(() => {});
    }, 600);
    return () => window.clearTimeout(t);
    // Decided once per visit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [today]);

  function choose(what: "habits" | "calm" | "later") {
    void trackAction("whats_new_action", what).catch(() => {});
    setOpen(false);
    if (what !== "later") setNext(what);
  }

  if (next === "habits") return <HabitsPicker habits={habits} account={account} run={run} onClose={() => setNext(null)} />;
  if (next === "calm") return <CalmSheet from="whats_new" onClose={() => setNext(null)} />;
  if (!open) return null;
  return (
    <Sheet title={c.title} kicker={c.kicker} onClose={() => choose("later")}>
      <div className="whats-new">
        <p className="muted">{c.body}</p>
        <div className="whats-new-item">
          <span className="whats-new-icon" aria-hidden><ListChecks size={22} /></span>
          <div><strong>{c.habitsTitle}</strong><p className="muted">{c.habitsBody}</p></div>
        </div>
        <div className="whats-new-item">
          {/* eslint-disable-next-line @next/next/no-img-element -- transparent still from public/berri */}
          <img className="whats-new-berri" src="/berri/pose/calm.webp" alt="" />
          <div><strong>{c.calmTitle}</strong><p className="muted">{c.calmBody}</p></div>
        </div>
        <button type="button" className="btn btn--primary btn--block" onClick={() => choose("habits")}><ListChecks size={16} aria-hidden /> {c.habitsCta}</button>
        <button type="button" className="btn btn--ghost btn--block" onClick={() => choose("calm")}><Wind size={16} aria-hidden /> {c.calmCta}</button>
        <button type="button" className="btn btn--text btn--block" onClick={() => choose("later")}>{c.later}</button>
      </div>
    </Sheet>
  );
}
