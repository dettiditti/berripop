/* The screens of the app and the menu place each belongs to (no UI here, so tests can read it). */

export type Tab = "home" | "goals" | "journal" | "journey" | "world" | "self" | "relationship" | "explore" | "circle" | "profile";
export const TABS: readonly Tab[] = ["home", "goals", "journal", "journey", "world", "self", "relationship", "explore", "circle", "profile"];

/** The place a screen belongs to, so the menu always shows where the member is. */
export const PARENT_TAB: Partial<Record<Tab, Tab>> = { world: "home", goals: "journey", relationship: "self", explore: "self" };
