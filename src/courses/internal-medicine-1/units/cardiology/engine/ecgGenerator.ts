import type { RhythmId } from '../types/game';

/**
 * Clinically Accurate Lead II ECG Waveform Engine (25 mm/s, 10 mm/mV).
 *
 * Grid calibration:
 *  - 1 small box (1 mm) = 0.04 s horizontally, 0.1 mV vertically
 *  - 1 large box (5 mm) = 0.20 s horizontally, 0.5 mV vertically
 *
 * Uses an event-scheduled beat timeline per patient so irregular, premature,
 * progressive-PR (Wenckebach), dropped-beat (Mobitz II), sinus arrest, and
 * AV-dissociated (3rd-degree AV block) strips are 100% mathematically authentic
 * and expose exact R-wave timestamps for synced QRS beeps & heart-icon pulsing.
 */

interface PEvent {
  t: number; // peak time of P wave (onset is t - 0.04s)
  kind: 'normal' | 'ectopic_inverted' | 'ectopic_peaked';
}

interface QrsEvent {
  t: number; // R-wave peak time
  kind: 'narrow' | 'mobitz2' | 'pvc' | 'escape' | 'vt';
  hrHint: number; // local HR to shape QT interval naturally
  suppressT?: boolean;
}

function gauss(dt: number, sigma: number): number {
  const x = dt / sigma;
  return Math.exp(-0.5 * x * x);
}

/** Asymmetric Gaussian for physiological T waves (slower upstroke, steeper downstroke) */
function asymGauss(dt: number, sigmaLeft: number, sigmaRight: number): number {
  const s = dt < 0 ? sigmaLeft : sigmaRight;
  const x = dt / s;
  return Math.exp(-0.5 * x * x);
}

/** Deterministic fast PRNG (Mulberry32) */
function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function evalPWave(dt: number, kind: PEvent['kind']): number {
  if (Math.abs(dt) > 0.08) return 0;
  if (kind === 'normal') {
    // Smooth rounded upright Lead II P wave (~0.08s wide, +0.165 mV)
    return 0.165 * gauss(dt, 0.021);
  }
  if (kind === 'ectopic_inverted') {
    // Clearly distinct inverted ectopic atrial P wave for APB
    return -0.155 * gauss(dt, 0.019);
  }
  // ectopic_peaked: visibly sharp notched/peaked ectopic P wave
  return 0.245 * gauss(dt + 0.01, 0.013) + 0.13 * gauss(dt - 0.016, 0.012);
}

function evalQrsAndT(dt: number, ev: QrsEvent): number {
  if (dt < -0.12 || dt > 0.45) return 0;

  let v = 0;

  if (ev.kind === 'narrow') {
    // Narrow QRS: exact 0.08s (2 small boxes) — Q(-0.029s), R(0), S(+0.030s)
    if (Math.abs(dt) < 0.095) {
      v += -0.14 * gauss(dt + 0.029, 0.009);
      v += 1.20 * gauss(dt, 0.0125);
      v += -0.27 * gauss(dt - 0.030, 0.011);
    }
    if (!ev.suppressT) {
      // Rate-adapted QT interval with clean ST separation even at 190 bpm SVT
      const isVeryFast = ev.hrHint > 165;
      const tCenter = isVeryFast
        ? 0.148
        : Math.max(0.17, Math.min(0.24, 0.275 - ev.hrHint * 0.00072));
      const tAmp = isVeryFast ? 0.22 : 0.30;
      const tScale = isVeryFast ? 0.54 : 1.0;
      v += tAmp * asymGauss(dt - tCenter, 0.048 * tScale, 0.034 * tScale);
    }
    return v;
  }

  if (ev.kind === 'mobitz2') {
    // Slightly widened QRS (0.125s = ~3.1 small boxes) for infranodal Mobitz II
    if (Math.abs(dt) < 0.12) {
      v += -0.11 * gauss(dt + 0.043, 0.011);
      v += 1.04 * gauss(dt, 0.019);
      v += -0.30 * gauss(dt - 0.045, 0.015);
    }
    if (!ev.suppressT) {
      v += 0.25 * asymGauss(dt - 0.24, 0.052, 0.038);
    }
    return v;
  }

  if (ev.kind === 'pvc') {
    // Wide bizarre QRS: 0.16s (4 full small boxes) + discordant inverted T wave
    if (Math.abs(dt) < 0.14) {
      v += -0.16 * gauss(dt + 0.058, 0.014);
      v += 1.24 * gauss(dt + 0.014, 0.026);
      v += 0.56 * gauss(dt - 0.028, 0.021);
      v += -0.62 * gauss(dt - 0.068, 0.020);
    }
    // Discordant inverted broad T wave
    v += -0.42 * asymGauss(dt - 0.23, 0.058, 0.046);
    return v;
  }

  if (ev.kind === 'escape') {
    // Wide ventricular escape QRS: 0.14s (3.5 small boxes) for 3rd-Deg AV Block
    if (Math.abs(dt) < 0.13) {
      v += -0.14 * gauss(dt + 0.050, 0.013);
      v += 0.98 * gauss(dt + 0.008, 0.025);
      v += -0.44 * gauss(dt - 0.052, 0.019);
    }
    // Discordant inverted escape T wave
    v += -0.28 * asymGauss(dt - 0.26, 0.062, 0.048);
    return v;
  }

  // VT: wide monomorphic ventricular tachycardia (0.16s = 4 small boxes), continuous shark-fin
  if (Math.abs(dt) < 0.15) {
    v += 1.26 * gauss(dt + 0.012, 0.030);
    v += 0.42 * gauss(dt - 0.028, 0.024);
    v += -0.68 * gauss(dt - 0.095, 0.038);
  }
  return v;
}

