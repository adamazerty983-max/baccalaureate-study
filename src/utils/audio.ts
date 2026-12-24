/**
 * Studio-Grade Procedural Web Audio Engine for Baccalaureate Study Hub.
 * Features a shared lightweight stereo room-reverb bus, warm velocity-shaped
 * FM/harmonic voices, subtle pitch humanization to avoid ear fatigue, and
 * soft low-pass mastering inspired by Linear, Notion, Apple, and Monument Valley.
 * Zero external audio files — 100% offline-safe and instant.
 */

export type SoundEffectType =
  | 'complete'
  | 'uncheck'
  | 'add'
  | 'delete'
  | 'praying'
  | 'rest'
  | 'pause'
  | 'repas'
  | 'sport'
  | 'sleeping'
  | 'click'
  | 'drag'
  | 'camera_snap'
  | 'alert'
  | 'streak'
  | 'tab_switch'
  | 'modal_open'
  | 'modal_close'
  | 'theme_toggle'
  | 'timer_tick'
  | 'focus_finish'
  | 'toast_success'
  | 'toast_warning'
  | 'toast_error'
  | 'notification'
  | 'simulator_celebrate';

class CalmAudioEngine {
  private ctx: AudioContext | null = null;
  private dryBus: GainNode | null = null;
  private wetBus: GainNode | null = null;
  private masterGain: GainNode | null = null;
  private clickNoiseBuffer: AudioBuffer | null = null;

