"use client";

import { useEffect, useState } from "react";
import { LockKeyhole } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { deviceLock, LOCK_MODES, type LockMode, type LockState } from "@/lib/nativeBridge";
import { trackDeviceStateAction } from "@/lib/server/actions";

/** Profile, in the iPhone app (1.2+): what this phone locks. Every change asks for Face ID or the passcode first. */
export default function LockCard({ notify }: { notify: (m: string) => void }) {
  const { d } = useI18n();
  const c = d.deviceLock;
  const [state, setState] = useState<LockState | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { deviceLock()?.state().then(setState).catch(() => {}); }, []);

  async function pick(mode: LockMode) {
    const lock = deviceLock();
    if (!lock || busy || mode === state?.mode) return;
    setBusy(true);
    try {
      setState(await lock.setMode({ mode }));
      notify(c.saved[mode]);
      void trackDeviceStateAction("app_lock", mode).catch(() => {});
    } catch (e) {
      if (String((e as Error)?.message ?? e).includes("no_passcode")) notify(c.noPasscode);
    }
    setBusy(false);
  }

  if (!state) return null;
  return (
    <section className="card device-card" aria-labelledby="lock-title">
      <h2 id="lock-title"><LockKeyhole size={20} aria-hidden /> {c.title}</h2>
      <p className="muted">{c.body}</p>
      <div className="lock-options" role="radiogroup" aria-labelledby="lock-title">
        {LOCK_MODES.map(m => (
          <button key={m} type="button" role="radio" aria-checked={state.mode === m} disabled={busy} className={`lock-option ${state.mode === m ? "is-active" : ""}`} onClick={() => void pick(m)}>
            <strong>{c.modes[m].name}</strong><small>{c.modes[m].hint}</small>
          </button>
        ))}
      </div>
      {state.kind === "none" ? <p className="field-hint">{c.noPasscode}</p> : <small className="muted">{c.how[state.kind]}</small>}
    </section>
  );
}
