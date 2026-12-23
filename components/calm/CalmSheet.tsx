"use client";

import { useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Bell, BellOff, Lock, Pause, Play, Wind, Waves } from "lucide-react";
import {
  BREATH_MINUTES, BREATH_PATTERNS, breathAt, CALM_COPY, clock, FREE_MINUTES, patternById, patternOpen, sessionCycles, cycleSeconds,
  SOUND_TIMERS, SOUNDS, soundOpen, type BreathPatternId, type SoundId,
} from "@/lib/calm";
import { useI18n } from "@/lib/i18n/client";
import { prefersReducedMotion } from "@/lib/motion";
import { hapticBreathIn, hapticSuccess, hapticTap } from "@/lib/nativeBridge";
import { trackAction } from "@/lib/server/actions";
import { Sheet } from "../Modals";
import UpgradePrompt, { OfferContext } from "../billing/UpgradePrompt";
import { Soundscape } from "./soundscape";

export type CalmFrom = "home" | "checkin" | "whats_new" | "shortcut";

/** Premium-like access on the client: a paid plan or the running trial. Only fixed content is gated here. */
export function useCalmPremium(): boolean {
  const { account } = useContext(OfferContext);
  return !!account && account.entitlements.tier !== "free";
}

/** The breathing exercise and the calming sounds, in one sheet. */
const noSubscribe = () => () => {};

export default function CalmSheet({ from, onClose }: { from: CalmFrom; onClose: () => void }) {
  const { locale } = useI18n();
  const c = CALM_COPY[locale];
  const [tab, setTab] = useState<"breath" | "sounds">("breath");
  const [locked, setLocked] = useState(false);
  const offer = useRef<HTMLDivElement>(null);
  // A locked choice brings the Premium offer into view.
  const lock = () => { setLocked(true); window.setTimeout(() => offer.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 50); };
  const player = useSoundPlayer();
  useEffect(() => { void trackAction("calm_opened", from).catch(() => {}); }, [from]);
  return (
    <Sheet title={c.title} kicker={c.kicker} onClose={onClose}>
      <div className="calm">
        <div className="calm-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={tab === "breath"} className={`chip ${tab === "breath" ? "is-active" : ""}`} onClick={() => setTab("breath")}><Wind size={15} aria-hidden /> {c.tabs.breath}</button>
          <button type="button" role="tab" aria-selected={tab === "sounds"} className={`chip ${tab === "sounds" ? "is-active" : ""}`} onClick={() => setTab("sounds")}><Waves size={15} aria-hidden /> {c.tabs.sounds}</button>
        </div>
        {tab === "breath" ? <Breathing player={player} onLocked={lock} /> : <Sounds player={player} onLocked={lock} />}
        {locked && <div ref={offer}><UpgradePrompt kind="calm" force atLimit /></div>}
      </div>
    </Sheet>
  );
}

type Player = ReturnType<typeof useSoundPlayer>;

/** One sound player for the whole sheet, so a sound keeps playing while switching to breathing. */
function useSoundPlayer() {
  const engine = useRef<Soundscape | null>(null);
  const [playing, setPlaying] = useState<SoundId | null>(null);
  const [volume, setVolumeState] = useState(0.7);
  const [timer, setTimerState] = useState<number | null>(null);
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const get = () => (engine.current ??= new Soundscape());

  useEffect(() => () => engine.current?.close(), []);
  useEffect(() => {
    if (endsAt === null) return;
    const t = window.setInterval(() => {
      const n = Date.now();
      setNow(n);
      if (n >= endsAt) { engine.current?.stop(8); setPlaying(null); setEndsAt(null); }
    }, 1000);
    return () => window.clearInterval(t);
  }, [endsAt]);

  function play(id: SoundId | null) {
    if (id === null || playing === id) { engine.current?.stop(); setPlaying(null); setEndsAt(null); return; }
    const e = get();
    e.setVolume(volume);
    void e.play(id).then(ok => { if (!ok) setPlaying(p => (p === id ? null : p)); });
    setPlaying(id);
    setEndsAt(timer ? Date.now() + timer * 60_000 : null);
    setNow(Date.now());
    void trackAction("calm_sound_started", id).catch(() => {});
  }
  function setVolume(v: number) { setVolumeState(v); engine.current?.setVolume(v); }
  function setTimer(m: number | null) { setTimerState(m); if (playing) { setEndsAt(m ? Date.now() + m * 60_000 : null); setNow(Date.now()); } }

  return { playing, volume, timer, endsAt, now, play, setVolume, setTimer, prime: () => get().prime(), exhale: (seconds: number) => get().exhale(seconds) };
}

