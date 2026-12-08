import type { Area } from "./assessment/model";
import type { InsightDTO } from "./journal/types";
import type { AttachmentPattern, LoveLanguage } from "./relationship/types";

/**
 * "Amit Berri rólad tud": everything Berri may keep in mind about the member,
 * gathered only from things they approved themselves (the areas they picked,
 * their active goals, the results of the relationship tests they took, and
 * the notes they saved). Nothing is learned in the background.
 */
export type BerriKnowsDTO = {
  /** The member lets AI reflections use this list (on unless they switched it off). */
  aiUse: boolean;
  areas: Area[];
  goals: { id: string; title: string }[];
  /** The strongest receiving love language(s), when the test was taken. */
  love: { top: LoveLanguage[] } | null;
  /** The strongest attachment leaning (null: none stands out), when the test was taken. */
  attachment: { main: AttachmentPattern | null } | null;
  notes: InsightDTO[];
};

/** How many saved notes go into one AI request at most (newest first). */
export const MAX_CONTEXT_NOTES = 10;

const AREA_EN: Record<Area, string> = {
  relationships: "relationships and closeness", confidence: "self-confidence", stress: "stress and calm",
  communication: "communication and conflict", habits: "habits and persistence", selfcare: "self-care and rest", other: "something else",
};
const LOVE_EN: Record<LoveLanguage, string> = { words: "words of affirmation", time: "quality time", gifts: "gifts", acts: "acts of service", touch: "physical touch" };
const PATTERN_EN: Record<AttachmentPattern, string> = { secure: "secure", anxious: "anxious", avoidant: "avoidant", fearful: "fearful-avoidant" };

/**
 * The approved list as prompt text, or "" when the member switched it off or
 * it is empty. Goals are left out: the reflection prompt already lists them.
 * Never includes journal entries, answers or anything the member did not approve.
 */
export function berriContext(k: Omit<BerriKnowsDTO, "goals"> & { goals?: unknown }): string {
  if (!k.aiUse) return "";
  const lines = [
    k.areas.length ? `Areas they chose to work on: ${k.areas.map(a => AREA_EN[a]).join(", ")}` : "",
    k.love?.top.length ? `Love language test (how they like to receive love): ${k.love.top.map(l => LOVE_EN[l]).join(", ")}` : "",
    k.attachment ? `Attachment test: ${k.attachment.main ? `leans ${PATTERN_EN[k.attachment.main]}` : "no single pattern stands out"} (a leaning, not a label)` : "",
    k.notes.length ? `Notes they saved to remember:\n${k.notes.slice(0, MAX_CONTEXT_NOTES).map(n => `- (${n.kind}) ${n.text}`).join("\n")}` : "",
  ].filter(Boolean);
  return lines.length ? `What the member chose to tell Berri about themselves (use gently, only where it fits):\n${lines.join("\n")}` : "";
}
