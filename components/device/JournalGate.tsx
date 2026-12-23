"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { LockKeyhole } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { deviceLock, removeListener } from "@/lib/nativeBridge";
import BerripopMascot from "../berripop/BerripopMascot";

/**
 * The journal's door in the iPhone app, when the member locked the journal on
 * this phone: it opens with Face ID, Touch ID or the phone's passcode. When it
 * locks again (a minute away from the app), what is being written stays, just
 * hidden. On the website, and with the lock off, it is not there at all.
 */
export default function JournalGate({ children }: { children: ReactNode }) {
  const { d } = useI18n();
  const c = d.deviceLock;
  const [open, setOpen] = useState<boolean | null>(null);
  // Mounted once opened, and kept while hidden, so a half-written entry is never lost.
  const [mounted, setMounted] = useState(false);
  const asking = useRef(false);

  const ask = useCallback(async () => {
    const lock = deviceLock();
    if (!lock || asking.current) return;
    asking.current = true;
    const r = await lock.unlock().catch(() => ({ unlocked: false }));
    asking.current = false;
    setOpen(r.unlocked);
  }, []);

  useEffect(() => {
    const lock = deviceLock();
    if (!lock) { setOpen(true); return; }
    let live = true;
    lock.state().then(s => {
      if (!live) return;
      if (s.mode !== "journal" || s.unlocked) return setOpen(true);
      setOpen(false);
      void ask();
    }).catch(() => { if (live) setOpen(false); });
    const handle = lock.addListener("locked", () => {
      setOpen(false);
      void ask();
    });
    return () => { live = false; removeListener(handle); };
  }, [ask]);
  useEffect(() => { if (open) setMounted(true); }, [open]);

  return (
    <>
      {open === null && <p className="muted" aria-busy="true">{d.common.loading}</p>}
      {open === false && (
        <section className="card empty journal-gate">
          <BerripopMascot mood="comforting" size={84} />
          <h1><LockKeyhole size={20} aria-hidden /> {c.gateTitle}</h1>
          <p>{c.gateBody}</p>
          <button type="button" className="btn btn--primary" onClick={() => void ask()}>{c.unlock}</button>
        </section>
      )}
      {(open || mounted) && <div hidden={!open}>{children}</div>}
    </>
  );
}
