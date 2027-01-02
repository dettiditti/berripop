/* Önismeret: the words of the screen that gathers the tests, the questions by topic and the relationship tools. */

import type { RelationshipState } from "./relationship/types";

type Copy = {
  eyebrow: string; title: string; intro: string; back: string;
  tests: string; love: string; loveSub: string; attach: string; attachSub: string; snap: string; snapSub: string;
  questions: string; saved: string; savedSub: string; all: string; allSub: string;
  tools: string; translator: string; translatorSub: string; trigger: string; triggerSub: string; more: string; moreSub: string;
  free: string; premium: string; freeOnce: string; result: string;
};

export const SELF_COPY: Record<"hu" | "en", Copy> = {
  hu: {
    eyebrow: "Tesztek, kérdések, eszközök", title: "Önismeret", intro: "Értsd meg jobban magad és a kapcsolataidat.", back: "Vissza az Önismerethez",
    tests: "Tesztek", love: "Mi a szeretetnyelved?", loveSub: "Szeretetnyelv-teszt", attach: "Hogyan kötődsz?", attachSub: "Kötődési teszt",
    snap: "Hogy vagytok most?", snapSub: "Pillanatkép a kapcsolatodról",
    questions: "Kérdések téma szerint", saved: "Mentettek", savedSub: "Amiket félretettél", all: "Minden kérdés", allSub: "Böngéssz kedvedre",
    tools: "Ha vita vagy feszültség van", translator: "Hogyan mondjam el?", translatorSub: "Kommunikációs fordító", trigger: "Mi indított be?", triggerSub: "Trigger-térkép",
    more: "Kapcsolati világ", moreSub: "Napi kérdés, minták, adataid kezelése",
    free: "Ingyenes", premium: "Premium", freeOnce: "1 ingyen", result: "Eredményed",
  },
  en: {
    eyebrow: "Tests, questions, tools", title: "Insights", intro: "Understand yourself and your relationships better.", back: "Back to Insights",
    tests: "Tests", love: "What is your love language?", loveSub: "Love language test", attach: "How do you attach?", attachSub: "Attachment test",
    snap: "How are you two now?", snapSub: "A snapshot of your relationship",
    questions: "Questions by topic", saved: "Saved", savedSub: "The ones you kept", all: "All questions", allSub: "Browse freely",
    tools: "When there is tension", translator: "How do I say it?", translatorSub: "Communication translator", trigger: "What set me off?", triggerSub: "Trigger map",
    more: "Relationship world", moreSub: "Daily question, patterns, your data",
    free: "Free", premium: "Premium", freeOnce: "1 free", result: "Your result",
  },
};

/** What a card on Önismeret opens inside the Kapcsolati világ. */
export type RelStart = "love" | "attach" | "snap" | "translator" | "trigger";
/** Which part of the question bank opens. */
export type ExploreStart = { tab: "browse" | "saved"; theme: string };

/** The screens inside the Kapcsolati világ. */
export type RelView = "home" | "love" | "loveQuiz" | "attach" | "attachQuiz" | "trigger" | "translator" | "growth" | "snap" | "snapQuiz" | "snapSafety";

/** The first screen for a card on Önismeret: the result when there is one, otherwise the test itself. */
export function firstView(start: RelStart | null, s: RelationshipState): RelView {
  if (start === "love") return s.loveLanguage ? "love" : "loveQuiz";
  if (start === "attach") return s.attachment ? "attach" : "attachQuiz";
  if (start === "snap" && s.snapshotEnabled) return s.snapshot ? "snap" : s.premium ? "snapQuiz" : "home";
  return start === "translator" || start === "trigger" ? start : "home";
}
