import type { CircleKind } from "./circle/details";
import { baseRef, bankQuestion, bankQuestions, journeyPlan, type BankQuestion, type BankTheme } from "./questions/bank";
import type { CategoryId, JourneyNode, QuestTheme, Question, Tone, Week } from "./types";

/**
 * Language-neutral content structure. All text (question wording, prompts,
 * category and week names) lives in the i18n dictionaries, keyed by these ids.
 */

export const categoryTone: Record<CategoryId, Tone> = {
  emotions: "coral",
  needs: "sky",
  strengths: "sun",
  listening: "mint",
  communication: "purple",
  understanding: "coral",
  boundaries: "sky",
  "self-compassion": "mint",
  intentions: "sun",
  playful: "sun",
  confidence: "purple",
  friendship: "coral",
  curiosity: "sky",
  gratitude: "mint",
};

export const questThemes: QuestTheme[] = ["discover", "feel", "connect", "recharge", "grow"];

/** Theme for questions people write themselves, based on the topic they pick. */
export const categoryTheme: Record<CategoryId, QuestTheme> = {
  emotions: "feel",
  needs: "recharge",
  strengths: "grow",
  listening: "connect",
  communication: "connect",
  understanding: "connect",
  boundaries: "recharge",
  "self-compassion": "feel",
  intentions: "grow",
  playful: "recharge",
  confidence: "grow",
  friendship: "connect",
  curiosity: "discover",
  gratitude: "feel",
};

const j = (id: string, category: CategoryId, theme: QuestTheme, minutes = 2): Question => ({ id, category, theme, minutes, source: "journey" });
const l = (id: string, category: CategoryId, theme: QuestTheme, minutes = 2): Question => ({ id, category, theme, minutes, source: "library" });

/**
 * The first version of the 63-day journey (j01–j63). These ids stay valid so old
 * answers keep their question; the journey itself now follows `journeyPlan`.
 */
export const legacyJourneyQuestions: Question[] = [
  j("j01", "emotions", "feel"), j("j02", "emotions", "recharge"), j("j03", "needs", "connect"), j("j04", "needs", "recharge"),
  j("j05", "strengths", "grow"), j("j06", "strengths", "discover"), j("j07", "strengths", "discover", 4),
  j("j08", "listening", "connect"), j("j09", "listening", "connect"), j("j10", "communication", "feel"), j("j11", "communication", "connect"),
  j("j12", "understanding", "discover"), j("j13", "understanding", "connect"), j("j14", "understanding", "connect", 4),
  j("j15", "gratitude", "connect"), j("j16", "boundaries", "recharge"), j("j17", "boundaries", "grow"), j("j18", "intentions", "connect"),
  j("j19", "intentions", "grow"), j("j20", "intentions", "connect"), j("j21", "intentions", "grow", 4),
  // Chapter 2 (days 22-42) and chapter 3 (days 43-63).
  j("j22", "self-compassion", "feel"), j("j23", "self-compassion", "recharge"), j("j24", "emotions", "feel"), j("j25", "needs", "recharge"), j("j26", "self-compassion", "grow"), j("j27", "gratitude", "feel"), j("j28", "self-compassion", "feel", 4),
  j("j29", "emotions", "feel"), j("j30", "needs", "connect"), j("j31", "emotions", "discover"), j("j32", "needs", "recharge"), j("j33", "emotions", "feel"), j("j34", "communication", "connect"), j("j35", "emotions", "feel", 4),
  j("j36", "confidence", "grow"), j("j37", "confidence", "discover"), j("j38", "boundaries", "recharge"), j("j39", "intentions", "grow"), j("j40", "confidence", "connect"), j("j41", "intentions", "grow"), j("j42", "confidence", "grow", 4),
  j("j43", "curiosity", "discover"), j("j44", "curiosity", "connect"), j("j45", "curiosity", "discover"), j("j46", "playful", "recharge"), j("j47", "understanding", "connect"), j("j48", "curiosity", "discover"), j("j49", "curiosity", "discover", 4),
  j("j50", "friendship", "connect"), j("j51", "gratitude", "connect"), j("j52", "listening", "connect"), j("j53", "friendship", "recharge"), j("j54", "communication", "connect"), j("j55", "gratitude", "feel"), j("j56", "gratitude", "connect", 4),
  j("j57", "intentions", "grow"), j("j58", "strengths", "grow"), j("j59", "self-compassion", "feel"), j("j60", "intentions", "connect"), j("j61", "needs", "recharge"), j("j62", "intentions", "grow"), j("j63", "intentions", "grow", 4),
];

