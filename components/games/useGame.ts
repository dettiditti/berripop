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

/** The circle's game: loaded on open and when the app comes back, and every few seconds while `live`. Null: not loaded, or there are no games yet. */
export function useGame(circleId: string | undefined, live: boolean, initial: GameState | null = null) {
  const [state, setState] = useState<GameState | null>(initial);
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