export class PatientEcgStream {
  public readonly rhythmId: RhythmId;
  public readonly baseHr: number;
  private readonly rng: () => number;
  private readonly seedPhase: number;

  // Rhythm-specific randomized clinical parameters
  private readonly flutterRatio: 3 | 4;
  private readonly mobitz2CycleLen: 3 | 4; // 3:2 or 4:3
  private readonly arrestPauseSec: number;
  private readonly apbEctopicKind: 'ectopic_inverted' | 'ectopic_peaked';

  // Scheduled events (sorted ascending by t)
  private pEvents: PEvent[] = [];
  private qrsEvents: QrsEvent[] = [];
  private generatedUntil = -7.0;

  // Cursors for event generation
  private nextBeatT = -6.5;
  private nextIndependentPT = -6.5;
  private nextIndependentQrsT = -6.3;
  private beatCounter = 0;
  private lastRr = 0.52;

  constructor(rhythmId: RhythmId, baseHr: number, seed: number) {
    this.rhythmId = rhythmId;
    this.baseHr = baseHr;
    this.rng = createRng(seed);
    this.seedPhase = this.rng() * Math.PI * 2;

    this.flutterRatio = this.rng() < 0.5 ? 3 : 4;
    this.mobitz2CycleLen = this.rng() < 0.5 ? 3 : 4;
    this.arrestPauseSec = 2.25 + this.rng() * 0.35; // 2.25 - 2.60 s
    this.apbEctopicKind = this.rng() < 0.5 ? 'ectopic_inverted' : 'ectopic_peaked';

    // Align initial offsets so distinctive features (pause / drop / premature beat)
    // appear cleanly right inside the initial 4.8s pre-filled window!
    if (rhythmId === 'SINUS_ARREST') {
      this.nextBeatT = -5.4;
      this.beatCounter = 0;
    } else if (rhythmId === 'AV_BLOCK_3') {
      this.nextIndependentPT = -6.4;
      this.nextIndependentQrsT = -6.05 + this.rng() * 0.35;
    } else if (rhythmId === 'AFLUTTER') {
      // Align QRS to flutter sawtooth grid (0.20s steps)
      this.nextBeatT = -6.4;
    } else {
      this.nextBeatT = -6.4 + this.rng() * 0.3;
    }

    this.ensureGeneratedUntil(6.0);
  }

  /** Effective clinical HR for display (matches exact drawn ventricular beat rate!) */
  public getInitialDisplayHr(): number {
    if (this.rhythmId === 'VF' || this.rhythmId === 'ASYSTOLE') return 0;
    if (this.rhythmId === 'AFLUTTER') return this.flutterRatio === 3 ? 100 : 75;
    if (this.rhythmId === 'AV_BLOCK_3') return 36;
    if (this.rhythmId === 'MOBITZ_1') return 59; // 4:3 conduction at P-P 0.76s -> 59.2 bpm
    if (this.rhythmId === 'MOBITZ_2') return this.mobitz2CycleLen === 3 ? 51 : 58; // 3:2 -> 51.3 bpm, 4:3 -> 57.7 bpm
    return Math.round(this.baseHr);
  }