/** Topic and theme of each bank theme (A–I), for colours, badges and XP topics. */
const bankCategory: Record<BankTheme, [CategoryId, QuestTheme]> = {
  A: ["emotions", "feel"],
  B: ["understanding", "discover"],
  C: ["self-compassion", "feel"],
  D: ["understanding", "discover"],
  E: ["friendship", "connect"],
  F: ["boundaries", "recharge"],
  G: ["understanding", "discover"],
  H: ["intentions", "grow"],
  I: ["gratitude", "recharge"],
};

const fromBank = (b: BankQuestion, source: Question["source"]): Question =>
  ({ id: b.id, category: bankCategory[b.theme][0], theme: bankCategory[b.theme][1], minutes: 2, source });

const challenge = (id: string): Question =>
  id === "k42" ? j("k42", "confidence", "grow", 4) : legacyJourneyQuestions.find(q => q.id === id)!;

/** The 63-day journey in day order: bank questions, and a challenge every seventh day. */
export const journeyQuestions: Question[] = journeyPlan.map((id, i) =>
  (i + 1) % 7 === 0 ? challenge(id) : fromBank(bankQuestion(id)!, "journey"));

/** Bank questions that are not on the journey (used by the daily question and the guided sequences). */
export const otherBankQuestions: Question[] = bankQuestions
  .filter(b => !journeyPlan.includes(b.id))
  .map(b => fromBank(b, "bank"));


export const libraryQuestions: Question[] = [
  l("l13", "curiosity", "discover"), l("l14", "gratitude", "recharge"), l("l15", "emotions", "feel"),
  l("l16", "needs", "recharge"), l("l17", "confidence", "grow"),
  l("l01", "playful", "discover"), l("l02", "playful", "recharge"), l("l03", "playful", "recharge"),
  l("l04", "confidence", "feel"), l("l05", "confidence", "grow"),
  l("l06", "friendship", "connect"), l("l07", "friendship", "connect"),
  l("l08", "curiosity", "discover"), l("l09", "curiosity", "grow"),
  l("l10", "gratitude", "connect"), l("l11", "gratitude", "feel"),
  l("l12", "confidence", "discover"),
];

/** Questions for couples in the question library, with their own filter. */
export const coupleQuestions: Question[] = [
  l("p01", "gratitude", "connect"),
  l("p02", "needs", "feel"),
  l("p03", "friendship", "discover"),
  l("p04", "gratitude", "connect"),
  l("p05", "needs", "recharge"),
  l("p06", "listening", "connect"),
  l("p07", "communication", "connect"),
  l("p08", "communication", "feel"),
  l("p09", "playful", "recharge"),
  l("p10", "playful", "recharge"),
  l("p11", "understanding", "discover"),
  l("p12", "boundaries", "recharge"),
  l("p13", "strengths", "grow"),
  l("p14", "intentions", "grow"),
  l("p15", "intentions", "grow"),
];

/**
 * What a circle's shared daily question can be about once its members said what they are to each
 * other (circle_details.kind), in three depths that open one after the other (lib/questions/pickNext):
 * connecting (memories, likeness, appreciation), understanding (other views, roles, things unsaid)
 * and going deeper (needs, what to keep or change); then the three depths again, twice. Without a kind, or with "other", only the
 * general questions come. These are exercises for talking, not a validated instrument.
 */
const levels3 = (prefix: string, rows: [CategoryId, QuestTheme][]): Question[][] =>
  [0, 5, 10].map(from => rows.slice(from, from + 5).map(([category, theme], i) => l(`${prefix}${String(from + i + 1).padStart(2, "0")}`, category, theme)));
const couple = (...ids: string[]) => ids.map(id => coupleQuestions.find(q => q.id === id)!);

