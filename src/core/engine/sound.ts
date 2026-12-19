import { hapticsEngine } from './haptics';

/**
 * Procedural Web Audio API Hospital Monitor, Defib Shock & Retro-ER Home Melody Engine.
 * Zero external audio assets — cleanly unlocks on first tap for iOS Safari & Android Chrome.
 */

class HospitalSoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  // Continuous Asystole flatline oscillator nodes
  private flatlineOsc: OscillatorNode | null = null;
  private flatlineGain: GainNode | null = null;
  private flatlineDesired = false;

  // Home Screen catchy retro-ER arcade synth loop (synced at 75 bpm = 800ms per beat)
  private homeLoopTimer: number | null = null;
  private homeStep = 0;
  private homeMusicDesired = false;

  // Throttle IEC critical alarm so it doesn't overlap aggressively
  private lastAlarmAt = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    try {
      const buf = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start(0);
    } catch {
      // Safe no-op
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    hapticsEngine.setEnabled(!muted);
    if (muted) {
      this.stopFlatlineImmediate();
      this.stopHomeLoopInterval();
    } else {
      if (this.flatlineDesired) this.startFlatlineImmediate();
      if (this.homeMusicDesired) this.startHomeLoopInterval();
    }
  }

  /**
   * Home Screen catchy retro-ER arcade synth loop synced at 75 bpm (400ms eighth-notes):
   * Soft monitor pulse on every downbeat + light uplifting hospital-arcade melody!
   */
  public setHomeMusicActive(active: boolean): void {
    this.homeMusicDesired = active;
    if (!active || this.muted) {
      this.stopHomeLoopInterval();
      return;
    }
    this.startHomeLoopInterval();
  }

  private startHomeLoopInterval(): void {
    if (this.homeLoopTimer !== null) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    // 16-step uplifting C-major / A-minor retro-arcade medical groove (400ms per 8th note = 75 bpm)
    const melodyHz: (number | null)[] = [
      523.25, 659.25, 783.99, 659.25,
      880.00, null,   783.99, 659.25,
      587.33, 659.25, 783.99, 587.33,
      659.25, null,   523.25, null,
    ];
    const bassHz: (number | null)[] = [
      130.81, null, 196.00, null,
      174.61, null, 196.00, null,
      146.83, null, 196.00, null,
      130.81, null, 196.00, null,
    ];

    const playTick = () => {
      if (this.muted || !this.homeMusicDesired) return;
      const c = this.ensureContext();
      if (!c || c.state !== 'running') return;

      const step = this.homeStep % 16;
      this.homeStep += 1;
      const now = c.currentTime;

      // Soft clinical monitor beep on every quarter beat (every 2 steps = 0.80s = 75 bpm!)
      if (step % 2 === 0) {
        const monOsc = c.createOscillator();
        const monGain = c.createGain();
        monOsc.type = 'sine';
        monOsc.frequency.setValueAtTime(880, now);
        monGain.gain.setValueAtTime(0.0001, now);
        monGain.gain.linearRampToValueAtTime(0.032, now + 0.006);
        monGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
        monOsc.connect(monGain);
        monGain.connect(c.destination);
        monOsc.start(now);
        monOsc.stop(now + 0.06);
      }

      // Catchy soft retro triangle lead melody
      const note = melodyHz[step];
      if (note) {
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(note, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.045, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(now);
        osc.stop(now + 0.30);
      }

      // Warm subtle sine bass pulse
      const bass = bassHz[step];
      if (bass) {
        const bOsc = c.createOscillator();
        const bGain = c.createGain();
        bOsc.type = 'sine';
        bOsc.frequency.setValueAtTime(bass, now);
        bGain.gain.setValueAtTime(0.0001, now);
        bGain.gain.linearRampToValueAtTime(0.04, now + 0.02);
        bGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
        bOsc.connect(bGain);
        bGain.connect(c.destination);
        bOsc.start(now);
        bOsc.stop(now + 0.36);
      }
    };

    playTick();
    this.homeLoopTimer = window.setInterval(playTick, 400);
  }

  private stopHomeLoopInterval(): void {
    if (this.homeLoopTimer !== null) {
      window.clearInterval(this.homeLoopTimer);
      this.homeLoopTimer = null;
    }
    this.homeStep = 0;
  }

  /**
   * Authentic Bedside Monitor QRS Beep synced to onRWaveTrigger().
   * Pitch shifts according to SpO2 saturation (99%->880Hz .. 92%->660Hz).
   */
  public playQrsBeep(spo2: number): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const clamped = Math.max(88, Math.min(100, spo2));
    const freq = Math.round(660 + ((clamped - 92) / 7) * 220);

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(Math.max(580, Math.min(920, freq)), now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.006);
    gain.gain.setValueAtTime(0.11, now + 0.042);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.056);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.06);
  }

  public setFlatlineActive(active: boolean): void {
    this.flatlineDesired = active;
    if (!active || this.muted) {
      this.stopFlatlineImmediate();
      return;
    }
    this.startFlatlineImmediate();
  }

  private startFlatlineImmediate(): void {
    if (this.flatlineOsc) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(540, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.075, now + 0.06);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);

    this.flatlineOsc = osc;
    this.flatlineGain = gain;
  }

  private stopFlatlineImmediate(): void {
    if (!this.flatlineOsc || !this.flatlineGain || !this.ctx) {
      this.flatlineOsc = null;
      this.flatlineGain = null;
      return;
    }
    const now = this.ctx.currentTime;
    const osc = this.flatlineOsc;
    const gain = this.flatlineGain;
    this.flatlineOsc = null;
    this.flatlineGain = null;

    try {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
      osc.stop(now + 0.05);
    } catch {
      // Already stopped
    }
  }

  public playCriticalAlarm(force = false): void {
    if (this.muted) return;
    const nowMs = performance.now();
    if (!force && nowMs - this.lastAlarmAt < 3800) return;
    this.lastAlarmAt = nowMs;

    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const start = ctx.currentTime;
    const freqs = [988, 988, 1175];
    freqs.forEach((f, idx) => {
      const t0 = start + idx * 0.14;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t0);

      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.085, t0 + 0.01);
      gain.gain.setValueAtTime(0.08, t0 + 0.075);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.105);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.115);
    });
  }

  public playSuccess(comboStreak: number, isCriticalRescue = false): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const pitchBoost = Math.min(comboStreak, 12) * 16;
    const notes = isCriticalRescue
      ? [587 + pitchBoost, 784 + pitchBoost, 1046 + pitchBoost]
      : [587 + pitchBoost, 880 + pitchBoost];

    notes.forEach((f, idx) => {
      const t0 = now + idx * 0.06;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t0);

      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.12, t0 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.15);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.16);
    });
  }

  public playError(lostHeart: boolean): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const pulses = lostHeart ? [210, 155] : [260];
    pulses.forEach((f, idx) => {
      const t0 = now + idx * 0.12;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, t0);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(620, t0);

      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.095, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.13);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.14);
    });
  }

  public playCoffeeSlowMo(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.34);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  public playFiftyFifty(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    [520, 660].forEach((f, idx) => {
      const t0 = now + idx * 0.05;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.09, t0 + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.09);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.1);
    });
  }

  public playYigalHeroic(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const triad = [523.25, 659.25, 783.99, 1046.5];
    triad.forEach((f, idx) => {
      const t0 = now + idx * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t0);

      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.12, t0 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.24);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.26);
    });
  }

  public playShopBuy(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    [1046.5, 1318.5].forEach((f, idx) => {
      const t0 = now + idx * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.1, t0 + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.13);
    });
  }

  /** Satisfying sparkle/cash-register chime timed to the exact moment a flying shop item lands on the avatar */
  public playItemCatch(isPassive: boolean): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const notes = isPassive ? [880, 1174.66, 1567.98, 2093] : [987.77, 1318.51, 1567.98];
    notes.forEach((f, idx) => {
      const t0 = now + idx * 0.048;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = isPassive ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(isPassive ? 0.11 : 0.085, t0 + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + (isPassive ? 0.24 : 0.16));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + (isPassive ? 0.26 : 0.18));
    });
  }

  public playCleanWaveFanfare(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    [659.25, 783.99, 1046.5].forEach((f, idx) => {
      const t0 = now + idx * 0.08;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.1, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.24);
    });
  }

  /** Defibrillation charge whine + punchy electric shock thump + sinus stabilization chime (VF / VT) */
  public playDefibShock(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;

    // 1. Rapid capacitor charge whine (0..220ms)
    const chargeOsc = ctx.createOscillator();
    const chargeGain = ctx.createGain();
    chargeOsc.type = 'sine';
    chargeOsc.frequency.setValueAtTime(520, now);
    chargeOsc.frequency.exponentialRampToValueAtTime(2250, now + 0.22);
    chargeGain.gain.setValueAtTime(0.0001, now);
    chargeGain.gain.linearRampToValueAtTime(0.085, now + 0.04);
    chargeGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.23);
    chargeOsc.connect(chargeGain);
    chargeGain.connect(ctx.destination);
    chargeOsc.start(now);
    chargeOsc.stop(now + 0.24);

    // 2. Electric shock pulse (230..340ms)
    const shockOsc = ctx.createOscillator();
    const shockGain = ctx.createGain();
    shockOsc.type = 'sawtooth';
    shockOsc.frequency.setValueAtTime(165, now + 0.23);
    shockOsc.frequency.exponentialRampToValueAtTime(48, now + 0.35);
    shockGain.gain.setValueAtTime(0.0001, now + 0.225);
    shockGain.gain.linearRampToValueAtTime(0.16, now + 0.24);
    shockGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
    shockOsc.connect(shockGain);
    shockGain.connect(ctx.destination);
    shockOsc.start(now + 0.225);
    shockOsc.stop(now + 0.37);

    // 3. Clean stabilized sinus confirmation chime (420ms)
    const stabOsc = ctx.createOscillator();
    const stabGain = ctx.createGain();
    stabOsc.type = 'sine';
    stabOsc.frequency.setValueAtTime(880, now + 0.42);
    stabGain.gain.setValueAtTime(0.0001, now + 0.42);
    stabGain.gain.linearRampToValueAtTime(0.11, now + 0.435);
    stabGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.62);
    stabOsc.connect(stabGain);
    stabGain.connect(ctx.destination);
    stabOsc.start(now + 0.42);
    stabOsc.stop(now + 0.64);
  }

  /** Gentle two-tone hospital overhead PA "ding-dong" chime (E5 -> C5) */
  public playHospitalDingDong(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const tones = [
      { freq: 659.25, overtone: 1318.5, start: 0, dur: 0.36 },
      { freq: 523.25, overtone: 1046.5, start: 0.24, dur: 0.52 },
    ];

    tones.forEach(({ freq, overtone, start, dur }) => {
      const t0 = now + start;
      const osc = ctx.createOscillator();
      const harm = ctx.createOscillator();
      const gain = ctx.createGain();
      const harmGain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      harm.type = 'sine';
      harm.frequency.setValueAtTime(overtone, t0);

      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.095, t0 + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      harmGain.gain.setValueAtTime(0.0001, t0);
      harmGain.gain.linearRampToValueAtTime(0.022, t0 + 0.01);
      harmGain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur * 0.65);

      osc.connect(gain);
      harm.connect(harmGain);
      gain.connect(ctx.destination);
      harmGain.connect(ctx.destination);

      osc.start(t0);
      harm.start(t0);
      osc.stop(t0 + dur + 0.02);
      harm.stop(t0 + dur + 0.02);
    });
  }

  /** Hospital PA ding-dong followed by a subtle distinct motif for each of the 3 Rare ER Events */
  public playRareEvent(kind: 'family' | 'yigal_inspect' | 'burekas'): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    this.playHospitalDingDong();

    const baseStart = ctx.currentTime + 0.42;
    const notes =
      kind === 'family'
        ? [620, 740, 620]
        : kind === 'yigal_inspect'
          ? [523.25, 659.25, 783.99]
          : [587.33, 783.99, 1046.5];

    const step = 0.085;
    notes.forEach((f, idx) => {
      const t0 = baseStart + idx * step;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = kind === 'burekas' ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.075, t0 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.17);
    });
  }

  /** Crisp fizzy energy pop when activating Excel from vending machine */
  public playExcelBoost(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    [587.33, 880, 1174.66].forEach((f, idx) => {
      const t0 = now + idx * 0.05;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.105, t0 + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.15);
    });
  }

  /**
   * Escalating celebratory dopamine medal jingle:
   * Bronze (warm triad) -> Silver (sparkling 4-note arpeggio) -> Gold (triumphant fanfare + shimmer chord!)
   */
  public playMedalJingle(tier: 'bronze' | 'silver' | 'gold'): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const sequence =
      tier === 'bronze'
        ? [523.25, 659.25, 783.99]
        : tier === 'silver'
          ? [587.33, 739.99, 880.0, 1174.66]
          : [659.25, 830.61, 987.77, 1318.51, 1567.98];

    const stepSec = tier === 'gold' ? 0.075 : 0.085;
    sequence.forEach((f, idx) => {
      const t0 = now + idx * stepSec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = tier === 'bronze' ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(tier === 'gold' ? 0.12 : 0.1, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + (idx === sequence.length - 1 ? 0.36 : 0.18));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.38);
    });

    // Golden radiant shimmer chord at climax
    if (tier === 'gold') {
      const chordStart = now + sequence.length * stepSec - 0.04;
      [1046.5, 1318.51, 1567.98].forEach((freq) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, chordStart);
        gain.gain.setValueAtTime(0.0001, chordStart);
        gain.gain.linearRampToValueAtTime(0.055, chordStart + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, chordStart + 0.55);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(chordStart);
        osc.stop(chordStart + 0.58);
      });
    }
  }

  /** Brief ambulance/ER boss siren burst for MCI / Electrical Storm Boss entrances */
  public playBossSiren(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    for (let i = 0; i < 2; i++) {
      const t0 = now + i * 0.34;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, t0);
      osc.frequency.linearRampToValueAtTime(920, t0 + 0.16);
      osc.frequency.linearRampToValueAtTime(580, t0 + 0.31);

      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.095, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.32);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.33);
    }
  }

  /** Crisp crystalline chime for Clinical Freeze activation */
  public playClinicalFreeze(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    [1318.5, 1568, 2093].forEach((f, idx) => {
      const t0 = now + idx * 0.05;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.085, t0 + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.24);
    });
  }

  /** Bright double coin sparkle for Pre-Shop Bonus Quiz reward */
  public playBonusCoin(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    [987.77, 1318.51, 1567.98].forEach((f, idx) => {
      const t0 = now + idx * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.105, t0 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.18);
    });
  }

  /** Solid protective shield absorb chime for Senior Backup item */
  public playShieldBlock(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    [440, 659.25].forEach((f, idx) => {
      const t0 = now + idx * 0.06;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.11, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.2);
    });
  }
}

export const soundEngine = new HospitalSoundEngine();
