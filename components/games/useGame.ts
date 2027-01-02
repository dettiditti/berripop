"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { GameDTO, GameState } from "@/lib/games/rules";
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
const EVERY_MS = 2000;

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

/** What is left until the open question opens and closes, counted on this device from when the server sent it. */
export function useTimeLeft(game: GameDTO | null, live: boolean) {
  const [left, setLeft] = useState({ opens: game?.opensIn ?? 0, closes: game?.closesIn ?? 0 });
  const [of, setOf] = useState(game);
  // A newer answer counts from its first render on.
  if (of !== game) {
    setOf(game);
    setLeft({ opens: game?.opensIn ?? 0, closes: game?.closesIn ?? 0 });
  }
  useEffect(() => {
    if (!game || !live || (!game.opensIn && !game.closesIn)) return;
    const from = Date.now();
    const t = window.setInterval(() => {
      const gone = Date.now() - from;
      setLeft({ opens: Math.max(0, game.opensIn - gone), closes: Math.max(0, game.closesIn - gone) });
    }, 200);
    return () => window.clearInterval(t);
  }, [game, live]);
  return left;
}
