'use client';

/**
 * X3M Life NG — Procedural Web Audio Engine
 *
 * Synthesizes crisp, warm, zero-latency game audio with no external asset downloads:
 * - Sensual money-reward shimmer & harmonic chime
 * - Tactile UI click & popup cues
 * - Snooker cue/ball clack & wellness refresh chime
 * - Subtle 9-5 creative agency ambient lounge pad + soft office texture for the homepage
 */

class AgencySoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private ambientActive = false;
  private ambientGain: GainNode | null = null;
  private ambientTimer: ReturnType<typeof setInterval> | null = null;
  private officeKeyTimer: ReturnType<typeof setTimeout> | null = null;
  private chordIndex = 0;

  constructor() {
    if (typeof window !== 'undefined') {
      this.muted = window.localStorage.getItem('x3m_audio_muted') === '1';
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined' || this.muted) return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(next: boolean): void {
    this.muted = next;
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('x3m_audio_muted', next ? '1' : '0');
    }
    if (next) {
      this.stopHomepageAmbience();
    }
  }

  /** Crisp, tactile modern game UI click sound */
  public playClick(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(760, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.045);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.085, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  /** Soft airy ascending pop when a modal or floating dock opens */
  public playPopup(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.exponentialRampToValueAtTime(698.46, now + 0.09);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.07, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  /**
   * Sensual, gratifying money reward chime:
   * Silky ascending Cmaj9 harp/Rhodes arpeggio + crystalline golden coin shimmer.
   */
  public playReward(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Warm ascending Cmaj9 notes (C5, E5, G5, B5, D6, G6)
    const notes = [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98];
    notes.forEach((freq, i) => {
      const start = now + i * 0.055;
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2, start);

      const overtoneGain = ctx.createGain();
      overtoneGain.gain.setValueAtTime(0.18, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.095 - i * 0.008, start + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.65);

      osc.connect(gain);
      overtone.connect(overtoneGain);
      overtoneGain.connect(gain);
      gain.connect(ctx.destination);

      osc.start(start);
      overtone.start(start);
      osc.stop(start + 0.7);
      overtone.stop(start + 0.7);
    });

    // Subtle crisp coin-sparkle ping at the peak
    const pingStart = now + 0.28;
    const pingOsc = ctx.createOscillator();
    const pingGain = ctx.createGain();
    pingOsc.type = 'sine';
    pingOsc.frequency.setValueAtTime(2637.02, pingStart); // E7 sparkle
    pingGain.gain.setValueAtTime(0.0001, pingStart);
    pingGain.gain.linearRampToValueAtTime(0.045, pingStart + 0.01);
    pingGain.gain.exponentialRampToValueAtTime(0.0001, pingStart + 0.38);
    pingOsc.connect(pingGain);
    pingGain.connect(ctx.destination);
    pingOsc.start(pingStart);
    pingOsc.stop(pingStart + 0.42);
  }

  /**
   * Lively, punchy wallet-deduction / cash-spend sound:
   * Crisp register snap + brisk descending coin-drop run through a resonant filter + subtle bass thump.
   */
  public playPenalty(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Crisp tactile cash-register / card-tap transient
    const clickOsc = ctx.createOscillator();
    const clickGain = ctx.createGain();
    clickOsc.type = 'square';
    clickOsc.frequency.setValueAtTime(1480, now);
    clickOsc.frequency.exponentialRampToValueAtTime(420, now + 0.038);
    clickGain.gain.setValueAtTime(0.0001, now);
    clickGain.gain.linearRampToValueAtTime(0.055, now + 0.004);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
    clickOsc.connect(clickGain);
    clickGain.connect(ctx.destination);
    clickOsc.start(now);
    clickOsc.stop(now + 0.05);

    // 2. Brisk descending staccato game run (A5 -> F5 -> D5 -> A4) with bright lowpass sweep
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2800, now);
    filter.frequency.exponentialRampToValueAtTime(900, now + 0.42);
    filter.Q.setValueAtTime(2.8, now);
    filter.connect(ctx.destination);

    const runNotes = [880.0, 698.46, 587.33, 440.0];
    runNotes.forEach((freq, i) => {
      const start = now + i * 0.062;
      const osc = ctx.createOscillator();
      const body = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.96, start + 0.14);

      body.type = 'triangle';
      body.frequency.setValueAtTime(freq * 0.5, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(i === runNotes.length - 1 ? 0.09 : 0.072, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        start + (i === runNotes.length - 1 ? 0.34 : 0.14)
      );

      osc.connect(gain);
      body.connect(gain);
      gain.connect(filter);

      osc.start(start);
      body.start(start);
      osc.stop(start + (i === runNotes.length - 1 ? 0.36 : 0.16));
      body.stop(start + (i === runNotes.length - 1 ? 0.36 : 0.16));
    });

    // 3. Punchy sub-bass drop accent on the landing beat
    const thumpStart = now + 0.18;
    const thump = ctx.createOscillator();
    const thumpGain = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(145, thumpStart);
    thump.frequency.exponentialRampToValueAtTime(52, thumpStart + 0.22);
    thumpGain.gain.setValueAtTime(0.0001, thumpStart);
    thumpGain.gain.linearRampToValueAtTime(0.14, thumpStart + 0.012);
    thumpGain.gain.exponentialRampToValueAtTime(0.0001, thumpStart + 0.26);
    thump.connect(thumpGain);
    thumpGain.connect(ctx.destination);
    thump.start(thumpStart);
    thump.stop(thumpStart + 0.28);
  }

  /** Warm energizing refresh chord when player regains +15 Energy */
  public playRefresh(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const chord = [349.23, 440.0, 523.25, 659.25]; // Fmaj7
    chord.forEach((freq, idx) => {
      const start = now + idx * 0.045;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.055, start + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.72);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.76);
    });
  }

  /** Realistic crisp snooker cue strike + billiard ball clack */
  public playSnookerShot(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Cue tip strike
    const cueOsc = ctx.createOscillator();
    const cueGain = ctx.createGain();
    cueOsc.type = 'triangle';
    cueOsc.frequency.setValueAtTime(1450, now);
    cueOsc.frequency.exponentialRampToValueAtTime(420, now + 0.03);
    cueGain.gain.setValueAtTime(0.0001, now);
    cueGain.gain.linearRampToValueAtTime(0.11, now + 0.003);
    cueGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
    cueOsc.connect(cueGain);
    cueGain.connect(ctx.destination);
    cueOsc.start(now);
    cueOsc.stop(now + 0.045);

    // 2. Crisp phenolic billiard ball clack ~120ms later
    const clackAt = now + 0.12;
    [2380, 1890].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, clackAt + i * 0.012);
      osc.frequency.exponentialRampToValueAtTime(f * 0.65, clackAt + 0.038 + i * 0.012);
      gain.gain.setValueAtTime(0.0001, clackAt + i * 0.012);
      gain.gain.linearRampToValueAtTime(0.095, clackAt + 0.003 + i * 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, clackAt + 0.05 + i * 0.012);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(clackAt + i * 0.012);
      osc.stop(clackAt + 0.06 + i * 0.012);
    });
  }

  /**
   * Subtle 9-5 creative agency homepage ambient bed:
   * Soft warm lo-fi Rhodes chords + ultra-subtle distant keyboard/office pulse.
   */
  public startHomepageAmbience(): void {
    if (this.ambientActive || this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.ambientActive = true;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.gain.linearRampToValueAtTime(0.045, ctx.currentTime + 1.8);
    master.connect(ctx.destination);
    this.ambientGain = master;

    const chords: number[][] = [
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [164.81, 196.0, 246.94, 293.66], // Em7
      [146.83, 174.61, 220.0, 261.63], // Dm7
      [130.81, 196.0, 246.94, 293.66]  // Cmaj9
    ];

    const playChord = () => {
      if (!this.ambientActive || !this.ctx || !this.ambientGain) return;
      const now = this.ctx.currentTime;
      const notes = chords[this.chordIndex % chords.length];
      this.chordIndex += 1;

      notes.forEach((freq, idx) => {
        if (!this.ctx || !this.ambientGain) return;
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(720, now);

        g.gain.setValueAtTime(0.0001, now + idx * 0.08);
        g.gain.linearRampToValueAtTime(0.18, now + 0.9 + idx * 0.08);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 4.4);

        osc.connect(filter);
        filter.connect(g);
        g.connect(this.ambientGain);
        osc.start(now + idx * 0.08);
        osc.stop(now + 4.6);
      });
    };

    // Subtle soft keyboard/office ambience taps spaced naturally
    const scheduleOfficeTap = () => {
      if (!this.ambientActive || !this.ctx || !this.ambientGain) return;
      const delayMs = 2400 + Math.random() * 4200;
      this.officeKeyTimer = setTimeout(() => {
        if (!this.ambientActive || !this.ctx || !this.ambientGain) return;
        const burst = 2 + Math.floor(Math.random() * 3);
        const now = this.ctx.currentTime;
        for (let i = 0; i < burst; i++) {
          const t = now + i * (0.09 + Math.random() * 0.05);
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(900 + Math.random() * 400, t);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(0.045, t + 0.004);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.024);
          osc.connect(g);
          g.connect(this.ambientGain);
          osc.start(t);
          osc.stop(t + 0.03);
        }
        scheduleOfficeTap();
      }, delayMs);
    };

    playChord();
    this.ambientTimer = setInterval(playChord, 4600);
    scheduleOfficeTap();
  }

  public stopHomepageAmbience(): void {
    this.ambientActive = false;
    if (this.ambientTimer) {
      clearInterval(this.ambientTimer);
      this.ambientTimer = null;
    }
    if (this.officeKeyTimer) {
      clearTimeout(this.officeKeyTimer);
      this.officeKeyTimer = null;
    }
    if (this.ambientGain && this.ctx) {
      try {
        const now = this.ctx.currentTime;
        this.ambientGain.gain.cancelScheduledValues(now);
        this.ambientGain.gain.linearRampToValueAtTime(0.0001, now + 0.35);
      } catch {
        // ignore if context closed
      }
      this.ambientGain = null;
    }
  }
}

export const agencySound = new AgencySoundEngine();