const firstLevels = {
  partner: [
    couple("p01", "p03", "p04", "p09", "p10"),
    couple("p02", "p06", "p11", "p13", "p14"),
    couple("p05", "p07", "p08", "p12", "p15"),
  ],
  parent: levels3("kp", [
    ["understanding", "discover"], ["gratitude", "connect"], ["friendship", "feel"], ["listening", "feel"], ["playful", "recharge"],
    ["understanding", "discover"], ["strengths", "grow"], ["curiosity", "discover"], ["curiosity", "discover"], ["understanding", "connect"],
    ["needs", "feel"], ["emotions", "feel"], ["self-compassion", "grow"], ["understanding", "feel"], ["intentions", "grow"],
  ]),
  siblings: levels3("ks", [
    ["playful", "feel"], ["friendship", "connect"], ["strengths", "grow"], ["curiosity", "discover"], ["friendship", "feel"],
    ["understanding", "discover"], ["understanding", "feel"], ["understanding", "grow"], ["understanding", "discover"], ["gratitude", "connect"],
    ["needs", "recharge"], ["needs", "feel"], ["communication", "connect"], ["understanding", "discover"], ["intentions", "grow"],
  ]),
  friends: levels3("kb", [
    ["friendship", "discover"], ["friendship", "feel"], ["strengths", "grow"], ["playful", "connect"], ["understanding", "discover"],
    ["curiosity", "discover"], ["needs", "recharge"], ["gratitude", "feel"], ["friendship", "grow"], ["confidence", "feel"],
    ["needs", "feel"], ["boundaries", "recharge"], ["intentions", "grow"], ["communication", "connect"], ["needs", "connect"],
  ]),
  family: levels3("kf", [
    ["gratitude", "grow"], ["friendship", "feel"], ["strengths", "connect"], ["curiosity", "discover"], ["gratitude", "connect"],
    ["needs", "feel"], ["understanding", "grow"], ["understanding", "discover"], ["playful", "recharge"], ["strengths", "connect"],
    ["listening", "connect"], ["needs", "feel"], ["boundaries", "grow"], ["emotions", "feel"], ["intentions", "grow"],
  ]),
};