  /** Ensure beat events exist beyond time `tNeeded` */
  public ensureGeneratedUntil(tNeeded: number): void {
    const horizon = tNeeded + 4.0;
    if (this.generatedUntil >= horizon) return;

    if (this.rhythmId === 'VF' || this.rhythmId === 'ASYSTOLE') {
      this.generatedUntil = horizon;
      return;
    }

    if (this.rhythmId === 'AV_BLOCK_3') {
      // Strict AV dissociation: P waves strictly at 80 bpm (P-P = 0.75s)
      while (this.nextIndependentPT <= horizon) {
        this.pEvents.push({ t: this.nextIndependentPT, kind: 'normal' });
        this.nextIndependentPT += 0.75;
      }
      // Independent slow wide ventricular escape strictly at 36 bpm (R-R = 1.6667s)
      while (this.nextIndependentQrsT <= horizon) {
        this.qrsEvents.push({
          t: this.nextIndependentQrsT,
          kind: 'escape',
          hrHint: 36,
        });
        this.nextIndependentQrsT += 60 / 36;
      }
      this.generatedUntil = horizon;
      return;
    }

    while (this.nextBeatT <= horizon) {
      this.scheduleNextBeat();
    }
    this.generatedUntil = horizon;
  }

  private scheduleNextBeat(): void {
    const id = this.rhythmId;
    const t = this.nextBeatT;
    const n = this.beatCounter++;

    switch (id) {
      case 'NSR': {
        const rr = 60 / this.baseHr; // 70-85 bpm
        this.pEvents.push({ t: t - 0.16, kind: 'normal' }); // PR = 0.16s (4 small boxes)
        this.qrsEvents.push({ t, kind: 'narrow', hrHint: this.baseHr });
        this.nextBeatT = t + rr;
        break;
      }

      case 'SINUS_TACHY': {
        const rr = 60 / this.baseHr; // 118-138 bpm
        this.pEvents.push({ t: t - 0.14, kind: 'normal' }); // PR = 0.14s (3.5 small boxes), clearly upright
        this.qrsEvents.push({ t, kind: 'narrow', hrHint: this.baseHr });
        this.nextBeatT = t + rr;
        break;
      }

      case 'SINUS_BRADY': {
        const rr = 60 / this.baseHr; // 38-48 bpm
        this.pEvents.push({ t: t - 0.16, kind: 'normal' }); // PR = 0.16s
        this.qrsEvents.push({ t, kind: 'narrow', hrHint: this.baseHr });
        this.nextBeatT = t + rr;
        break;
      }

      case 'SINUS_ARRHYTHMIA': {
        // Cyclical respiratory variation: RR varies smoothly from ~0.62s to ~0.98s (diff = 0.36s >> 0.16s)
        // Identical normal upright P wave + strictly constant PR = 0.16s before EVERY narrow QRS!
        const phase = (n / 5.0) * Math.PI * 2 + this.seedPhase;
        const rr = 0.79 + 0.19 * Math.sin(phase);
        const localHr = 60 / rr;
        this.pEvents.push({ t: t - 0.16, kind: 'normal' });
        this.qrsEvents.push({ t, kind: 'narrow', hrHint: localHr });
        this.nextBeatT = t + rr;
        break;
      }

      case 'SINUS_ARREST': {
        // Regular sinus (~75 bpm, RR = 0.80s) interrupted every 3rd beat by 2.25-2.60s flat pause
        // Entire P-QRS-T absent (NO lone P wave!), then resumes OUT OF PHASE!
        const rr = 60 / this.baseHr; // ~0.80s
        this.pEvents.push({ t: t - 0.16, kind: 'normal' });
        this.qrsEvents.push({ t, kind: 'narrow', hrHint: this.baseHr });
        if (n % 3 === 2) {
          // Ensure arrest pause stays within 2.2-2.6s AND is NOT an integer multiple of RR (out of phase)
          const rem = this.arrestPauseSec % rr;
          let nonMultiple = this.arrestPauseSec;
          if (rem < 0.14 || rr - rem < 0.14) {
            nonMultiple =
              this.arrestPauseSec > 2.42
                ? this.arrestPauseSec - 0.17
                : this.arrestPauseSec + 0.17;
          }
          this.nextBeatT = t + nonMultiple;
        } else {
          this.nextBeatT = t + rr;
        }
        break;
      }

      case 'APB': {
        // NSR baseline (~75 bpm), every 4th beat premature with ectopic P + narrow QRS + incomplete pause
        const rr = 60 / this.baseHr; // ~0.80s
        const posInCycle = n % 4;
        if (posInCycle === 3) {
          // Premature atrial beat (already placed early at t)
          this.pEvents.push({ t: t - 0.14, kind: this.apbEctopicKind });
          this.qrsEvents.push({ t, kind: 'narrow', hrHint: 110 });
          // Incomplete (non-compensatory) pause: 1.08 * rr (total around APB = 1.66 * rr < 2.0 * rr)
          this.nextBeatT = t + rr * 1.08;
        } else if (posInCycle === 2) {
          // Normal beat just before the premature beat
          this.pEvents.push({ t: t - 0.16, kind: 'normal' });
          this.qrsEvents.push({ t, kind: 'narrow', hrHint: this.baseHr });
          // Next beat arrives early at 0.58 * rr
          this.nextBeatT = t + rr * 0.58;
        } else {
          this.pEvents.push({ t: t - 0.16, kind: 'normal' });
          this.qrsEvents.push({ t, kind: 'narrow', hrHint: this.baseHr });
          this.nextBeatT = t + rr;
        }
        break;
      }

      case 'PVC': {
        // NSR baseline (~75 bpm), every 4th beat premature WIDE bizarre QRS (0.16s), NO P wave,
        // discordant inverted T, followed by FULL compensatory pause (0.61 + 1.39 = 2.00 * RR!)
        const rr = 60 / this.baseHr;
        const posInCycle = n % 4;
        if (posInCycle === 3) {
          // Premature Ventricular Contraction — NO P event!
          this.qrsEvents.push({ t, kind: 'pvc', hrHint: this.baseHr });
          // Exact full compensatory pause so surrounding R-R = 2 * normal R-R
          this.nextBeatT = t + rr * 1.39;
        } else if (posInCycle === 2) {
          this.pEvents.push({ t: t - 0.16, kind: 'normal' });
          this.qrsEvents.push({ t, kind: 'narrow', hrHint: this.baseHr });
          // Next beat (PVC) arrives early at 0.61 * rr (clean flat gap after previous T wave)
          this.nextBeatT = t + rr * 0.61;
        } else {
          this.pEvents.push({ t: t - 0.16, kind: 'normal' });
          this.qrsEvents.push({ t, kind: 'narrow', hrHint: this.baseHr });
          this.nextBeatT = t + rr;
        }
        break;
      }

      case 'AFIB': {
        // Irregularly irregular R-R (avg 105-135 bpm), NO P waves, narrow QRS
        const meanRr = 60 / this.baseHr; // ~0.44 - 0.57s
        let candidate = meanRr * (0.64 + this.rng() * 0.78);
        // Prevent accidental near-regular runs
        if (Math.abs(candidate - this.lastRr) < 0.085) {
          candidate += candidate > meanRr ? -0.14 : 0.15;
        }
        candidate = Math.max(0.35, Math.min(0.86, candidate));
        this.lastRr = candidate;
        this.qrsEvents.push({ t, kind: 'narrow', hrHint: 60 / candidate });
        this.nextBeatT = t + candidate;
        break;
      }

      case 'AFLUTTER': {
        // Sawtooth F-waves at 300/min (0.20s each) rendered in baseline;
        // narrow QRS conducted at strict 3:1 (0.60s = 100 bpm) or 4:1 (0.80s = 75 bpm)
        const rr = this.flutterRatio * 0.20;
        this.qrsEvents.push({
          t,
          kind: 'narrow',
          hrHint: 60 / rr,
          suppressT: true, // T is mostly blended/obscured by crisp continuous sawtooth F-waves
        });
        this.nextBeatT = t + rr;
        break;
      }

      case 'SVT': {
        // 180-200 bpm, strictly regular, narrow QRS (0.08s), buried/absent P waves
        const rr = 60 / this.baseHr;
        this.qrsEvents.push({ t, kind: 'narrow', hrHint: this.baseHr });
        this.nextBeatT = t + rr;
        break;
      }

      case 'AV_BLOCK_1': {
        // 64-78 bpm, strictly regular, 1:1 P-to-QRS, constant prolonged PR = 0.30s (7.5 small boxes!)
        const rr = 60 / this.baseHr;
        this.pEvents.push({ t: t - 0.30, kind: 'normal' });
        this.qrsEvents.push({ t, kind: 'narrow', hrHint: this.baseHr });
        this.nextBeatT = t + rr;
        break;
      }

      case 'MOBITZ_1': {
        // Classic Wenckebach 4:3 cycle: constant P-P (0.76s), PR lengthens with decreasing increment
        // (0.18 -> 0.27 -> 0.33s, +0.09 then +0.06 so R-R authentically shortens 0.85 -> 0.82s!),
        // 4th P conducts NO QRS (dropped!), then resets to 0.18s
        const pp = 0.76;
        const step = n % 4;
        const pTime = t;
        this.pEvents.push({ t: pTime, kind: 'normal' });
        if (step === 0) {
          this.qrsEvents.push({ t: pTime + 0.18, kind: 'narrow', hrHint: 76 });
        } else if (step === 1) {
          this.qrsEvents.push({ t: pTime + 0.27, kind: 'narrow', hrHint: 72 });
        } else if (step === 2) {
          this.qrsEvents.push({ t: pTime + 0.33, kind: 'narrow', hrHint: 68 });
        }
        // step === 3: lone P wave, dropped QRS!
        this.nextBeatT = pTime + pp;
        break;
      }

      case 'MOBITZ_2': {
        // Regular P-P (~75 bpm = 0.78s), strictly constant PR = 0.16s on >= 2 consecutive beats,
        // then sudden unexpected dropped QRS (lone P clearly visible!), slightly widened QRS (0.125s)
        const pp = 0.78;
        const step = n % this.mobitz2CycleLen; // 0,1,(drop=2) for 3:2 OR 0,1,2,(drop=3) for 4:3
        const pTime = t;
        this.pEvents.push({ t: pTime, kind: 'normal' });
        if (step < this.mobitz2CycleLen - 1) {
          this.qrsEvents.push({ t: pTime + 0.16, kind: 'mobitz2', hrHint: 75 });
        }
        this.nextBeatT = pTime + pp;
        break;
      }

      case 'VT': {
        // 170-195 bpm, strictly regular, wide monomorphic QRS (0.16s = 4 small boxes), no P waves
        const rr = 60 / this.baseHr;
        this.qrsEvents.push({ t, kind: 'vt', hrHint: this.baseHr });
        this.nextBeatT = t + rr;
        break;
      }

      default: {
        this.nextBeatT = t + 0.8;
      }
    }
  }