function Breathing({ player, onLocked }: { player: Player; onLocked: () => void }) {
  const { locale } = useI18n();
  const c = CALM_COPY[locale];
  const premium = useCalmPremium();
  const [pattern, setPattern] = useState<BreathPatternId>("calm");
  const [minutes, setMinutes] = useState(FREE_MINUTES);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [done, setDone] = useState(false);
  const p = patternById(pattern);
  const cycles = sessionCycles(p, premium ? minutes : FREE_MINUTES);
  const elapsed = startedAt === null ? 0 : (now - startedAt) / 1000;
  const at = startedAt === null ? null : breathAt(p, cycles, elapsed);
  const step = at && !at.done ? at : null;
  const lastStep = useRef<string>("");
  const [tone, setTone] = useState(true);

  useEffect(() => {
    if (startedAt === null) return;
    const t = window.setInterval(() => setNow(Date.now()), 200);
    return () => window.clearInterval(t);
  }, [startedAt]);

  // A gentle tap at each new step; at the end, the finish.
  useEffect(() => {
    if (!at) return;
    if (at.done) {
      setStartedAt(null);
      setDone(true);
      hapticSuccess();
      void trackAction("calm_breath_completed", pattern).catch(() => {});
      return;
    }
    const key = `${at.cycle}:${at.step}`;
    if (key !== lastStep.current) {
      lastStep.current = key;
      // Eyes closed: two firm taps to breathe in, a soft whoosh for the whole out-breath, a light tap otherwise.
      if (tone && at.phase === "in") hapticBreathIn();
      else if (elapsed > 0.5) hapticTap();
      if (tone && at.phase === "out") player.exhale(p.steps[at.step].seconds);
    }
  }, [at, pattern, elapsed, tone, player, p]);

  function choose(id: BreathPatternId) {
    if (!patternOpen(id, premium)) { onLocked(); return; }
    setPattern(id);
  }
  function start() {
    player.prime();
    lastStep.current = "";
    setDone(false);
    const t = Date.now();
    setNow(t);
    setStartedAt(t);
  }

  const still = useSyncExternalStore(noSubscribe, prefersReducedMotion, () => false);
  const total = cycles * cycleSeconds(p);
  // Berri grows while breathing in, stays big while holding, shrinks breathing out.
  const scale = !step ? 1 : step.phase === "in" || step.phase === "hold" ? 1.25 : 1;
  const duration = step ? p.steps[step.step].seconds : 0.6;

  return (
    <div className="calm-breath">
      <div className={`calm-berri-wrap ${step ? `is-${step.phase}` : ""}`} aria-hidden>
        <span className="calm-ring" style={{ transform: `scale(${scale * 1.12})`, transitionDuration: `${duration}s` }} />
        {/* One Berri for every growing-up stage: meditating, see-through and looping (HEVC with alpha for Safari, VP9 for the rest); a still with reduced motion. */}
        <span className="calm-berri" style={{ transform: `scale(${scale})`, transitionDuration: `${duration}s` }}>
          {still ? (
            // eslint-disable-next-line @next/next/no-img-element -- the clip's first frame, public/berri
            <img src="/berri/berri-meditate.png" alt="" />
          ) : (
            <video poster="/berri/berri-meditate.png" muted playsInline autoPlay loop preload="auto" disablePictureInPicture>
              <source src="/berri/berri-meditate-hevc.mov" type='video/quicktime; codecs="hvc1"' />
              <source src="/berri/berri-meditate.webm" type="video/webm" />
            </video>
          )}
        </span>
      </div>
      <p className="calm-phase" aria-live="polite">
        {done ? c.doneTitle : step ? c.phases[step.phase] : c.patterns[pattern].name}
      </p>
      <p className="calm-sub muted">
        {done ? c.doneBody : step ? `${step.left} · ${c.left(clock(total - elapsed))}` : c.patterns[pattern].detail}
      </p>

      {startedAt === null && (
        <>
          <div className="calm-options" role="radiogroup" aria-label={c.tabs.breath}>
            {BREATH_PATTERNS.map(x => {
              const open = patternOpen(x.id, premium);
              return (
                <button key={x.id} type="button" role="radio" aria-checked={pattern === x.id} className={`calm-option ${pattern === x.id ? "is-active" : ""} ${open ? "" : "is-locked"}`} onClick={() => choose(x.id)}>
                  <strong>{c.patterns[x.id].name}</strong>
                  <small>{open ? c.patterns[x.id].detail : <><Lock size={11} aria-hidden /> {c.locked}</>}</small>
                </button>
              );
            })}
          </div>
          {p.minutes === null && (
            <div className="calm-minutes" role="radiogroup">
              {BREATH_MINUTES.map(m => {
                const open = premium || m === FREE_MINUTES;
                return (
                  <button key={m} type="button" role="radio" aria-checked={(premium ? minutes : FREE_MINUTES) === m} className={`chip chip--sm ${(premium ? minutes : FREE_MINUTES) === m ? "is-active" : ""}`} onClick={() => (open ? setMinutes(m) : onLocked())}>
                    {!open && <Lock size={11} aria-hidden />} {c.minutes(m)}
                  </button>
                );
              })}
            </div>
          )}
          <div className="calm-minutes calm-background" role="radiogroup" aria-label={c.background}>
            <span className="muted calm-timer-label">{c.background}:</span>
            {[null, ...SOUNDS].map(id => {
              const open = id === null || soundOpen(id, premium);
              const on = player.playing === id;
              return (
                <button key={id ?? "off"} type="button" role="radio" aria-checked={on} className={`chip chip--sm ${on ? "is-active" : ""}`}
                  onClick={() => (!open ? onLocked() : on ? undefined : player.play(id))}>
                  {!open && <Lock size={11} aria-hidden />} {id === null ? c.timerOff : c.sounds[id]}
                </button>
              );
            })}
          </div>
          <button type="button" className={`calm-tone ${tone ? "is-on" : ""}`} aria-pressed={tone} onClick={() => setTone(v => !v)}>
            {tone ? <Bell size={15} aria-hidden /> : <BellOff size={15} aria-hidden />}
            <span><strong>{c.tone}</strong> {tone && <small className="muted">{c.toneHint}</small>}</span>
          </button>
          <button type="button" className="btn btn--primary btn--block" onClick={start}>{done ? c.again : c.start}</button>
        </>
      )}
      {startedAt !== null && <button type="button" className="btn btn--ghost btn--block" onClick={() => { setStartedAt(null); setDone(false); }}>{c.stop}</button>}
    </div>
  );
}

