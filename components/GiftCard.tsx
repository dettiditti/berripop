"use client";

import { useEffect, useState } from "react";
import { Gift } from "lucide-react";
import type { AccountDTO } from "@/lib/domain/types";
import { useI18n } from "@/lib/i18n/client";
import HomeNotice from "./home/HomeNotice";
import { useNotes } from "./notes/NotesLayer";

const closedKey = (memberId: string) => `berripop.giftClosed.${memberId}`;

/** On Today while the couple gift runs: what it is and until when, until the member closes it. Tapping it writes a note, the thing to try with it. */
export default function GiftCard({ account, memberId }: { account: AccountDTO; memberId: string }) {
  const { d, t, date } = useI18n();
  const notes = useNotes();
  const until = account.entitlements.gift;
  // Read after mounting, so the server render and the first paint agree.
  const [show, setShow] = useState(false);
  useEffect(() => {
    let closed = false;
    try { closed = window.localStorage.getItem(closedKey(memberId)) === until; } catch { /* private mode */ }
    setShow(!closed);
  }, [memberId, until]);
  if (!until || !show) return null;
  function close() {
    try { window.localStorage.setItem(closedKey(memberId), until!); } catch { /* comes back next time */ }
    setShow(false);
  }
  return (
    <HomeNotice icon={<Gift size={22} />} title={d.partnerInvite.giftTitle} sub={t(notes.canSend ? d.partnerInvite.giftShortNote : d.partnerInvite.giftShort, { date: date(until.slice(0, 10), "long") })}
      onOpen={notes.canSend ? () => notes.openComposer() : undefined} onClose={close} />
  );
}
