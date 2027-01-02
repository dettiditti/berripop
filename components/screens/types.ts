import type { AssessmentStatus } from "@/lib/assessment/types";
import type { AnswerContext, ActionResult, QuestionRef } from "@/lib/domain/types";
import type { View } from "@/lib/domain/view";
import type { MilestoneCounts } from "@/lib/milestones";
import type { DayOneReminder } from "@/lib/domain/dayOne";
import type { Tab } from "../BottomNavigation";

/** Runs a server action, applies the returned snapshot, and reports errors. Resolves to null on failure. */
export type Run = <T>(p: Promise<ActionResult<T>>) => Promise<Extract<ActionResult<T>, { ok: true }> | null>;

/** Utazás shows the member's own journey, or (in a circle) the shared one. */
export type JourneyMode = "own" | "shared";

export type ScreenProps = {
  view: View;
  run: Run;
  notify: (message: string) => void;
  go: (tab: Tab) => void;
  startQuest: (ref: QuestionRef, context: AnswerContext) => void;
  openQuestion: (ref: QuestionRef) => void;
  onInvite: () => void;
  /** A game to open on Együtt by itself (the line on Today was tapped), and that it has been opened. */
  gameRequest?: number;
  openGame?: (circleId: string) => void;
  gameOpened?: () => void;
  /** Opens the "Új kör" sheet (components/circle/NewCircle). */
  onNewCircle: () => void;
  journeyMode: JourneyMode;
  openJourney: (mode: JourneyMode) => void;
  /** Builds (or rebuilds, after goals changed) the journey from the member's goals. */
  buildJourney: () => void;
  journeyBuilding: boolean;
  /** The member's own journey is being translated after a language switch. */
  journeyTranslating: boolean;
  /** The member's assessment status (null: not started, undefined: not loaded yet), and opening it. */
  assessmentStatus: AssessmentStatus | null | undefined;
  openAssessment: () => void;
  /** Opens a new journal entry starting with this text. */
  writeInJournal: (starter: string) => void;
  /** Personal milestone counts (undefined: loading, null: unavailable). */
  milestoneCounts?: MilestoneCounts | null;
  /** The Kapcsolati világ is switched on (server flag). */
  relationshipEnabled?: boolean;
  /** The "Amit Berri rólad tud" sheet is open (Profile tab), and opening or closing it. */
  berriKnowsOpen?: boolean;
  setBerriKnowsOpen?: (open: boolean) => void;
  /** The first-day list's reminder step (lib/domain/dayOne), and offering the reminder (iPhone: notification, website: email). */
  dayOneReminder?: DayOneReminder;
  askReminder?: () => void;
  /** A full-screen layer (a question being answered, the celebration…) covers the screen right now. */
  covered?: boolean;
};