  /** Sample Lead II voltage (in mV) at continuous timestamp `t` (in seconds) */
  public sample(t: number): number {
    this.ensureGeneratedUntil(t + 1.0);

    if (this.rhythmId === 'ASYSTOLE') {
      // Realistic flat isoelectric line with microscopic baseline wander
      return (
        0.014 * Math.sin(t * 0.9 + this.seedPhase) +
        0.007 * Math.sin(t * 2.3 + this.seedPhase * 1.7) +
        0.004 * Math.sin(t * 17.0)
      );
    }

    if (this.rhythmId === 'VF') {
      // Coarse, chaotic, completely disorganized undulating waves (varying amplitude & freq)
      const p = this.seedPhase;
      const env = 0.65 + 0.35 * Math.sin(t * 1.45 + p) * Math.cos(t * 0.73 + p * 0.5);
      const raw =
        0.38 * Math.sin(t * 24.5 + p + 0.8 * Math.sin(t * 4.1)) +
        0.29 * Math.sin(t * 33.7 + p * 1.9 + 0.6 * Math.cos(t * 5.7)) +
        0.19 * Math.sin(t * 17.9 + p * 2.7) +
        0.14 * Math.cos(t * 41.3 + p * 0.4);
      return raw * env;
    }

    let v = 0;

    // Baseline morphology for AFib & AFlutter
    if (this.rhythmId === 'AFIB') {
      // Fine irregular undulating f-wave baseline
      const p = this.seedPhase;
      v +=
        0.032 * Math.sin(t * 36.0 + p) +
        0.024 * Math.sin(t * 47.5 + p * 1.7) +
        0.018 * Math.cos(t * 58.2 + p * 2.3) +
        0.015 * Math.sin(t * 29.1 + p * 0.6);
    } else if (this.rhythmId === 'AFLUTTER') {
      // Classic Lead II continuous negative sawtooth F-waves at 300/min (period = 0.20s = 1 large box)
      const period = 0.20;
      const ph = (((t + 100) % period) + period) % period;
      const norm = ph / period; // 0..1
      // Steep drop from +0.11 to -0.22 mV in first 25%, steady upward ramp over remaining 75%
      let saw: number;
      if (norm < 0.24) {
        const u = norm / 0.24;
        saw = 0.11 - 0.33 * (u * u * (3 - 2 * u));
      } else {
        const u = (norm - 0.24) / 0.76;
        saw = -0.22 + 0.33 * Math.pow(u, 0.88);
      }
      // Gentle rounding shimmer
      v += saw + 0.015 * Math.sin(norm * Math.PI * 2);
    } else {
      // Very subtle physiological baseline micro-drift (~0.008 mV)
      v += 0.008 * Math.sin(t * 1.1 + this.seedPhase);
    }

    // Sum nearby P waves (binary search start for O(log N) speed)
    const pArr = this.pEvents;
    if (pArr.length > 0) {
      let lo = 0;
      let hi = pArr.length - 1;
      const minT = t - 0.09;
      while (lo < hi) {
        const mid = (lo + hi) >>> 1;
        if (pArr[mid].t < minT) lo = mid + 1;
        else hi = mid;
      }
      for (let i = lo; i < pArr.length; i++) {
        const dt = t - pArr[i].t;
        if (dt < -0.09) break;
        if (dt <= 0.09) {
          v += evalPWave(dt, pArr[i].kind);
        }
      }
    }

    // Sum nearby QRS + T complexes
    const qArr = this.qrsEvents;
    if (qArr.length > 0) {
      let lo = 0;
      let hi = qArr.length - 1;
      const minT = t - 0.46;
      while (lo < hi) {
        const mid = (lo + hi) >>> 1;
        if (qArr[mid].t < minT) lo = mid + 1;
        else hi = mid;
      }
      for (let i = lo; i < qArr.length; i++) {
        const dt = t - qArr[i].t;
        if (dt < -0.14) break;
        if (dt <= 0.46) {
          v += evalQrsAndT(dt, qArr[i]);
        }
      }
    }

    return v;
  }

