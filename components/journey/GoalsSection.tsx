"use client";

import type { ReactNode } from "react";
import type { AssessmentState } from "@/lib/assessment/types";
import type { AccountDTO } from "@/lib/domain/types";
import type { JournalState } from "@/lib/journal/types";
import { useI18n } from "@/lib/i18n/client";
import { TRAIL_COPY } from "@/lib/journey/trail";
import PathCard from "../assessment/PathCard";
import FirstSteps from "../FirstSteps";
import GoalsCard from "../GoalsCard";
import type { Run } from "../screens/types";

/** What the goals need from the app shell. */
export type GoalsData = {
  account: AccountDTO;
  assessment: AssessmentState | null;
  onAssessment: (s: AssessmentState) => void;
  onResume: () => void;
  journal: JournalState | null;
  onWrite: (prompt: string) => void;
  onFeedback: (entryId: string) => void;
  onTogether: () => void;
};

/** "Céljaim" on Utam: the member's goals, the plan from the assessment and the first steps. Private, with or without a circle. */
export default function GoalsSection({ goals, run, notify, addRequest, empty, children }: { goals: GoalsData; run: Run; notify: (m: string) => void; addRequest: number; empty?: string; children?: ReactNode }) {
  const { locale } = useI18n();
  const { account, assessment } = goals;
  return (
    <section id="path-goals" className="home-group" aria-labelledby="path-goals-title">
      <div className="home-group-head"><h2 id="path-goals-title">{TRAIL_COPY[locale === "en" ? "en" : "hu"].goals}</h2></div>
      {children}
      <GoalsCard account={account} run={run} notify={notify} addRequest={addRequest} empty={empty} />
      {assessment && <PathCard state={assessment} account={account} onState={goals.onAssessment} onResume={goals.onResume} notify={notify} />}
      <FirstSteps account={account} journal={goals.journal} run={run} notify={notify} onWrite={goals.onWrite} onFeedback={goals.onFeedback} onTogether={goals.onTogether} />
    </section>
  );
}
