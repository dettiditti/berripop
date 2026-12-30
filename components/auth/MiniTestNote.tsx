"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { readMini } from "@/lib/relationship/miniTest";

/**
 * On the sign-up page, for a visitor who comes from the mini test: their six
 * answers are kept and what is left. Read from this browser only
 * (lib/relationship/miniTest); everyone else sees nothing.
 */
export default function MiniTestNote() {
  const { d } = useI18n();
  const [show, setShow] = useState(false);
  useEffect(() => { setShow(readMini() !== null); }, []);
  if (!show) return null;
  return (
    <div className="auth-mini-note" role="status">
      <Check size={20} strokeWidth={3} aria-hidden />
      <p><b>{d.miniTest.signUpTitle}</b> {d.miniTest.signUpBody}</p>
    </div>
  );
}
