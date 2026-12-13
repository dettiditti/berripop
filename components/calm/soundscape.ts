"use client";

import type { SoundId } from "@/lib/calm";

/*
 * Plays the calming sounds: one-minute loops of real recordings
 * (public/sounds, CC0, see CREDITS.md), joined without a gap by Web Audio.
 * Started only from a tap (browsers allow sound only then) and faded in and
 * out so it never clicks.
 */

const FILES: Record<SoundId, string> = {
  rain: "/sounds/calm-rain.m4a",
  sea: "/sounds/calm-sea.m4a",
  fire: "/sounds/calm-fire.m4a",
  night: "/sounds/calm-night.m4a",
};

// The loops are levelled already; the crackling fire still sounds a little softer.
const LEVEL: Record<SoundId, number> = { rain: 1, sea: 1, fire: 1.4, night: 0.9 };

export class Soundscape {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private source: AudioBufferSourceNode | null = null;
  private buffers = new Map<SoundId, Promise<AudioBuffer>>();
  private volume = 0.7;
  private turn = 0;

  private load(id: SoundId): Promise<AudioBuffer> {
    let p = this.buffers.get(id);
    if (!p) {
      const ctx = this.ctx!;
      p = fetch(FILES[id]).then(r => r.arrayBuffer()).then(b => ctx.decodeAudioData(b));
      p.catch(() => this.buffers.delete(id));
      this.buffers.set(id, p);
    }
    return p;
  }

  /** Starts `id` (stopping what was playing). Resolves false if it could not load. */
  async play(id: SoundId): Promise<boolean> {
    // On iPhone this lets the sound play with the silent switch on, like music.
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (session) session.type = "playback";
    this.ctx ??= new AudioContext();
    const ctx = this.ctx;
    if (ctx.state === "suspended") void ctx.resume();
    this.stop(0.6);
    const turn = ++this.turn;
    let buffer: AudioBuffer;
    try { buffer = await this.load(id); } catch { return false; }
    if (turn !== this.turn || this.ctx !== ctx) return true;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0, ctx.currentTime);
    master.gain.linearRampToValueAtTime(this.volume, ctx.currentTime + 2);
    const level = ctx.createGain();
    level.gain.value = LEVEL[id];
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.connect(level).connect(master).connect(ctx.destination);
    src.start();
    this.master = master;
    this.source = src;
    return true;
  }

  /** Wakes the audio from a tap, so later tones can play without one. */
  prime() {
    this.ctx ??= new AudioContext();
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }

  private breath: AudioBuffer | null = null;

  /** A soft "whoosh" over the whole out-breath: filtered noise that swells and fades like an exhale. */
  exhale(seconds: number) {
    this.prime();
    const ctx = this.ctx!;
    if (!this.breath) {
      const len = ctx.sampleRate * 2;
      this.breath = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = this.breath.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) { last = (last + 0.06 * (Math.random() * 2 - 1)) / 1.06; d[i] = last * 2.5; }
    }
    const t = ctx.currentTime + 0.02, end = t + Math.max(1, seconds - 0.2);
    const src = ctx.createBufferSource();
    src.buffer = this.breath;
    src.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = "lowpass";
    band.frequency.setValueAtTime(900, t);
    band.frequency.linearRampToValueAtTime(450, end);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.16, t + Math.min(1.2, (end - t) * 0.3));
    g.gain.linearRampToValueAtTime(0, end);
    src.connect(band).connect(g).connect(ctx.destination);
    src.start(t);
    src.stop(end + 0.1);
    src.onended = () => g.disconnect();
  }

  setVolume(v: number) {
    this.volume = v;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.1);
  }

  /** Fades out over `fade` seconds, then stops. */
  stop(fade = 1.5) {
    this.turn++;
    const ctx = this.ctx, master = this.master, src = this.source;
    this.master = null;
    this.source = null;
    if (!ctx || !master || !src) return;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
    master.gain.linearRampToValueAtTime(0, ctx.currentTime + fade);
    window.setTimeout(() => { try { src.stop(); } catch { /* already stopped */ } master.disconnect(); }, fade * 1000 + 100);
  }

  close() {
    this.stop(0.3);
    const ctx = this.ctx;
    this.ctx = null;
    if (ctx) window.setTimeout(() => void ctx.close(), 500);
  }
}
