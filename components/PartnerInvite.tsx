"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Gift, RefreshCw, Send } from "lucide-react";
import { CIRCLE_KINDS, type CircleKind } from "@/lib/circle/details";
import type { CircleDTO } from "@/lib/domain/types";
import { useI18n } from "@/lib/i18n/client";
import { createCircleAction, regenerateInviteAction, setCircleDetailsAction, trackAction } from "@/lib/server/actions";
import BerriWave from "./berripop/BerriWave";
import { Confirm, Sheet } from "./Modals";
import type { Run } from "./screens/types";

const log = (event: string, context: string) => void trackAction(event, context).catch(() => {});

/**
 * Inviting a partner in one tap: makes the shared circle when there is none
 * yet and opens the phone's share sheet with a ready message. Browsers without
 * one copy the link. Nothing is created until the member taps.
 * `source`: "prompt" (offered after the first step) or "home" (they asked for it).
 */
export default function PartnerInvite({ circle, paying, source, run, notify, onClose }: {
  circle: CircleDTO | null; paying: boolean; source: "prompt" | "home"; run: Run; notify: (m: string) => void; onClose: () => void;
}) {
  const { d, t } = useI18n();
  const c = d.circle;
  const p = d.partnerInvite;
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const linkFor = (code: string) => `${window.location.origin}/join/${code}`;
  const together = (circle?.members.length ?? 0) > 1;
  // Who it is for (optional): the circle's words and counter follow it.
  const [kind, setKind] = useState<CircleKind | null>(circle?.details?.kind ?? null);
  // Already chosen (when the circle was made, say): not asked again here.
  const [askKind] = useState(!kind);
  // It never stands in the way of the invite.
  const saveKind = (made: CircleDTO, k: CircleKind) => { if (made.details && made.details.kind !== k) void run(setCircleDetailsAction(made.id, { kind: k })); };

  useEffect(() => log("partner_invite_shown", source), [source]);

  function close() {
    if (source === "prompt") log("partner_invite_dismissed", source);
    onClose();
  }

  async function copy(code: string) {
    try {
      await navigator.clipboard.writeText(linkFor(code));
    } catch {
      // Clipboard can be blocked; the link stays visible to copy by hand.
      return;
    }
    setCopied(true);
    notify(c.copied);
    log("partner_invite_sent", "copied");
  }

  async function send() {
    setBusy(true);
    try {
      const target = circle ?? (await run(createCircleAction(p.circleName)))?.snapshot.circle;
      if (!target) return;
      if (!circle && kind) saveKind(target, kind);
      const code = target.inviteCode;
      if (typeof navigator.share !== "function") return await copy(code);
      try {
        await navigator.share({ text: t(p.message, { code }), url: linkFor(code) });
        log("partner_invite_sent", "shared");
        notify(p.sent);
        onClose();
      } catch {
        // Closed without sending, or the browser wants a fresh tap after the circle was made:
        // the link and the button are on screen now, so the next tap opens the share sheet.
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet kicker={circle ? circle.name : p.kicker} title={together ? c.inviteTitle : p.title} onClose={close}>
      <div className="stack-sm">
        <div className="invite-art"><BerriWave size={110} /></div>
        <p>{together ? c.inviteBody : p.body}</p>
        {!together && <p className="invite-gift"><Gift size={18} aria-hidden /> <span>{paying ? p.giftPartner : p.gift}</span></p>}
        {!together && askKind && (!circle || circle.details) && (
          <>
            <span className="field-label" id="invite-who">{d.together.inviteWho}</span>
            <div className="chip-row partner-invite-who" role="radiogroup" aria-labelledby="invite-who">
              {CIRCLE_KINDS.map(k => (
                <button key={k} type="button" role="radio" aria-checked={kind === k} className={`chip ${kind === k ? "is-active" : ""}`} onClick={() => { setKind(k); if (circle) saveKind(circle, k); }}>{d.together.inviteKinds[k]}</button>
              ))}
            </div>
          </>
        )}
        <button type="button" className="btn btn--primary btn--lg btn--block" disabled={busy} onClick={() => void send()}><Send size={18} aria-hidden /> {together ? p.sendAgain : p.send}</button>
        {circle ? (
          <>
            <div className="invite-link">
              <code>{linkFor(circle.inviteCode)}</code>
              <button type="button" className="icon-btn" onClick={() => void copy(circle.inviteCode)} aria-label={c.copy}>{copied ? <Check size={18} /> : <Copy size={18} />}</button>
            </div>
            <p className="muted invite-code">{c.codeLabel}: <strong>{circle.inviteCode}</strong></p>
          </>
        ) : null}
        {source === "prompt" ? (
          <>
            <button type="button" className="btn btn--ghost btn--block" onClick={close}>{p.later}</button>
            <p className="muted start-offer-small">{p.laterHint}</p>
          </>
        ) : circle?.role === "owner" && (
          <Confirm
            label={c.regenerate}
            icon={<RefreshCw size={14} />}
            question={c.regenerateConfirm}
            yes={c.regenerateYes}
            onConfirm={async () => {
              if (await run(regenerateInviteAction(circle.id))) { setCopied(false); notify(c.regenerated); }
            }}
          />
        )}
      </div>
    </Sheet>
  );
}