/** Two more rounds of the same three depths, after the first fifteen of each kind. */
const moreLevels: Record<keyof typeof firstLevels, Question[][]> = {
  partner: [
    [l("p16", "curiosity", "discover"), l("p17", "friendship", "connect"), l("p18", "gratitude", "connect"), l("p19", "playful", "recharge"), l("p20", "gratitude", "connect"), l("p21", "strengths", "grow"), l("p22", "needs", "feel")],
    [l("p30", "understanding", "discover"), l("p31", "understanding", "discover"), l("p32", "needs", "feel"), l("p33", "understanding", "discover"), l("p34", "boundaries", "recharge"), l("p35", "communication", "connect"), l("p36", "confidence", "grow"), l("p37", "listening", "connect")],
    [l("p45", "intentions", "grow"), l("p46", "intentions", "grow"), l("p47", "confidence", "grow"), l("p48", "intentions", "grow"), l("p49", "communication", "connect"), l("p50", "needs", "feel"), l("p51", "needs", "feel")],
    [l("p23", "gratitude", "connect"), l("p24", "playful", "recharge"), l("p25", "friendship", "connect"), l("p26", "playful", "recharge"), l("p27", "strengths", "grow"), l("p28", "listening", "connect"), l("p29", "intentions", "grow")],
    [l("p38", "communication", "connect"), l("p39", "understanding", "discover"), l("p40", "understanding", "discover"), l("p41", "communication", "connect"), l("p42", "needs", "feel"), l("p43", "communication", "connect"), l("p44", "emotions", "feel")],
    [l("p52", "strengths", "grow"), l("p53", "curiosity", "discover"), l("p54", "needs", "feel"), l("p55", "communication", "connect"), l("p56", "listening", "connect"), l("p57", "curiosity", "discover")],
  ],
  parent: [
    [l("kp16", "playful", "recharge"), l("kp17", "playful", "recharge"), l("kp18", "friendship", "connect"), l("kp19", "gratitude", "connect"), l("kp20", "curiosity", "discover"), l("kp21", "friendship", "connect"), l("kp22", "curiosity", "discover")],
    [l("kp30", "understanding", "discover"), l("kp31", "needs", "feel"), l("kp32", "listening", "connect"), l("kp33", "understanding", "discover"), l("kp34", "boundaries", "recharge"), l("kp35", "understanding", "discover"), l("kp36", "understanding", "discover")],
    [l("kp43", "intentions", "grow"), l("kp44", "communication", "connect"), l("kp45", "needs", "feel"), l("kp46", "listening", "connect"), l("kp47", "emotions", "feel"), l("kp48", "communication", "connect")],
    [l("kp23", "gratitude", "connect"), l("kp24", "friendship", "connect"), l("kp25", "playful", "recharge"), l("kp26", "strengths", "grow"), l("kp27", "friendship", "connect"), l("kp28", "communication", "connect"), l("kp29", "listening", "connect")],
    [l("kp37", "emotions", "feel"), l("kp38", "confidence", "grow"), l("kp39", "boundaries", "recharge"), l("kp40", "gratitude", "connect"), l("kp41", "communication", "connect"), l("kp42", "strengths", "grow")],
    [l("kp49", "intentions", "grow"), l("kp50", "needs", "feel"), l("kp51", "gratitude", "connect"), l("kp52", "curiosity", "discover"), l("kp53", "communication", "connect")],
  ],
  siblings: [
    [l("ks16", "playful", "recharge"), l("ks17", "playful", "recharge"), l("ks18", "strengths", "grow"), l("ks19", "playful", "recharge"), l("ks20", "curiosity", "discover")],
    [l("ks25", "understanding", "discover"), l("ks26", "needs", "feel"), l("ks27", "understanding", "discover")],
    [l("ks30", "communication", "connect"), l("ks31", "communication", "connect"), l("ks32", "intentions", "grow")],
    [l("ks21", "understanding", "discover"), l("ks22", "friendship", "connect"), l("ks23", "gratitude", "connect"), l("ks24", "playful", "recharge")],
    [l("ks28", "emotions", "feel"), l("ks29", "understanding", "discover")],
    [l("ks33", "listening", "connect"), l("ks34", "intentions", "grow")],
  ],
  friends: [
    [l("kb16", "playful", "recharge"), l("kb17", "playful", "recharge"), l("kb18", "playful", "recharge"), l("kb19", "friendship", "connect"), l("kb20", "friendship", "connect")],
    [l("kb25", "understanding", "discover"), l("kb26", "communication", "connect"), l("kb27", "understanding", "discover"), l("kb28", "listening", "connect"), l("kb29", "understanding", "discover")],
    [l("kb34", "intentions", "grow")],
    [l("kb21", "gratitude", "connect"), l("kb22", "curiosity", "discover"), l("kb23", "listening", "connect"), l("kb24", "intentions", "grow")],
    [l("kb30", "confidence", "grow"), l("kb31", "boundaries", "recharge"), l("kb32", "friendship", "connect"), l("kb33", "curiosity", "discover")],
    [l("kb35", "boundaries", "recharge")],
  ],
  family: [
    [l("kf16", "curiosity", "discover"), l("kf17", "friendship", "connect"), l("kf18", "gratitude", "connect"), l("kf19", "understanding", "discover"), l("kf20", "playful", "recharge"), l("kf21", "curiosity", "discover")],
    [l("kf27", "understanding", "discover"), l("kf28", "understanding", "discover"), l("kf29", "gratitude", "connect"), l("kf30", "understanding", "discover")],
    [l("kf34", "friendship", "connect"), l("kf35", "communication", "connect"), l("kf36", "confidence", "grow"), l("kf37", "intentions", "grow")],
    [l("kf22", "playful", "recharge"), l("kf23", "strengths", "grow"), l("kf24", "strengths", "grow"), l("kf25", "gratitude", "connect"), l("kf26", "playful", "recharge")],
    [l("kf31", "needs", "feel"), l("kf32", "curiosity", "discover"), l("kf33", "boundaries", "recharge")],
    [l("kf38", "needs", "feel"), l("kf39", "communication", "connect"), l("kf40", "listening", "connect")],
  ],
};

export const kindLevels: Partial<Record<CircleKind, Question[][]>> = Object.fromEntries(
  (Object.keys(firstLevels) as (keyof typeof firstLevels)[]).map(k => [k, [...firstLevels[k], ...moreLevels[k]]]));
