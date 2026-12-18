"use client";

import { useEffect } from "react";
import { Bell, Check, Compass, Mail, NotebookPen, Sparkles } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { dayOneProgress, type DayOneReminder } from "@/lib/domain/dayOne";
import { trackAction } from "@/lib/server/actions";
import { BerriStill } from "./berripop/BerriVideo";

const log = (event: string, context?: string) => void trackAction(event, context).catch(() => {});

/** Once per member and day on this device: the "all done" event. */
function claimCompleted(memberId: string, today: string): boolean {
  const key = `berripop.dayOneDone.${memberId}`;
  try {
    if (window.localStorage.getItem(key) === today) return false;
    window.localStorage.setItem(key, today);
  } catch {
    // Blocked storage: the event may be counted twice, which is harmless.
  }
  return true;
}

export type DayOnePath = { state: "todo"; label: "path" | "plan"; start: () => void } | { state: "building" } | { state: "done" };

/**
 * A new member's first day on Today: three small steps (a first step on the
 * path, a line in the journal, a reminder for tomorrow). Members who do a
 * journey day or write in the journal on their first days come back far more
 * often, so the list asks for exactly those. When all are done, Berri
 * celebrates and points to tomorrow. Only on the member's first active day.
 */
export default function DayOneCard({ memberId, today, path, journalDone, onJournal, reminder, onReminder, native }: {
  memberId: string;
  today: string;
  path: DayOnePath;
  journalDone: boolean;
  onJournal: (starter: string) => void;
  reminder: DayOneReminder;
  onReminder: () => void;
  /** In the iPhone app the reminder is a notification, on the website an email. */
  native: boolean;
}) {
  const { d, t } = useI18n();
  const c = d.today.dayOne;
  const progress = dayOneProgress({ path: path.state === "done", journal: journalDone, reminder });
  const complete = progress.done === progress.total;

  useEffect(() => {
    if (complete && claimCompleted(memberId, today)) log("day_one_completed");
  }, [complete, memberId, today]);

  if (complete) {
    return (
      <section className="card day-one day-one--done" aria-labelledby="day-one-title">
        <BerriStill pose="celebrate" className="day-one-berri" />
        <div className="day-one-copy">
          <span className="eyebrow"><Sparkles size={13} /> {c.eyebrow}</span>
          <h2 id="day-one-title">{c.doneTitle}</h2>
          <p>{c.doneBody}</p>
        </div>
      </section>
    );
  }

  const pathLabel = path.state === "building" ? c.stepBuilding : path.state === "todo" && path.label === "plan" ? c.stepPlan : c.stepPath;
  return (
    <section className="card day-one" aria-labelledby="day-one-title">
      <div className="day-one-head">
        <BerriStill pose="hi" className="day-one-berri" />
        <div className="day-one-copy">
          <span className="eyebrow"><Sparkles size={13} /> {c.eyebrow}</span>
          <h2 id="day-one-title">{c.title}</h2>
          <span className="pill day-one-count">{t(c.count, { done: progress.done, total: progress.total })}</span>
        </div>
      </div>
      <ul className="habit-list">
        <Step
          icon={<Compass size={18} />}
          label={pathLabel}
          done={path.state === "done"}
          busy={path.state === "building"}
          onClick={path.state === "todo" ? () => { log("day_one_step", "journey"); path.start(); } : undefined}
        />
        <Step
          icon={<NotebookPen size={18} />}
          label={c.stepJournal}
          done={journalDone}
          onClick={() => { log("day_one_step", "journal"); onJournal(c.journalStarter); }}
        />
        {reminder !== "na" && (
          <Step
            icon={native ? <Bell size={18} /> : <Mail size={18} />}
            label={native ? c.stepReminderApp : c.stepReminderWeb}
            done={reminder === "done"}
            busy={reminder === "unknown"}
            onClick={reminder === "ask" ? () => { log("day_one_step", "reminder"); onReminder(); } : undefined}
          />
        )}
      </ul>
    </section>
  );
}

function Step({ icon, label, done, busy, onClick }: { icon: React.ReactNode; label: string; done: boolean; busy?: boolean; onClick?: () => void }) {
  return (
    <li>
      <button type="button" className={`habit-row day-one-step${done ? " is-done" : ""}`} disabled={done || busy || !onClick} aria-pressed={done} onClick={onClick}>
        <span className="day-one-icon" aria-hidden>{icon}</span>
        <span className="habit-title">{label}</span>
        <span className="habit-box" aria-hidden>{done && <Check size={16} strokeWidth={3.5} />}</span>
      </button>
    </li>
  );
}
