"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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

/** How often a device in the game asks for news, which also tells the others it is there (AWAY_MS in lib/games/rules). */
const EVERY_MS = 2500;

/**
 * The circle's game: there from the app's own load, then read again on open and
 * when the app comes back. While `live`, this device is in the game: it asks
 * every few seconds, and says so when it leaves. Null: not loaded, or there are
 * no games yet.
 */
export function useGame(circleId: string | undefined, live: boolean, loaded: GameState | null, initial: GameState | null = null) {
  const [state, setState] = useState<GameState | null>(initial ?? loaded);
  const shown = useRef<string | undefined>(undefined);
  useEffect(() => { shown.current = state?.game?.id; }, [state]);
  const take = useCallback((next: GameState | null) => {
    if (!next) return;
    setState(cur => {
      const g = cur?.game;
      // The end of a game is read through before a new one takes its place.
      const reading = shown.current && g && g.status !== "open" && next.game?.id !== g.id && seenOf(g.id) <= g.results.length;
      return reading ? cur : next;
    });
  }, []);
  useEffect(() => { if (!initial && loaded) take(loaded); }, [loaded, initial, take]);
  useEffect(() => {
    if (!circleId || initial) return;
    let waiting = false;
    const load = () => {
      // One question at a time, so a slow connection does not pile them up.
      if (waiting || document.visibilityState !== "visible") return;
      waiting = true;
      void gameStateAction(circleId, live ? { here: shown.current } : {}).then(take).catch(() => {}).finally(() => { waiting = false; });
    };
    load();
    document.addEventListener("visibilitychange", load);
    const timer = live ? window.setInterval(load, EVERY_MS) : undefined;
    return () => {
      document.removeEventListener("visibilitychange", load);
      window.clearInterval(timer);
      if (live && shown.current) void gameStateAction(circleId, { left: shown.current }).catch(() => {});
    };
  }, [circleId, initial, live, take]);
  return [state, setState] as const;
}
