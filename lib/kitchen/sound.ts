"use client";

export type KitchenSoundCue =
  | "cut"
  | "utensil"
  | "sizzle"
  | "place"
  | "complete"
  | "invalid";

const STORAGE_KEY = "nutricraft-kitchen-sound";

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedCtx) {
    try {
      sharedCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (sharedCtx.state === "suspended") {
    void sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

export function getKitchenSoundEnabled(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw !== "muted";
  } catch {
    return true;
  }
}

export function setKitchenSoundEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, enabled ? "enabled" : "muted");
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

function playTone(
  ctx: AudioContext,
  freqStart: number,
  freqEnd: number,
  durationSec: number,
  type: OscillatorType,
  gainPeak: number,
  startOffset = 0
) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + durationSec);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

function playNoiseBurst(
  ctx: AudioContext,
  durationSec: number,
  filterFreq: number,
  gainPeak: number
) {
  const sampleRate = ctx.sampleRate;
  const frameCount = Math.max(1, Math.floor(sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, frameCount, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frameCount; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / frameCount);
  }

  const source = ctx.createBufferSource();
  source.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(filterFreq, ctx.currentTime);
  filter.Q.setValueAtTime(1.4, ctx.currentTime);

  const gain = ctx.createGain();
  const now = ctx.currentTime;
  gain.gain.setValueAtTime(gainPeak, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start(now);
}

export function playKitchenSound(cue: KitchenSoundCue, enabled?: boolean): void {
  const shouldPlay = enabled ?? getKitchenSoundEnabled();
  if (!shouldPlay) return;

  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    switch (cue) {
      case "cut":
        // Crisp wooden butcher-block chop double-tap
        playTone(ctx, 260, 110, 0.07, "triangle", 0.14, 0);
        playNoiseBurst(ctx, 0.045, 2200, 0.09);
        playTone(ctx, 240, 100, 0.065, "triangle", 0.12, 0.11);
        break;
      case "utensil":
        playTone(ctx, 720, 520, 0.08, "sine", 0.08, 0);
        break;
      case "sizzle":
        playNoiseBurst(ctx, 0.36, 4800, 0.085);
        break;
      case "place":
        playTone(ctx, 310, 180, 0.085, "sine", 0.11, 0);
        break;
      case "complete":
        // Warm culinary triad chime
        playTone(ctx, 523.25, 523.25, 0.2, "triangle", 0.11, 0);
        playTone(ctx, 659.25, 659.25, 0.22, "triangle", 0.11, 0.09);
        playTone(ctx, 783.99, 783.99, 0.34, "triangle", 0.12, 0.18);
        break;
      case "invalid":
        playTone(ctx, 190, 140, 0.12, "sawtooth", 0.06, 0);
        playTone(ctx, 155, 115, 0.14, "sawtooth", 0.05, 0.09);
        break;
    }
  } catch {
    // Gracefully ignore audio errors on restricted devices
  }
}
