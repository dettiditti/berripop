import type { OpenRequest } from "@/lib/nativeBridge";

/** An older request (the member signed in or finished something else meanwhile) is let go. */
export const OPEN_FRESH_MS = 60_000;

/** Where a shortcut on the app icon or the note widget wants to go; null when unknown or out of date. */
export function openPlace(r: { place?: unknown; at?: unknown }, now: number): OpenRequest["place"] | null {
  if (r.place !== "journal" && r.place !== "note" && r.place !== "calm" && r.place !== "circle") return null;
  return typeof r.at === "number" && Math.abs(now - r.at) <= OPEN_FRESH_MS ? r.place : null;
}
