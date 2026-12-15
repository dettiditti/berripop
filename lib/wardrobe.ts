/*
 * Berri's treasure chest: stars the member collects by feeding Berri, and the
 * little things they can pick with them (something for Berri to wear, things
 * for Berri's world). Stars are never sold and nothing here costs money: they
 * only come from taking part, one per kind of "food" a day (a question, a
 * check-in, a moment), so at most three a day. Shared by the server (which
 * decides) and the app (which shows).
 */

import type { TodaySurprise } from "./surprise";

export type ItemKind = "head" | "world";

export const HEAD_ITEMS = ["capblue", "cappink", "beanie", "cowboy", "aviator"] as const;
export const WORLD_ITEMS = ["bench", "sunflowers", "birdhouse", "swing", "lights", "mushroom", "rainbow", "snowfall", "sled", "snowman", "firtree"] as const;
export type HeadItemId = (typeof HEAD_ITEMS)[number];
export type WorldItemId = (typeof WORLD_ITEMS)[number];
export type ItemId = HeadItemId | WorldItemId;

/** Price in stars. A member who feeds Berri most days gets the first thing within a few days. */
export const PRICES: Record<ItemId, number> = {
  capblue: 10, cappink: 10, beanie: 15, cowboy: 22, aviator: 30,
  bench: 3, sunflowers: 4, birdhouse: 5, swing: 15, lights: 18, mushroom: 22, rainbow: 30,
  snowfall: 10, sled: 12, snowman: 15, firtree: 20,
};

/*
 * Seasonal things: they can be picked only in their season, and they are out
 * in Berri's world only then. A member keeps what they picked; it comes back
 * with its season (a snowman in July would look lost).
 */
export type Season = "winter" | "spring" | "summer" | "autumn";

/** Winter is November to February, so the winter things arrive with the first cold weeks. */
export function seasonOf(date: string): Season {
  const month = Number(date.slice(5, 7));
  if (month >= 11 || month <= 2) return "winter";
  if (month <= 5) return "spring";
  if (month <= 8) return "summer";
  return "autumn";
}

export const ITEM_SEASON: Partial<Record<ItemId, Season>> = { snowfall: "winter", sled: "winter", snowman: "winter", firtree: "winter" };

/** True for everyday things, and for seasonal ones in their season. `date` is "YYYY-MM-DD". */
export const inSeason = (id: ItemId, date: string) => !ITEM_SEASON[id] || ITEM_SEASON[id] === seasonOf(date);

/**
 * Dressing Berri is switched off for now: the hats are not offered, and Berri
 * wears none, until each pose has its own hatted picture. Anything a member
 * already picked stays theirs and comes back when this is switched on.
 */
export const DRESSING_ENABLED = false;

/** Things for Berri to wear, each with its own picture in public/berri/wear; a head item is offered only when listed here. */
export const WEAR_READY: Record<HeadItemId, boolean> = { capblue: true, cappink: true, beanie: true, cowboy: true, aviator: true };

export const isHeadItem = (id: string): id is HeadItemId => (HEAD_ITEMS as readonly string[]).includes(id);
export const isWorldItem = (id: string): id is WorldItemId => (WORLD_ITEMS as readonly string[]).includes(id);
export const isItem = (id: string): id is ItemId => isHeadItem(id) || isWorldItem(id);
export const kindOf = (id: ItemId): ItemKind => (isHeadItem(id) ? "head" : "world");
/** Offered in the chest on `date` ("YYYY-MM-DD"). */
export const isOffered = (id: ItemId, date: string) => inSeason(id, date) && (!isHeadItem(id) || (DRESSING_ENABLED && WEAR_READY[id]));

/** Stars earned: one for each day with each kind of food (question, check-in, moment). */
export function starsEarned(input: { questionDates: Iterable<string>; checkinDates: Iterable<string>; momentDates: Iterable<string> }): number {
  return new Set(input.questionDates).size + new Set(input.checkinDates).size + new Set(input.momentDates).size;
}

/**
 * Berri's starter gift: stars given once, at the member's first feeding (any
 * food on any day), so the first world thing can be picked on day one. It is
 * counted from "has fed at least once", so members who joined earlier get it
 * at their next feeding, and it can never be given twice.
 */
export const STARTER_STARS = 5;
export const starterStars = (fedEver: boolean) => (fedEver ? STARTER_STARS : 0);

/** Stars paid for what the member owns; things received as gifts (the advent calendar) cost nothing. */
export function starsSpent(owned: Iterable<string>, gifted: Iterable<string> = []): number {
  const free = new Set(gifted);
  let n = 0;
  for (const id of owned) if (isItem(id) && !free.has(id)) n += PRICES[id];
  return n;
}

export type WardrobeDTO = {
  earned: number;
  spent: number;
  balance: number;
  owned: ItemId[];
  /** The member has fed Berri at least once, so the starter gift is in `earned`. */
  starter: boolean;
  /** Berri's daily surprise for today, when it runs (lib/surprise); null in December and before it starts. */
  surprise: TodaySurprise | null;
  /** What Berri wears (at most one head item) and which world things are out. */
  equipped: ItemId[];
};

export function wardrobeOf(earned: number, rows: { itemId: string; equipped: boolean }[], gifted: string[] = [], extra: { starter?: boolean; surprise?: TodaySurprise | null } = {}): WardrobeDTO {
  const valid = rows.filter(r => isItem(r.itemId));
  const owned = valid.map(r => r.itemId as ItemId);
  const spent = starsSpent(owned, gifted);
  return { earned, spent, balance: Math.max(0, earned - spent), owned, starter: extra.starter ?? false, surprise: extra.surprise ?? null, equipped: valid.filter(r => r.equipped).map(r => r.itemId as ItemId) };
}

export type BuyCheck = { ok: true } | { ok: false; reason: "unknown" | "owned" | "stars" };

export function canBuy(w: WardrobeDTO, id: string, date: string): BuyCheck {
  if (!isItem(id) || !isOffered(id, date)) return { ok: false, reason: "unknown" };
  if (w.owned.includes(id)) return { ok: false, reason: "owned" };
  if (w.earned - w.spent < PRICES[id]) return { ok: false, reason: "stars" };
  return { ok: true };
}

/** The head item Berri wears, if any. */
export function wornHeadItem(w: Pick<WardrobeDTO, "equipped"> | null | undefined): HeadItemId | null {
  if (!DRESSING_ENABLED) return null;
  return (w?.equipped.find(isHeadItem) as HeadItemId | undefined) ?? null;
}
