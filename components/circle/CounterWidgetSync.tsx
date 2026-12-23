"use client";

import { useEffect } from "react";
import type { CounterDate } from "@/lib/circle/details";
import { counterWidgetState, countersOf } from "@/lib/device/counterWidget";
import type { CircleDTO } from "@/lib/domain/types";
import { useI18n } from "@/lib/i18n/client";
import { counterWidgetUpdate, hasCounterWidget } from "@/lib/nativeBridge";
import { useCounterChoice } from "./useCounterChoice";

const NONE: CounterDate[] = [];

/** Keeps the counter widget (iPhone app 1.2+) in step with the counters and this phone's choice. Draws nothing. */
export default function CounterWidgetSync({ circle, own = NONE, premium, today }: { circle: CircleDTO | null; own?: CounterDate[]; premium: boolean; today: string }) {
  const { d } = useI18n();
  const [choice] = useCounterChoice();
  useEffect(() => {
    if (!hasCounterWidget()) return;
    counterWidgetUpdate(counterWidgetState(countersOf(circle, own), choice, premium, today, d.counters));
  }, [circle, own, premium, today, choice, d.counters]);
  return null;
}
