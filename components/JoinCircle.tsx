"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { Gift } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { APP_STORE_URL, isNativeApp } from "@/lib/native";
import { joinCircleAction, previewInviteAction } from "@/lib/server/actions";
import AuthShell from "./AuthShell";
import BerripopMascot from "./berripop/BerripopMascot";

type Preview = { name: string; members: number; alreadyMember: boolean } | "not_found" | null;
export type JoinStep = "loading" | "signed_out" | "gone" | "already" | "ready" | "joined";

/** /join/<code>: shows who invites, asks to sign in if needed, then joins on an explicit tap. */
export default function JoinCircle({ code, inviter, gone }: { code: string; inviter?: string; gone?: boolean }) {
  const { isLoaded, isSignedIn } = useAuth();
  const [preview, setPreview] = useState<Preview>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [gift, setGift] = useState(false);
  const [joined, setJoined] = useState(false);

  useEffect(() => {
    if (!isSignedIn) return;
    previewInviteAction(code).then(r => setPreview(r.ok ? r : "not_found")).catch(() => setFailed(true));
  }, [code, isSignedIn]);

  async function join() {
    setBusy(true);
    setFailed(false);
    const r = await joinCircleAction(code).catch(() => null);
    setBusy(false);
    if (!r?.ok) return setFailed(true);
    setGift(!!r.snapshot.account.entitlements.gift);
    setJoined(true);
  }

  const step: JoinStep = joined ? "joined"
    : gone || preview === "not_found" ? "gone"
    : !isLoaded ? "loading"
    : !isSignedIn ? "signed_out"
    : !preview ? "loading"
    : preview.alreadyMember ? "already" : "ready";
  return <JoinCard code={code} inviter={inviter} step={step} gift={gift} busy={busy} failed={failed} onJoin={() => void join()} />;
}

export function JoinCard({ code, inviter, step, gift = false, busy = false, failed = false, onJoin }: {
  code: string; inviter?: string; step: JoinStep; gift?: boolean; busy?: boolean; failed?: boolean; onJoin: () => void;
}) {
  const { d, t } = useI18n();
  const c = d.invite;
  // Only on an iPhone browser: the app is worth getting, with the same account.
  const [iphone, setIphone] = useState(false);
  useEffect(() => setIphone(/iPhone/.test(navigator.userAgent) && !isNativeApp(navigator.userAgent)), []);
  const back = encodeURIComponent(`/join/${code}`);
  const inviting = step === "signed_out" || step === "ready";
  return (
    <AuthShell>
      <section className="card join-card">
        <BerripopMascot pair mood="excited" size={80} />
        <h1>{step === "joined" ? c.joined : inviter ? t(c.titleFrom, { name: inviter }) : c.title}</h1>
        {inviting && (
          <>
            <p>{c.about}</p>
            <p className="invite-gift"><Gift size={18} aria-hidden /> <span>{c.gift}</span></p>
          </>
        )}
        {step === "loading" && <p className="muted">{t(d.common.loading)}</p>}
        {step === "gone" && (
          <>
            <p className="muted">{c.notFound}</p>
            {/* The app has no address bar or back button, so there must be a way on. */}
            <Link className="btn btn--primary btn--block" href="/">{c.open}</Link>
          </>
        )}
        {step === "signed_out" && (
          <>
            <Link className="btn btn--primary btn--block" href={`/sign-up?redirect_url=${back}`}>{d.auth.signUp}</Link>
            <Link className="btn btn--ghost btn--block" href={`/sign-in?redirect_url=${back}`}>{d.auth.signIn}</Link>
          </>
        )}
        {step === "ready" && <button className="btn btn--primary btn--block" disabled={busy} onClick={onJoin}>{c.join}</button>}
        {step === "already" && <p className="muted">{c.already}</p>}
        {step === "joined" && <p>{gift ? c.joinedGift : c.joinedBody}</p>}
        {(step === "already" || step === "joined") && (
          <>
            <Link className="btn btn--primary btn--block" href="/">{c.open}</Link>
            {iphone && <a className="btn btn--ghost btn--block" href={APP_STORE_URL}>{c.getApp}</a>}
            {iphone && <p className="muted start-offer-small">{c.getAppHint}</p>}
          </>
        )}
        {failed && <p className="field-hint" role="alert">{d.auth.error}</p>}
      </section>
    </AuthShell>
  );
}