  /**
   * Returns true if at least one R-wave peak occurred strictly inside (prevT, currT].
   * Always returns false for VF and ASYSTOLE.
   */
  public didCrossRWave(prevT: number, currT: number): boolean {
    if (this.rhythmId === 'VF' || this.rhythmId === 'ASYSTOLE') return false;
    if (currT <= prevT) return false;
    this.ensureGeneratedUntil(currT + 0.5);

    const qArr = this.qrsEvents;
    let lo = 0;
    let hi = qArr.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (qArr[mid].t <= prevT) lo = mid + 1;
      else hi = mid;
    }
    return lo < qArr.length && qArr[lo].t <= currT;
  }

  /** Estimate instantaneous HR near time `t` (useful for AFib / Sinus Arrhythmia live display) */
  public getInstantHr(t: number): number {
    if (this.rhythmId === 'VF' || this.rhythmId === 'ASYSTOLE') return 0;
    if (this.rhythmId === 'AFLUTTER') return this.flutterRatio === 3 ? 100 : 75;
    if (this.rhythmId === 'AV_BLOCK_3') return 36;
    if (this.rhythmId === 'MOBITZ_1') return 59;
    if (this.rhythmId === 'MOBITZ_2') return this.mobitz2CycleLen === 3 ? 51 : 58;
    if (this.rhythmId !== 'AFIB' && this.rhythmId !== 'SINUS_ARRHYTHMIA') {
      return Math.round(this.baseHr);
    }

    this.ensureGeneratedUntil(t + 0.5);
    const qArr = this.qrsEvents;
    // Find last 3 beats up to t
    let idx = qArr.length - 1;
    while (idx >= 0 && qArr[idx].t > t) idx--;
    if (idx < 2) return Math.round(this.baseHr);
    const avgRr = (qArr[idx].t - qArr[idx - 2].t) / 2;
    const hr = Math.round(60 / Math.max(0.3, avgRr));
    if (this.rhythmId === 'AFIB') {
      return Math.max(105, Math.min(135, hr));
    }
    return Math.max(58, Math.min(98, hr));
  }

  /** Read-only clinical events inside [t0, t1] for annotated visual debrief strips */
  public getEventsInRange(
    t0: number,
    t1: number
  ): {
    pEvents: { t: number; kind: 'normal' | 'ectopic_inverted' | 'ectopic_peaked' }[];
    qrsEvents: { t: number; kind: 'narrow' | 'mobitz2' | 'pvc' | 'escape' | 'vt' }[];
  } {
    this.ensureGeneratedUntil(t1 + 0.5);
    return {
      pEvents: this.pEvents
        .filter((e) => e.t >= t0 && e.t <= t1)
        .map((e) => ({ t: e.t, kind: e.kind })),
      qrsEvents: this.qrsEvents
        .filter((e) => e.t >= t0 && e.t <= t1)
        .map((e) => ({ t: e.t, kind: e.kind })),
    };
  }
}