  private volume: number = 0.45;
  private enabled: boolean = true;
  private lastPlayTime: Record<string, number> = {};
  private lastRichSoundTime: number = 0;
  private isListenersInitialized: boolean = false;

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.enabled ? this.volume : 0, this.ctx.currentTime, 0.04);
    }
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(enabled ? this.volume : 0, this.ctx.currentTime, 0.04);
    }
  }

  public isSoundEnabled(): boolean {
    return this.enabled;
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || this.volume <= 0) return null;
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;

      const ctx = new AudioCtx();
      this.ctx = ctx;

      // Soft warm master bus with gentle high-cut & compression so overlapping chimes stay silky
      const master = ctx.createGain();
      master.gain.setValueAtTime(this.volume, ctx.currentTime);

      const masterFilter = ctx.createBiquadFilter();
      masterFilter.type = 'lowpass';
      masterFilter.frequency.setValueAtTime(5200, ctx.currentTime);
      masterFilter.Q.setValueAtTime(0.5, ctx.currentTime);

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-16, ctx.currentTime);
      compressor.knee.setValueAtTime(18, ctx.currentTime);
      compressor.ratio.setValueAtTime(3, ctx.currentTime);
      compressor.attack.setValueAtTime(0.008, ctx.currentTime);
      compressor.release.setValueAtTime(0.18, ctx.currentTime);

      master.connect(masterFilter);
      masterFilter.connect(compressor);
      compressor.connect(ctx.destination);
      this.masterGain = master;

      // Dry path
      const dry = ctx.createGain();
      dry.gain.setValueAtTime(0.86, ctx.currentTime);
      dry.connect(master);
      this.dryBus = dry;

      // Lightweight procedural 1.1s warm stereo room reverb
      const wet = ctx.createGain();
      wet.gain.setValueAtTime(0.28, ctx.currentTime);
      const convolver = ctx.createConvolver();
      convolver.buffer = this.createRoomImpulse(ctx, 1.1, 2.8);
      wet.connect(convolver);
      convolver.connect(master);
      this.wetBus = wet;

      // Pre-compute short tactile click noise buffer once
      const nLen = Math.floor(ctx.sampleRate * 0.025);
      const nBuf = ctx.createBuffer(1, nLen, ctx.sampleRate);
      const nData = nBuf.getChannelData(0);
      for (let i = 0; i < nLen; i += 1) {
        const env = Math.pow(1 - i / nLen, 2.6);
        nData[i] = (Math.random() * 2 - 1) * env;
      }
      this.clickNoiseBuffer = nBuf;
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    return this.ctx;
  }

  private createRoomImpulse(ctx: AudioContext, seconds: number, decay: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch += 1) {
      const data = impulse.getChannelData(ch);
      let prev = 0;
      for (let i = 0; i < length; i += 1) {
        const t = i / length;
        const white = Math.random() * 2 - 1;
        // Gently darkened tail for warm wooden-hall feel (zero metallic hiss)
        prev = prev * 0.62 + white * 0.38;
        data[i] = prev * Math.pow(1 - t, decay) * 0.45;
      }
    }
    return impulse;
  }

  private route(node: AudioNode, wetAmount: number): void {
    if (!this.dryBus || !this.wetBus) return;
    node.connect(this.dryBus);
    if (wetAmount > 0 && this.ctx) {
      const send = this.ctx.createGain();
      send.gain.setValueAtTime(wetAmount, this.ctx.currentTime);
      node.connect(send);
      send.connect(this.wetBus);
    }
  }

  /** Warm acoustic bell / felt-mallet tone with subtle 2nd harmonic shimmer & gentle decay. */
  private playBell(
    freq: number,
    startTime: number,
    duration: number,
    peakGain: number = 0.16,
    opts?: { wet?: number; harmonicRatio?: number; harmonicGain?: number; cutoff?: number; attack?: number }
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;

    const wet = opts?.wet ?? 0.45;
    const attack = opts?.attack ?? 0.014;
    const cutoff = opts?.cutoff ?? 2800;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, startTime);
    filter.frequency.exponentialRampToValueAtTime(Math.max(420, cutoff * 0.35), startTime + duration);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    const fund = ctx.createOscillator();
    fund.type = 'sine';
    fund.frequency.setValueAtTime(freq, startTime);
    fund.connect(filter);

    const harmRatio = opts?.harmonicRatio ?? 2.0;
    const harmGainAmt = opts?.harmonicGain ?? 0.18;
    const harm = ctx.createOscillator();
    const harmGain = ctx.createGain();
    harm.type = 'triangle';
    harm.frequency.setValueAtTime(freq * harmRatio, startTime);
    harmGain.gain.setValueAtTime(harmGainAmt, startTime);
    harmGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration * 0.55);
    harm.connect(harmGain);
    harmGain.connect(filter);

    filter.connect(env);
    this.route(env, wet);

    fund.start(startTime);
    harm.start(startTime);
    fund.stop(startTime + duration + 0.05);
    harm.stop(startTime + duration + 0.05);
  }

  /** Soft felt-wood tactile tap with micro pitch variation to avoid repetition fatigue. */
  private playTactileTap(startTime: number, baseFreq: number, gainLevel: number, crispness = 0.09): void {
    const ctx = this.ctx;
    if (!ctx) return;

    const jitter = 0.96 + Math.random() * 0.08;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq * jitter, startTime);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.42 * jitter, startTime + 0.032);

    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(gainLevel, startTime + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.042);

    osc.connect(g);
    this.route(g, 0.08);
    osc.start(startTime);
    osc.stop(startTime + 0.048);

    if (this.clickNoiseBuffer && crispness > 0) {
      const n = ctx.createBufferSource();
      n.buffer = this.clickNoiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1950 * jitter, startTime);
      bp.Q.setValueAtTime(1.8, startTime);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(gainLevel * crispness, startTime);
      ng.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.02);
      n.connect(bp);
      bp.connect(ng);
      this.route(ng, 0.04);
      n.start(startTime);
    }
  }

  /** Gentle frequency glide for airy modal/drawer/focus transitions. */
  private playBreathSweep(startTime: number, fStart: number, fEnd: number, dur: number, peak: number): void {
    const ctx = this.ctx;
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1600, startTime);

    osc.type = 'sine';
    osc.frequency.setValueAtTime(fStart, startTime);
    osc.frequency.exponentialRampToValueAtTime(fEnd, startTime + dur);

    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(peak, startTime + dur * 0.28);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

    osc.connect(lp);
    lp.connect(g);
    this.route(g, 0.32);
    osc.start(startTime);
    osc.stop(startTime + dur + 0.04);
  }

  /**
   * Plays a studio-refined, calm, cohesive sound effect.
   */
  public playChime(type: SoundEffectType | string = 'complete'): void {
    if (!this.enabled || this.volume <= 0) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    if (type === 'click') {
      if (now - this.lastRichSoundTime < 0.09) return;
    } else {
      this.lastRichSoundTime = now;
    }

    const minInterval = type === 'tab_switch' || type === 'click' ? 0.045 : 0.035;
    if (this.lastPlayTime[type] && now - this.lastPlayTime[type] < minInterval) {
      return;
    }
    this.lastPlayTime[type] = now;

    switch (type) {
      // Task Complete / Streak: Warm kalimba-bell Fmaj9 lift
      case 'complete':
      case 'streak': {
        const chord = [349.23, 523.25, 659.25, 783.99]; // F4, C5, E5, G5
        chord.forEach((f, i) => {
          this.playBell(f, now + i * 0.068, 1.05, 0.14 - i * 0.01, {
            wet: 0.58,
            harmonicRatio: 3.0,
            harmonicGain: 0.1,
            cutoff: 2600,
          });
        });
        break;
      }

      // Uncheck: Soft felt-muted descending fifth
      case 'uncheck': {
        this.playBell(415.3, now, 0.18, 0.11, { wet: 0.16, harmonicGain: 0.08, cutoff: 1400, attack: 0.006 });
        this.playBell(311.13, now + 0.045, 0.22, 0.09, { wet: 0.18, harmonicGain: 0.05, cutoff: 1100, attack: 0.006 });
        break;
      }

      // Add Item / Save Block: Warm ceramic rising marimba pop
      case 'add': {
        this.playBreathSweep(now, 360, 620, 0.12, 0.13);
        this.playBell(587.33, now + 0.03, 0.24, 0.09, { wet: 0.24, harmonicGain: 0.09, cutoff: 2000 });
        break;
      }

      // Delete Item: Cushioned soft two-note settle
      case 'delete': {
        this.playBell(392.0, now, 0.16, 0.1, { wet: 0.2, harmonicGain: 0.06, cutoff: 1300 });
        this.playBell(293.66, now + 0.055, 0.24, 0.09, { wet: 0.25, harmonicGain: 0.04, cutoff: 1000 });
        break;
      }

      // Prayer / Mindfulness: Resonant harmonic singing bowl
      case 'praying': {
        this.playBell(216.0, now, 2.8, 0.14, { wet: 0.85, harmonicRatio: 2.756, harmonicGain: 0.14, cutoff: 1600, attack: 0.06 });
        this.playBell(432.0, now + 0.02, 2.4, 0.11, { wet: 0.82, harmonicRatio: 2.0, harmonicGain: 0.12, cutoff: 1900, attack: 0.05 });
        break;
      }

      // Rest / Coffee Pause: Serene warm fifth
      case 'rest':
      case 'pause': {
        this.playBell(392.0, now, 0.9, 0.11, { wet: 0.55, harmonicGain: 0.1, cutoff: 1900, attack: 0.025 });
        this.playBell(587.33, now + 0.09, 1.1, 0.1, { wet: 0.62, harmonicGain: 0.09, cutoff: 2000, attack: 0.025 });
        break;
      }

      // Sport / Walk: Crisp energizing fifth lift
      case 'sport':
      case 'walking': {
        this.playBell(523.25, now, 0.38, 0.12, { wet: 0.35, cutoff: 2400 });
        this.playBell(783.99, now + 0.075, 0.55, 0.11, { wet: 0.42, cutoff: 2600 });
        break;
      }

      // Meal: Cozy warm gentle chime
      case 'repas': {
        this.playBell(440.0, now, 0.52, 0.1, { wet: 0.42, cutoff: 1800 });
        this.playBell(659.25, now + 0.08, 0.68, 0.09, { wet: 0.48, cutoff: 2000 });
        break;
      }

      // Sleep: Deep soothing night harmonic
      case 'sleeping': {
        this.playBell(196.0, now, 2.1, 0.12, { wet: 0.85, harmonicGain: 0.08, cutoff: 950, attack: 0.08 });
        this.playBell(293.66, now + 0.14, 1.9, 0.08, { wet: 0.82, harmonicGain: 0.06, cutoff: 1100, attack: 0.08 });
        break;
      }

      // UI Click / Drag / Camera Snap: Luxury ceramic-wood tactile micro tap
      case 'click': {
        this.playTactileTap(now, 740, 0.12, 0.24);
        break;
      }
      case 'drag': {
        this.playTactileTap(now, 520, 0.09, 0.12);
        break;
      }
      case 'camera_snap': {
        this.playTactileTap(now, 660, 0.1, 0.18);
        this.playBreathSweep(now, 420, 660, 0.09, 0.045);
        break;
      }

      // Tab Switch: Whisper-soft brushed-glass tick
      case 'tab_switch': {
        this.playTactileTap(now, 920, 0.075, 0.16);
        break;
      }

      // Modal Open / Close: Delicate harmonic air glide
      case 'modal_open': {
        this.playBreathSweep(now, 340, 620, 0.16, 0.08);
        this.playBell(659.25, now + 0.05, 0.34, 0.05, { wet: 0.45, cutoff: 2100 });
        break;
      }
      case 'modal_close': {
        this.playBreathSweep(now, 580, 310, 0.14, 0.065);
        break;
      }

      // Theme Toggle: Silky dual chime
      case 'theme_toggle': {
        this.playBell(493.88, now, 0.22, 0.08, { wet: 0.3, cutoff: 2000 });
        this.playBell(739.99, now + 0.055, 0.3, 0.09, { wet: 0.38, cutoff: 2200 });
        break;
      }

      // Focus Session Complete: Studio Cmaj9 warm resonance fanfare
      case 'focus_finish':
      case 'simulator_celebrate': {
        const chord = [261.63, 392.0, 523.25, 659.25, 783.99, 987.77]; // C4, G4, C5, E5, G5, B5
        chord.forEach((f, idx) => {
          this.playBell(f, now + idx * 0.09, 1.85, 0.12 - idx * 0.008, {
            wet: 0.78,
            harmonicRatio: 2.0,
            harmonicGain: 0.15,
            cutoff: 3000,
            attack: 0.022,
          });
        });
        break;
      }

      // Timer Tick: Ultra-subtle wooden escapement tick
      case 'timer_tick': {
        this.playTactileTap(now, 1080, 0.032, 0.08);
        break;
      }

      // Toasts & Alerts
      case 'toast_success': {
        this.playBell(587.33, now, 0.34, 0.1, { wet: 0.42, cutoff: 2400 });
        this.playBell(880.0, now + 0.085, 0.56, 0.11, { wet: 0.5, cutoff: 2600 });
        break;
      }
      case 'toast_warning': {
        this.playBell(440.0, now, 0.14, 0.09, { wet: 0.2, harmonicRatio: 2.0, harmonicGain: 0.1, cutoff: 1700 });
        this.playBell(440.0, now + 0.1, 0.18, 0.09, { wet: 0.22, harmonicRatio: 2.0, harmonicGain: 0.1, cutoff: 1700 });
        break;
      }
      case 'toast_error': {
        this.playBreathSweep(now, 330, 220, 0.22, 0.1);
        this.playBell(261.63, now + 0.04, 0.28, 0.07, { wet: 0.25, cutoff: 1100 });
        break;
      }
      case 'alert':
      case 'notification': {
        this.playBell(523.25, now, 0.55, 0.11, { wet: 0.55, cutoff: 2300 });
        this.playBell(783.99, now + 0.12, 0.82, 0.11, { wet: 0.62, cutoff: 2500 });
        break;
      }

      default: {
        this.playBell(523.25, now, 0.42, 0.1, { wet: 0.4 });
        break;
      }
    }
  }

  public initGlobalListeners(): void {
    if (this.isListenersInitialized || typeof window === 'undefined') return;
    this.isListenersInitialized = true;

    const unlockAudio = () => {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      } else if (!this.ctx && this.enabled) {
        this.getContext();
      }
    };
    window.addEventListener('pointerdown', unlockAudio, { passive: true });
    window.addEventListener('keydown', unlockAudio, { passive: true });

    window.addEventListener(
      'click',
      (e: MouseEvent) => {
        if (!this.enabled || this.volume <= 0) return;
        const target = e.target as HTMLElement | null;
        if (!target) return;
        if (target.closest('[data-no-sound="true"]')) return;

        const isInteractive = target.closest(
          'button, a[href], summary, [role="button"], [role="tab"], input[type="checkbox"], input[type="radio"], select, .cursor-pointer, .interactive-click'
        );
        if (isInteractive) {
          this.playChime('click');
        }
      },
      { capture: false, passive: true }
    );
  }
}

export const chimePlayer = new CalmAudioEngine();

if (typeof window !== 'undefined') {
  chimePlayer.initGlobalListeners();
}
