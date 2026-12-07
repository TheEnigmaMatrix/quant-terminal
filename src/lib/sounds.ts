"use client";

export type SoundEffect = "task-complete" | "ring-closed" | "day-logged" | "tick";

const SOUND_PATHS: Record<Exclude<SoundEffect, "tick">, string> = {
  "task-complete": "/sounds/task-complete.mp3",
  "ring-closed": "/sounds/ring-closed.mp3",
  "day-logged": "/sounds/day-logged.mp3",
};

const MUTE_STORAGE_KEY = "qt_muted";

class SoundManager {
  private audioCache = new Map<string, HTMLAudioElement>();
  private audioCtx: AudioContext | null = null;
  private muted: boolean = false;
  private initialized: boolean = false;

  private ensureInit() {
    if (this.initialized || typeof window === "undefined") return;
    this.initialized = true;
    this.muted = window.localStorage.getItem(MUTE_STORAGE_KEY) === "1";
  }

  isMuted(): boolean {
    this.ensureInit();
    return this.muted;
  }

  setMuted(next: boolean): boolean {
    this.ensureInit();
    this.muted = next;
    if (typeof window !== "undefined") {
      window.localStorage.setItem(MUTE_STORAGE_KEY, next ? "1" : "0");
    }
    return this.muted;
  }

  toggleMute(): boolean {
    return this.setMuted(!this.isMuted());
  }

  play(effect: SoundEffect): void {
    if (typeof window === "undefined") return;
    this.ensureInit();
    if (this.muted) return;

    if (effect === "tick") {
      this.playSynthFallback("tick");
      return;
    }

    const src = SOUND_PATHS[effect];
    try {
      let audio = this.audioCache.get(src);
      if (!audio) {
        audio = new Audio(src);
        audio.volume = 0.65;
        this.audioCache.set(src, audio);
      }
      audio.currentTime = 0;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => {
          this.playSynthFallback(effect);
        });
      }
    } catch {
      this.playSynthFallback(effect);
    }
  }

  private getAudioContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.audioCtx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.audioCtx = new AudioCtx();
    }
    if (this.audioCtx.state === "suspended") {
      this.audioCtx.resume().catch(() => {});
    }
    return this.audioCtx;
  }

  private playSynthFallback(effect: SoundEffect): void {
    const ctx = this.getAudioContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      if (effect === "tick") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(660, now);
        gain.gain.setValueAtTime(0.035, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
        osc.start(now);
        osc.stop(now + 0.05);
      } else if (effect === "task-complete") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.09);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        osc.start(now);
        osc.stop(now + 0.15);
      } else if (effect === "ring-closed") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.setValueAtTime(554.37, now + 0.08);
        osc.frequency.setValueAtTime(659.25, now + 0.16);
        gain.gain.setValueAtTime(0.07, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
        osc.start(now);
        osc.stop(now + 0.34);
      } else {
        osc.type = "sine";
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.setValueAtTime(659.25, now + 0.07);
        osc.frequency.setValueAtTime(783.99, now + 0.14);
        osc.frequency.setValueAtTime(1046.5, now + 0.21);
        gain.gain.setValueAtTime(0.07, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
        osc.start(now);
        osc.stop(now + 0.4);
      }
    } catch {
      // Ignore audio errors on restricted environments
    }
  }
}

export const soundManager = new SoundManager();
