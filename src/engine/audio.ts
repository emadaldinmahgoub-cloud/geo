/**
 * Adaptive Web Audio API music & SFX engine.
 * Plays an upbeat, warm Arabic-inspired melody (Hijaz / Nahawand feel)
 * that speeds up as the level rises and accelerates further as the timer runs down.
 */

const SCALE_FREQS = [
  293.66, // D4
  311.13, // Eb4
  369.99, // F#4
  392.0,  // G4
  440.0,  // A4
  466.16, // Bb4
  554.37, // C#5
  587.33, // D5
];

// 16-step melodic motif (-1 = rest)
const MELODY_PATTERN = [
  0, 2, 4, 2,
  5, 4, 3, 2,
  0, 3, 4, 6,
  7, 4, 2, -1,
];

// Bass line in D (8th notes)
const BASS_PATTERN = [
  146.83, -1, 146.83, 185.0,
  196.0, -1, 146.83, 110.0,
  146.83, -1, 196.0, 185.0,
  146.83, 110.0, 146.83, -1,
];

export class GameAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private muted = false;
  private isPlaying = false;
  private timerId: number | null = null;
  private step = 0;

  // Dynamic tempo state
  private level = 1;
  private urgency = 0; // 0 = calm full timer, 1 = critical low timer

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.24;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.24, this.ctx.currentTime, 0.04);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setLevel(level: number): void {
    this.level = Math.min(14, Math.max(1, level));
  }

  /** urgency in [0, 1]: 0 at start of question, approaching 1 as timer hits 0 */
  public setUrgency(urgency: number): void {
    this.urgency = Math.min(1, Math.max(0, urgency));
  }

  private getStepDurationMs(): number {
    // Base BPM rises smoothly with level: L1 -> 96 BPM, L14 -> 142 BPM
    const levelBpm = 96 + ((this.level - 1) / 13) * 46;
    // Timer urgency accelerates up to 1.48x faster
    const urgencyMultiplier = 1 + Math.pow(this.urgency, 1.35) * 0.48;
    const effectiveBpm = levelBpm * urgencyMultiplier;
    // Each step is an eighth note
    return (60_000 / effectiveBpm) / 2;
  }

  public startMusic(level = 1): void {
    this.setLevel(level);
    this.setUrgency(0);
    if (this.isPlaying) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.isPlaying = true;
    this.step = 0;
    this.scheduleNextTick();
  }

  public stopMusic(): void {
    this.isPlaying = false;
    this.urgency = 0;
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  private scheduleNextTick(): void {
    if (!this.isPlaying) return;
    this.playStep(this.step);
    this.step = (this.step + 1) % MELODY_PATTERN.length;
    const delay = this.getStepDurationMs();
    this.timerId = window.setTimeout(() => this.scheduleNextTick(), delay);
  }

  private playStep(stepIdx: number): void {
    const ctx = this.ctx;
    const dest = this.masterGain;
    if (!ctx || !dest || this.muted || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const durSec = this.getStepDurationMs() / 1000;

    // 1. Warm plucked oud/marimba lead
    const noteIdx = MELODY_PATTERN[stepIdx];
    if (noteIdx >= 0) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      osc.type = 'triangle';
      // Subtle pitch excitement when urgency is high
      osc.frequency.setValueAtTime(
        SCALE_FREQS[noteIdx] * (this.urgency > 0.72 ? 1.0 : 1.0),
        now
      );

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1400 + this.urgency * 1400, now);
      filter.frequency.exponentialRampToValueAtTime(520, now + durSec * 0.9);

      const peak = stepIdx % 4 === 0 ? 0.28 : 0.19;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, now + durSec * 0.95);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + durSec + 0.03);
    }

    // 2. Soft bass pulse
    const bassFreq = BASS_PATTERN[stepIdx];
    if (bassFreq > 0) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(bassFreq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.22, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + durSec * 1.1);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + durSec * 1.2);
    }

    // 3. Light frame-drum (duf / doumbek) pulse
    const isDoum = stepIdx % 4 === 0;
    const isTek = stepIdx % 4 === 2 || (this.urgency > 0.45 && stepIdx % 2 === 1);

    if (isDoum) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(118, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.09);
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.14);
    } else if (isTek) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(this.urgency > 0.7 ? 980 : 620, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.035);
      gain.gain.setValueAtTime(this.urgency > 0.7 ? 0.12 : 0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.055);
    }
  }

  public playCorrect(): void {
    const ctx = this.ensureContext();
    const dest = this.masterGain;
    if (!ctx || !dest || this.muted) return;
    const now = ctx.currentTime;
    const freqs = [523.25, 659.25, 783.99];
    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.32, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playWrong(): void {
    const ctx = this.ensureContext();
    const dest = this.masterGain;
    if (!ctx || !dest || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(118, now + 0.24);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(650, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.28, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  public playTickUrgent(): void {
    const ctx = this.ensureContext();
    const dest = this.masterGain;
    if (!ctx || !dest || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1120, now);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playClick(): void {
    const ctx = this.ensureContext();
    const dest = this.masterGain;
    if (!ctx || !dest || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.04);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playLevelComplete(perfect: boolean): void {
    const ctx = this.ensureContext();
    const dest = this.masterGain;
    if (!ctx || !dest || this.muted) return;
    const now = ctx.currentTime;
    const notes = perfect
      ? [392.0, 493.88, 587.33, 783.99, 987.77]
      : [392.0, 493.88, 587.33, 783.99];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.09;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.32, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  }
}

export const gameAudio = new GameAudioEngine();
