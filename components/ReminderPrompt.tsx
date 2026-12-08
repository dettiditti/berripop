"use client";

import { useEffect, useRef, useState } from "react";
import { Bell } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { hapticSuccess, pushPermission, pushToken } from "@/lib/nativeBridge";
import { setPushReminderAction, trackAction } from "@/lib/server/actions";
import BerripopMascot from "./berripop/BerripopMascot";
import { Sheet } from "./Modals";

const ASKED = "berripop.reminderAsked";

const log = (event: string, context: string) => void trackAction(event, context).catch(() => {});

/** This phone was already offered the reminder (once per phone). */
export function askedBefore(): boolean {
  try {
    return window.localStorage.getItem(ASKED) === "1";
  } catch {
    return false;
  }
}
function markAsked() {
  try {
    window.localStorage.setItem(ASKED, "1");
  } catch {
    // Blocked storage: the offer may come once more, which is harmless.
  }
}

/**
 * iPhone app only, once per phone, right after the member's path is ready:
 * "Shall I remind you tomorrow?". Yes asks iOS for permission (only now) and
 * saves the phone's token, the same as the switch in settings; Not now just
 * closes. Not shown when this phone can't get notifications, was already
 * asked, or has already said yes or no to iOS.
 */
export default function ReminderPrompt({ onClose, notify }: { onClose: () => void; notify: (message: string) => void }) {
  const { d } = useI18n();
  const r = d.appStart.reminder;
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  // Set on the first answer: a tap that reaches the backdrop under iOS's own permission dialog is not a second one.
  const answered = useRef(false);

  useEffect(() => {
    let live = true;
    (async () => {
      if (askedBefore()) { log("reminder_prompt_checked", "asked_before"); return onClose(); }
      const permission = await pushPermission();
      if (!live) return;
      log("reminder_prompt_checked", permission);
      // Only a phone that has never been asked: a yes or no given before is respected.
      if (permission !== "prompt") return onClose();
      setShow(true);
    })();
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function close() {
    if (answered.current) return;
    answered.current = true;
    log("reminder_prompt_answered", "no");
    markAsked();
    onClose();
  }

  async function yes() {
    if (answered.current) return;
    answered.current = true;
    setBusy(true);
    markAsked();
    log("reminder_prompt_answered", "yes");
    try {
      const tk = await pushToken();
      if (tk === "denied") { log("push_permission_result", "denied"); notify(r.denied); }
      else if (!tk) { log("push_permission_result", "no_token"); notify(d.settings.reminderError); }
      else if ((await setPushReminderAction(tk, true, Intl.DateTimeFormat().resolvedOptions().timeZone)).ok) {
        log("push_permission_result", "saved");
        hapticSuccess();
        notify(r.on);
      } else { log("push_permission_result", "save_failed"); notify(d.settings.reminderError); }
    } catch {
      log("push_permission_result", "error");
      notify(d.settings.reminderError);
    }
    onClose();
  }

  if (!show) return null;
  return (
    <Sheet title={r.title} kicker={r.kicker} onClose={close}>
      <div className="reminder-prompt">
        <BerripopMascot mood="excited" size={72} />
        <p>{r.body}</p>
      </div>
      <div className="sheet-actions">
        <button type="button" className="btn btn--primary btn--lg btn--block" disabled={busy} onClick={yes}><Bell size={18} aria-hidden /> {r.yes}</button>
        <button type="button" className="btn btn--ghost btn--block" disabled={busy} onClick={close}>{r.no}</button>
      </div>
    </Sheet>
  );
}
