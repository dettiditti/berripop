"use client";

import { useCallback, useEffect, useState } from "react";
import { COUNTER_KEY, readChoice, type CounterChoice } from "@/lib/device/counterWidget";

const CHANGED = "berripop-counter-changed";

/** What this phone's counter widget shows; every user of the hook sees a change at once. */
export function useCounterChoice(): [CounterChoice, (c: CounterChoice) => void] {
  const [choice, setChoice] = useState<CounterChoice>({});
  useEffect(() => {
    const read = () => {
      try { setChoice(readChoice(window.localStorage.getItem(COUNTER_KEY))); } catch { /* storage blocked: the default counter */ }
    };
    read();
    window.addEventListener(CHANGED, read);
    return () => window.removeEventListener(CHANGED, read);
  }, []);
  const save = useCallback((next: CounterChoice) => {
    try { window.localStorage.setItem(COUNTER_KEY, JSON.stringify(next)); } catch { /* storage blocked */ }
    window.dispatchEvent(new Event(CHANGED));
  }, []);
  return [choice, save];
}
