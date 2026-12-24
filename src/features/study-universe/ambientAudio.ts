/**
 * Studio-Grade Procedural Ambient Soundscape for Study Universe.
 * Blends a softly breathing warm harmonic pad, gentle stereo flowing-brook/breeze
 * ambience, and sparse harp-celesta notes through a short lush room reverb tail.
 * Zero external files — lightweight and calming for hours of focused studying.
 */

class WorldAmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private padGain: GainNode | null = null;
  private waterGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private padOscillators: OscillatorNode[] = [];
  private noiseSource: AudioBufferSourceNode | null = null;
  private lfoOsc: OscillatorNode | null = null;
  private chimeTimer: number | null = null;

  private isRunning = false;
  private enabled = true;
  private volume = 0.35;
  private lifeTier = 0;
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

  private createSoftImpulse(ctx: AudioContext, seconds = 2.0): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch += 1) {
      const data = buffer.getChannelData(ch);
      let prev = 0;
      for (let i = 0; i < length; i += 1) {
        const t = i / length;
        prev = prev * 0.68 + (Math.random() * 2 - 1) * 0.32;
        data[i] = prev * Math.pow(1 - t, 2.4) * 0.4;
      }
    }
    return buffer;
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
      const target = this.enabled && this.isRunning ? this.volume * 0.36 : 0.0001;
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(Math.max(0.0001, target), now, 0.35);
    }

    if (this.padGain && this.ctx) {
      this.padGain.gain.setTargetAtTime(this.isNight ? 0.52 : 0.32, this.ctx.currentTime, 0.7);
    }

    if (this.waterGain && this.ctx) {
      this.waterGain.gain.setTargetAtTime(this.isNight ? 0.16 : 0.24, this.ctx.currentTime, 0.7);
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
    master.gain.linearRampToValueAtTime(Math.max(0.0001, this.volume * 0.36), now + 2.0);
    master.connect(ctx.destination);
    this.masterGain = master;

    const reverb = ctx.createConvolver();
    reverb.buffer = this.createSoftImpulse(ctx, 2.0);
    const reverbGain = ctx.createGain();
    reverbGain.gain.setValueAtTime(0.42, now);
    reverb.connect(reverbGain);
    reverbGain.connect(master);
    this.reverbNode = reverb;

    // 1. Warm Breathing Pad (Dmaj9-inspired serene fifth + ninth, detuned gently for width)
    const padGain = ctx.createGain();
    padGain.gain.setValueAtTime(this.isNight ? 0.52 : 0.32, now);
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(300, now);
    padFilter.Q.setValueAtTime(0.9, now);
    padGain.connect(padFilter);
    padFilter.connect(master);
    padFilter.connect(reverb);
    this.padGain = padGain;

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.06, now);
    lfoGain.gain.setValueAtTime(95, now);
    lfo.connect(lfoGain);
    lfoGain.connect(padFilter.frequency);
    lfo.start(now);
    this.lfoOsc = lfo;

    const chord = [
      { freq: 110.0, detune: -3, gain: 0.2 },
      { freq: 110.0, detune: 3, gain: 0.16 },
      { freq: 164.81, detune: 2, gain: 0.14 },
      { freq: 246.94, detune: -2, gain: 0.055 },
    ];
    this.padOscillators = chord.map(({ freq, detune, gain }) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.detune.setValueAtTime(detune, now);
      g.gain.setValueAtTime(gain, now);
      osc.connect(g);
      g.connect(padGain);
      osc.start(now);
      return osc;
    });

    // 2. Gentle Flowing Brook / Cosmic Breeze Texture (pink noise + slow bandpass sway)
    const sampleRate = ctx.sampleRate;
    const bufferSize = sampleRate * 4;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < bufferSize; i += 1) {
      const w = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + w * 0.029;
      b1 = 0.985 * b1 + w * 0.032;
      b2 = 0.95 * b2 + w * 0.048;
      data[i] = (b0 + b1 + b2 + w * 0.012) * 0.55;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;

    const waterFilter = ctx.createBiquadFilter();
    waterFilter.type = 'bandpass';
    waterFilter.frequency.setValueAtTime(520, now);
    waterFilter.Q.setValueAtTime(0.75, now);

    const waterGain = ctx.createGain();
    waterGain.gain.setValueAtTime(this.isNight ? 0.16 : 0.24, now);

    noise.connect(waterFilter);
    waterFilter.connect(waterGain);
    waterGain.connect(master);
    noise.start(now);
    this.noiseSource = noise;
    this.waterGain = waterGain;

    this.scheduleNextTwinkle();
    this.isRunning = true;
  }

  private scheduleNextTwinkle(): void {
    if (this.chimeTimer !== null) window.clearTimeout(this.chimeTimer);
    const baseDelay = Math.max(4200, 8200 - this.lifeTier * 900);
    const jitter = Math.random() * 3400;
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
    const target = this.reverbNode || this.masterGain;
    if (!ctx || !target) return;

    // Gentle Dmaj9 / Am9 harp-celesta notes
    const scale = this.isNight
      ? [293.66, 369.99, 440, 554.37, 659.25, 739.99]
      : [349.23, 440, 523.25, 659.25, 783.99];
    const freq = scale[Math.floor(Math.random() * scale.length)];
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1750, now);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.055 + this.lifeTier * 0.012, now + 0.045);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 2.9);

    osc.connect(filter);
    filter.connect(g);
    g.connect(target);
    osc.start(now);
    osc.stop(now + 3.0);
  }

  public playPreview(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [349.23, 523.25, 659.25];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      g.gain.setValueAtTime(0.0001, now + idx * 0.14);
      g.gain.linearRampToValueAtTime(Math.max(0.015, this.volume * 0.14), now + idx * 0.14 + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 1.3);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 1.35);
    });
  }

  public playBuildCompleteFanfare(): void {
    if (!this.enabled && this.volume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const reverb = this.reverbNode || this.createSoftImpulseNode(ctx);
    // Serene warm Cmaj9 studio chime arpeggio
    const notes = [392.0, 523.25, 659.25, 783.99, 987.77];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2400, now);
      osc.type = 'sine';
      const t0 = now + idx * 0.095;
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(Math.max(0.025, Math.min(0.16, this.volume * 0.18)), t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.6);
      osc.connect(filter);
      filter.connect(g);
      g.connect(ctx.destination);
      g.connect(reverb);
      osc.start(t0);
      osc.stop(t0 + 1.65);
    });
  }

  private createSoftImpulseNode(ctx: AudioContext): ConvolverNode {
    const conv = ctx.createConvolver();
    conv.buffer = this.createSoftImpulse(ctx, 1.4);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.32, ctx.currentTime);
    conv.connect(g);
    g.connect(ctx.destination);
    return conv;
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
    this.waterGain = null;
    this.reverbNode = null;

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
