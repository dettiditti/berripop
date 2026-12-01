"use client";

import { createPortal } from "react-dom";
import { Star } from "lucide-react";

const GOLDS = ["#ffc93c", "#ffd76a", "#f5b301", "#fff1b0", "#ffb347"];

/**
 * Star days in the advent calendar: golden stars fall over the screen like
 * confetti, in two soft waves. Drawn on <body>, so the whole screen is
 * covered, not only the sheet. Decorative only; off with reduced motion.
 * Client only: it appears after the member opens a window.
 */
export default function StarShower({ pieces = 34 }: { pieces?: number }) {
  return createPortal(
    <div className="star-shower" aria-hidden>
      {Array.from({ length: pieces }, (_, i) => {
        const size = 12 + ((i * 7) % 16);
        return (
          <i
            key={i}
            style={{
              left: `${(i * 29 + 7) % 100}%`,
              color: GOLDS[i % GOLDS.length],
              animationDelay: `${(i % 2) * 700 + ((i * 83) % 600)}ms`,
              animationDuration: `${1900 + ((i * 131) % 1200)}ms`,
              ["--sway" as string]: `${((i * 37) % 70) - 35}px`,
              ["--spin" as string]: `${(i % 2 ? 1 : -1) * (180 + ((i * 61) % 360))}deg`,
            }}
          >
            <Star size={size} fill="currentColor" strokeWidth={1.5} />
          </i>
        );
      })}
    </div>,
    document.body,
  );
}
