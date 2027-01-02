"use client";

import { useCallback, useEffect, useState } from "react";
import type { GameState } from "@/lib/games/rules";
import { gameStateAction } from "@/lib/server/actions";

const seenKey = (gameId: string) => `berripop.gameSeen.${gameId}`;
/** How many results of this game this device has shown; one more than all of them: the summary too. */
export function seenOf(gameId: string): number {
  try { return Number(window.localStorage.getItem(seenKey(gameId))) || 0; } catch { return 0; }
}
export function markSeen(gameId: string, n: number) {
  try { window.localStorage.setItem(seenKey(gameId), String(n)); } catch { /* shown again next time */ }
}

const votedKey = (gameId: string) => `berripop.gameVoted.${gameId}`;
/** The question after the last one this device voted on, so the line on Today goes away at once. */
export function votedOf(gameId: string): number {
  try { return Number(window.localStorage.getItem(votedKey(gameId))) || 0; } catch { return 0; }
}
export function markVoted(gameId: string, question: number) {
  try { window.localStorage.setItem(votedKey(gameId), String(question + 1)); } catch { /* the line goes with the next load */ }
}

/** The circle's game: there from the app's own load, then read again on open and when the app comes back, and every few seconds while `live`. Null: not loaded, or there are no games yet. */
export function useGame(circleId: string | undefined, live: boolean, loaded: GameState | null, initial: GameState | null = null) {
  const [state, setState] = useState<GameState | null>(initial ?? loaded);
  useEffect(() => { if (!initial && loaded) setState(loaded); }, [loaded, initial]);
  const load = useCallback(() => {
    if (!circleId || initial) return;
    void gameStateAction(circleId).then(s => s && setState(s)).catch(() => {});
  }, [circleId, initial]);
  useEffect(() => {
    load();
    const back = () => { if (document.visibilityState === "visible") load(); };
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, [load]);
  useEffect(() => {
    if (!live) return;
    const t = window.setInterval(() => { if (document.visibilityState === "visible") load(); }, 4000);
    return () => window.clearInterval(t);
  }, [live, load]);
  return [state, setState] as const;
}
