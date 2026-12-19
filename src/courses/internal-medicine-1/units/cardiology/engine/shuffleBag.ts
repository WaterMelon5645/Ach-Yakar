import { ALL_RHYTHM_IDS } from '../data/rhythms.ts';
import type { RhythmId } from '../types/game';

/** High-clinical-confusion look-alike rhythms weighted higher in Wave 4+ Endless */
const HIGH_CONFUSION_RHYTHMS: RhythmId[] = [
  'APB',
  'PVC',
  'SINUS_ARREST',
  'SINUS_ARRHYTHMIA',
  'AFIB',
  'AFLUTTER',
  'SVT',
  'MOBITZ_1',
  'MOBITZ_2',
  'AV_BLOCK_3',
  'VT',
  'VF',
];

/**
 * Shuffle Bag algorithm drawing from ALL 17 rhythms from Patient #1:
 * - Zero back-to-back repeats (even across bag reshuffles).
 * - In Waves 4+ Endless, injects extra look-alike high-confusion rhythms into each cycle
 *   so difficulty escalates through clinical nuance once the human drain floor is reached!
 */
export class RhythmShuffleBag {
  private queue: RhythmId[] = [];
  private lastDealt: RhythmId | null = null;

  public reset(): void {
    this.queue = [];
    this.lastDealt = null;
  }

  private refill(waveNumber: number): void {
    const fresh: RhythmId[] = [...ALL_RHYTHM_IDS];
    if (waveNumber >= 4) {
      // Add extra high-confusion look-alike rhythms proportional to wave depth (max +8)
      const extraCount = Math.min(8, (waveNumber - 3) * 2);
      const extras = [...HIGH_CONFUSION_RHYTHMS];
      for (let i = extras.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [extras[i], extras[j]] = [extras[j], extras[i]];
      }
      fresh.push(...extras.slice(0, extraCount));
    }

    // Fisher-Yates shuffle
    for (let i = fresh.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [fresh[i], fresh[j]] = [fresh[j], fresh[i]];
    }

    // Prevent back-to-back repeat across bag boundary
    if (this.lastDealt && fresh[0] === this.lastDealt) {
      const swapIdx = fresh.findIndex((id) => id !== this.lastDealt);
      if (swapIdx > 0) {
        [fresh[0], fresh[swapIdx]] = [fresh[swapIdx], fresh[0]];
      }
    }

    // Also prevent accidental adjacent duplicates within the same bag (from Wave 4+ extras)
    for (let i = 1; i < fresh.length; i++) {
      if (fresh[i] === fresh[i - 1]) {
        const swapIdx = fresh.findIndex((id, k) => k > i && id !== fresh[i - 1]);
        if (swapIdx !== -1) {
          [fresh[i], fresh[swapIdx]] = [fresh[swapIdx], fresh[i]];
        }
      }
    }

    this.queue = fresh;
  }

  public next(waveNumber = 1): RhythmId {
    if (this.queue.length === 0) {
      this.refill(waveNumber);
    }
    const picked = this.queue.shift()!;
    this.lastDealt = picked;
    return picked;
  }
}
