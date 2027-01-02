"use client";

import { useEffect, useState } from "react";
import { Dices } from "lucide-react";
import { GAME_COPY } from "@/lib/games/copy";
import { useI18n } from "@/lib/i18n/client";
import { gameNewsAction } from "@/lib/server/actions";
import type { GameNews } from "@/lib/games/rules";
import HomeNotice from "../home/HomeNotice";
import { seenOf } from "./useGame";

const closedKey = "berripop.gameNoticeClosed";

/** On Today: a game is on with this member, or has just ended. Closing it hides that question's line only. */
export default function GameNotice({ loaded, onOpen, initial }: { /** From the app's own load. */ loaded?: GameNews[]; onOpen: (circleId: string) => void; /** Sample for the local preview. */ initial?: GameNews[] }) {
  const { locale } = useI18n();
  const c = GAME_COPY[locale === "en" ? "en" : "hu"];
  const [news, setNews] = useState<GameNews[]>([]);
  const [closed, setClosed] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    const load = () => {
      if (document.visibilityState !== "visible") return;
      const show = (list: GameNews[]) => { if (live) setNews(list.filter(g => !g.done || seenOf(g.id) <= g.total)); };
      if (initial) return show(initial);
      show(loaded ?? []);
      void gameNewsAction().then(show).catch(() => {});
    };
    try { setClosed(window.localStorage.getItem(closedKey)); } catch { /* private mode */ }
    load();
    document.addEventListener("visibilitychange", load);
    return () => { live = false; document.removeEventListener("visibilitychange", load); };
  }, [initial, loaded]);
  const item = news.find(g => `${g.id}:${g.question}` !== closed);
  if (!item) return null;
  const close = () => {
    const key = `${item.id}:${item.question}`;
    try { window.localStorage.setItem(closedKey, key); } catch { /* comes back next time */ }
    setClosed(key);
  };
  const title = item.done ? c.news.done : item.question < 0 && item.host ? c.news.invite(item.host) : c.news.on;
  return <HomeNotice icon={<Dices size={22} />} title={title} sub={item.done ? c.news.doneSub : item.question < 0 ? c.news.lobby(c.name[item.kind]) : c.news.open(c.name[item.kind], item.question + 1, item.total)} onOpen={() => onOpen(item.circleId)} onClose={close} />;
}
