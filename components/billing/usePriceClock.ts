"use client";

import { useEffect, useState } from "react";
import { NEW_PRICES_FROM } from "@/lib/billing/plans";

/**
 * The time prices are shown for. It moves on by itself when the new prices
 * start, so a page left open over midnight never shows a price no longer sold.
 * `initial` is the server's time; Date.now for something only ever drawn in
 * the browser; null to wait for the browser's time.
 */
export function usePriceClock(initial: number | (() => number)): number;
export function usePriceClock(initial: number | null): number | null;
export function usePriceClock(initial: number | null | (() => number)): number | null {
  const [now, setNow] = useState(initial);
  useEffect(() => {
    const read = () => setNow(Date.now());
    read();
    const left = NEW_PRICES_FROM - Date.now();
    const timer = left > 0 ? window.setTimeout(read, Math.min(left + 500, 2_000_000_000)) : undefined;
    // Timers sleep with the phone; coming back reads the time again.
    document.addEventListener("visibilitychange", read);
    return () => { window.clearTimeout(timer); document.removeEventListener("visibilitychange", read); };
  }, []);
  return now;
}
