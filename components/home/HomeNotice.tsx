"use client";

import type { ReactNode } from "react";
import { X } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";

/** One small line of news above Berri on Today: tapping it opens the thing, the X puts it away. Only the first one shows at a time (.home-notices). */
export default function HomeNotice({ icon, title, sub, busy = false, onOpen, onClose }: { icon: ReactNode; title: string; sub: string; busy?: boolean; /** Without it the line is only to read. */ onOpen?: () => void; onClose: () => void }) {
  const { d } = useI18n();
  const Body = onOpen ? "button" : "div";
  return (
    <section className="home-notice" aria-label={title}>
      <Body className="home-notice-body" {...(onOpen ? { type: "button" as const, onClick: onOpen, disabled: busy, "aria-busy": busy } : {})}>
        <span className="home-notice-icon" aria-hidden>{icon}</span>
        <span><strong>{title}</strong><small>{sub}</small></span>
      </Body>
      <button type="button" className="icon-btn" aria-label={`${d.common.close}: ${title}`} onClick={onClose}><X size={18} /></button>
    </section>
  );
}