export const kindQuestions: Question[] = Object.values(kindLevels).flat(2);

const kindIds = new Set(kindQuestions.map(q => q.id));
const deepIds = new Set(Object.values(kindLevels).flatMap(x => x.filter((_, i) => i % 3 === 2).flat()).map(q => q.id));
/** A question about what the members are to each other (also as a repeat, `p01:r2`). */
export const isKindQuestion = (ref: string) => kindIds.has(baseRef(ref));
/** One of the deepest of them: the member is reminded that sharing is up to them. */
export const isDeepKindQuestion = (ref: string) => deepIds.has(baseRef(ref));

/** The built-in journey comes in chapters of 21 days (3 weeks of 7). */
export const CHAPTER_DAYS = 21;
const WEEK_TONES = ["coral", "sky", "mint", "sun", "purple", "coral", "sky", "mint", "sun"] as const;

export const weeks: Week[] = WEEK_TONES.map((tone, i) => ({ week: i + 1, tone }));

export const journeyNodes: JourneyNode[] = journeyQuestions.map((q, i) => ({
  id: `day-${i + 1}`,
  day: i + 1,
  week: Math.floor(i / 7) + 1,
  chapter: Math.floor(i / CHAPTER_DAYS) + 1,
  kind: (i + 1) % 7 === 0 ? "challenge" : "quest",
  questionId: q.id,
}));

export const CHAPTERS = journeyNodes.length / CHAPTER_DAYS;
export const chapterOf = (day: number) => Math.ceil(day / CHAPTER_DAYS);
export const chapterNodes = (chapter: number) => journeyNodes.filter(n => n.chapter === chapter);
export const chapterWeeks = (chapter: number) => [...new Set(chapterNodes(chapter).map(n => n.week))];

export const builtInQuestions: Question[] = [
  ...journeyQuestions,
  ...legacyJourneyQuestions.filter(q => !journeyPlan.includes(q.id)),
  ...otherBankQuestions,
  ...libraryQuestions,
  ...kindQuestions,
];

/** The old journey question of a day (for members who answered it before the new journey). */
export const legacyJourneyId = (day: number) => legacyJourneyQuestions[day - 1]?.id;

export const XP_RULES = {
  daily: 20,
  reflection: 5,
  newTopic: 10,
  bonus: 10,
  weekly: 50,
  /** A finished step on My Path. */
  step: 5,
  /** A saved journal entry (its content is never read for this). */
  journal: 5,
  /** Steps and journal entries together earn at most this much per day. */
  growthDailyCap: 15,
} as const;

/**
 * Level thresholds; names are in the dictionaries (`gamification.levels`).
 * Append entries to extend; levels past the last keep counting every `overflowStep` XP.
 */
export const levels = [
  { level: 1, min: 0 },
  { level: 2, min: 60 },
  { level: 3, min: 150 },
  { level: 4, min: 300 },
  { level: 5, min: 500 },
  { level: 6, min: 800 },
  { level: 7, min: 1200 },
];
export const overflowStep = 500;

/**
 * Words for "My Inner World". Deliberately an unsorted cloud: no groups and
 * no scores on screen. Each only tints that day in the mood calendar, as one of
 * the soft "How are you?" colours (lib/checkin/moodCalendar). Text is in the
 * dictionaries (`innerWorld.words`).
 */
export const feelingWords = [
  "calm", "curious", "tired", "hopeful", "restless", "grateful", "tender", "proud",
  "overwhelmed", "light", "lonely", "playful", "content", "unsure", "energised", "sad",
  "relieved", "excited", "irritated", "safe", "nostalgic", "inspired", "anxious", "cosy",
] as const;
export type FeelingWord = (typeof feelingWords)[number];

/** Original companions that join the mascot (Berripop) through participation. */
export const companions = ["nubi", "zing", "kobi"] as const;
export type CompanionId = (typeof companions)[number];

/** Optional prompts each companion offers in My Inner World (text in dictionaries). */
export const companionPrompts: Record<CompanionId, readonly string[]> = {
  nubi: ["nubi-1", "nubi-2"],
  zing: ["zing-1", "zing-2"],
  kobi: ["kobi-1", "kobi-2"],
};
