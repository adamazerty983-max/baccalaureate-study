/**
 * Gentle, organic Web Audio API Ambient Soundscape for the Living 3D Study World.
 * Produces a calm, non-fatiguing space-colony atmosphere (warm cosmic pad, subtle
 * filtered breeze/engine hum, and soft streak-scaled harmonic twinkle chimes).
 * Purely procedural — zero external audio assets required.
 */

class WorldAmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private padGain: GainNode | null = null;
  private breezeGain: GainNode | null = null;
  private padOscillators: OscillatorNode[] = [];
  private noiseSource: AudioBufferSourceNode | null = null;
  private lfoOsc: OscillatorNode | null = null;
  private chimeTimer: number | null = null;

  private isRunning = false;
  private enabled = true;
  private volume = 0.35;
  private lifeTier = 0; // 0..3 based on streak & completed buildings
  private isNight = true;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setConfig(opts: {
    enabled?: boolean;
    volume?: number;
    lifeTier?: number;
    isNight?: boolean;
  }): void {
    if (opts.enabled !== undefined) this.enabled = opts.enabled;
    if (opts.volume !== undefined) this.volume = Math.max(0, Math.min(1, opts.volume));
    if (opts.lifeTier !== undefined) this.lifeTier = Math.max(0, Math.min(3, opts.lifeTier));
    if (opts.isNight !== undefined) this.isNight = opts.isNight;

    if (this.masterGain && this.ctx) {
      const target = this.enabled && this.isRunning ? this.volume * 0.42 : 0.0001;
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(Math.max(0.0001, target), now, 0.35);
    }

    if (this.padGain && this.ctx) {
      const padLevel = this.isNight ? 0.55 : 0.32;
      this.padGain.gain.setTargetAtTime(padLevel, this.ctx.currentTime, 0.6);
    }

    if (this.breezeGain && this.ctx) {
      const breezeLevel = this.isNight ? 0.14 : 0.22;
      this.breezeGain.gain.setTargetAtTime(breezeLevel, this.ctx.currentTime, 0.6);
    }
  }

  public start(): void {
    if (this.isRunning) {
      this.setConfig({});
      return;
    }
    if (!this.enabled || this.volume <= 0) return;

    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.linearRampToValueAtTime(Math.max(0.0001, this.volume * 0.42), now + 1.8);
    master.connect(ctx.destination);
    this.masterGain = master;

    // 1. Warm Deep-Space Pad (low-pass filtered soft fifth chord with slow breathing LFO)
    const padGain = ctx.createGain();
    padGain.gain.setValueAtTime(this.isNight ? 0.55 : 0.32, now);
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(340, now);
    padFilter.Q.setValueAtTime(1.1, now);
    padGain.connect(padFilter);
    padFilter.connect(master);
    this.padGain = padGain;

    // Breathing filter LFO (0.07 Hz ≈ 14s calm wave)
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.07, now);
    lfoGain.gain.setValueAtTime(110, now);
    lfo.connect(lfoGain);
    lfoGain.connect(padFilter.frequency);
    lfo.start(now);
    this.lfoOsc = lfo;

    const chordFreqs = [
      { freq: 110.0, type: 'sine' as OscillatorType, gain: 0.24 },      // A2
      { freq: 164.81, type: 'sine' as OscillatorType, gain: 0.16 },     // E3
      { freq: 220.0, type: 'triangle' as OscillatorType, gain: 0.06 },  // A3 warm shimmer
      { freq: 246.94, type: 'sine' as OscillatorType, gain: 0.05 },     // B3 soft ninth
    ];

    this.padOscillators = chordFreqs.map(({ freq, type, gain }) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(gain, now);
      osc.connect(g);
      g.connect(padGain);
      osc.start(now);
      return osc;
    });

    // 2. Subtle Filtered Atmospheric Breeze / Colony Hum (pink-ish noise buffer)
    const sampleRate = ctx.sampleRate;
    const bufferSize = sampleRate * 4;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < bufferSize; i += 1) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.015) * 0.6;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;

    const breezeFilter = ctx.createBiquadFilter();
    breezeFilter.type = 'bandpass';
    breezeFilter.frequency.setValueAtTime(420, now);
    breezeFilter.Q.setValueAtTime(0.65, now);

    const breezeGain = ctx.createGain();
    breezeGain.gain.setValueAtTime(this.isNight ? 0.14 : 0.22, now);

    noise.connect(breezeFilter);
    breezeFilter.connect(breezeGain);
    breezeGain.connect(master);
    noise.start(now);
    this.noiseSource = noise;
    this.breezeGain = breezeGain;

    // 3. Occasional Gentle Living Twinkle / Colony Ping Chimes
    this.scheduleNextTwinkle();
    this.isRunning = true;
  }

  private scheduleNextTwinkle(): void {
    if (this.chimeTimer !== null) {
      window.clearTimeout(this.chimeTimer);
    }
    // Busier colony (higher streak/tier) = slightly livelier twinkling chimes
    const baseDelay = Math.max(3600, 7400 - this.lifeTier * 900);
    const jitter = Math.random() * 3200;
    this.chimeTimer = window.setTimeout(() => {
      if (!this.isRunning) return;
      if (this.enabled && this.volume > 0 && this.ctx?.state === 'running') {
        this.playAmbientTwinkle();
      }
      this.scheduleNextTwinkle();
    }, baseDelay + jitter);
  }

  private playAmbientTwinkle(): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master) return;

    // Calm A-minor pentatonic notes for warm cosmic ambience
    const scale = this.isNight
      ? [440, 523.25, 659.25, 783.99, 880, 1046.5]
      : [523.25, 587.33, 659.25, 783.99, 987.77];
    const freq = scale[Math.floor(Math.random() * scale.length)];
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, now);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.06 + this.lifeTier * 0.015, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 2.8);

    osc.connect(filter);
    filter.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + 2.9);
  }

  public playPreview(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [440, 659.25, 880];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      g.gain.setValueAtTime(0.0001, now + idx * 0.14);
      g.gain.linearRampToValueAtTime(Math.max(0.02, this.volume * 0.18), now + idx * 0.14 + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 1.2);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 1.25);
    });
  }

  public playBuildCompleteFanfare(): void {
    if (!this.enabled && this.volume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // Uplifting soft C-major arpeggio
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2200, now);
      osc.type = 'triangle';
      const t0 = now + idx * 0.11;
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(Math.max(0.03, Math.min(0.22, this.volume * 0.24)), t0 + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.15);
      osc.connect(filter);
      filter.connect(g);
      g.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 1.2);
    });
  }

  public stop(): void {
    if (this.chimeTimer !== null) {
      window.clearTimeout(this.chimeTimer);
      this.chimeTimer = null;
    }
    this.isRunning = false;

    const ctx = this.ctx;
    const master = this.masterGain;
    const padOscs = this.padOscillators;
    const noise = this.noiseSource;
    const lfo = this.lfoOsc;

    this.padOscillators = [];
    this.noiseSource = null;
    this.lfoOsc = null;
    this.masterGain = null;
    this.padGain = null;
    this.breezeGain = null;

    if (ctx && master) {
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setTargetAtTime(0.0001, now, 0.12);
      window.setTimeout(() => {
        padOscs.forEach((o) => {
          try { o.stop(); } catch { /* noop */ }
        });
        try { noise?.stop(); } catch { /* noop */ }
        try { lfo?.stop(); } catch { /* noop */ }
        try { master.disconnect(); } catch { /* noop */ }
      }, 500);
    }
  }
}

export const worldAmbientAudio = new WorldAmbientAudioEngine();