function Sounds({ player, onLocked }: { player: Player; onLocked: () => void }) {
  const { locale } = useI18n();
  const c = CALM_COPY[locale];
  const premium = useCalmPremium();
  const { playing, volume, timer, endsAt, now } = player;

  function toggle(id: SoundId) {
    if (!soundOpen(id, premium)) { onLocked(); return; }
    player.play(id);
  }

  return (
    <div className="calm-sounds">
      <p className="muted calm-sub">{c.soundNote}</p>
      <div className="calm-options">
        {SOUNDS.map(id => {
          const open = soundOpen(id, premium);
          return (
            <button key={id} type="button" aria-pressed={playing === id} className={`calm-option calm-sound ${playing === id ? "is-active" : ""} ${open ? "" : "is-locked"}`} onClick={() => toggle(id)}>
              <span className="calm-sound-icon" aria-hidden>{!open ? <Lock size={16} /> : playing === id ? <Pause size={16} /> : <Play size={16} />}</span>
              <strong>{c.sounds[id]}</strong>
            </button>
          );
        })}
      </div>
      <label className="calm-volume">
        <span>{c.volume}</span>
        <input type="range" min={0} max={1} step={0.05} value={volume} onChange={e => player.setVolume(Number(e.target.value))} />
      </label>
      <div className="calm-minutes" role="radiogroup" aria-label={c.timer}>
        <span className="muted calm-timer-label">{c.timer}:</span>
        {SOUND_TIMERS.map(m => {
          const open = premium || m === null;
          return (
            <button key={m ?? "off"} type="button" role="radio" aria-checked={timer === m} className={`chip chip--sm ${timer === m ? "is-active" : ""}`}
              onClick={() => (open ? player.setTimer(m) : onLocked())}>
              {!open && <Lock size={11} aria-hidden />} {m === null ? c.timerOff : c.minutes(m)}
            </button>
          );
        })}
      </div>
      {playing && endsAt !== null && <p className="muted calm-sub">{c.timerLeft(clock((endsAt - now) / 1000))}</p>}
    </div>
  );
}
