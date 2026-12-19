import { MEDICATION_QUESTIONS } from './medicationsData.ts';
import type { BossType, PharmQuestion, RhythmId } from '../types/game';

export interface BossDefinition {
  type: BossType;
  emoji: string;
  title: string;
  shopWarning: string;
  introSubtitle: string;
  accent: 'violet' | 'rose' | 'amber';
}

export const BOSS_DEFINITIONS: Record<BossType, BossDefinition> = {
  storm: {
    type: 'storm',
    emoji: '🌪️',
    title: 'סערה חשמלית',
    shopWarning: 'מיטת-על אחת שמשנה קצב 4 פעמים ברצף ומחמירה עד SOS!',
    introSubtitle: 'מיטת-על במרכז! ייצב את כל 4 המעברים לפני קריסה',
    accent: 'violet',
  },
  mci: {
    type: 'mci',
    emoji: '🚑',
    title: 'אר״ן במיון',
    shopWarning: 'סירנה וכל 4 המיטות מתמלאות מיד במטופלים דחופים בבת אחת!',
    introSubtitle: 'אירוע רב-נפגעים! פנה את כל המיטות הדחופות לניצחון',
    accent: 'rose',
  },
  yigal_rounds: {
    type: 'yigal_rounds',
    emoji: '🕶️',
    title: 'ביקור בוקר של ד״ר יגאל',
    shopWarning: 'אבחוני אק״ג מאתגרים + שאלת בזק על תרופת הבחירה!',
    introSubtitle: 'אבחן את הקצב ומיד ענה לשאלת תרופות של ד״ר יגאל למכפיל ענק',
    accent: 'amber',
  },
};

const ALL_BOSS_TYPES: BossType[] = ['storm', 'mci', 'yigal_rounds'];

/**
 * Shuffle Bag for RNG Boss waves (Waves 3, 6, 9...) — guaranteed zero back-to-back repeats!
 */
export class BossShuffleBag {
  private queue: BossType[] = [];
  private lastDealt: BossType | null = null;

  public reset(): void {
    this.queue = [];
    this.lastDealt = null;
  }

  public next(): BossType {
    if (this.queue.length === 0) {
      const fresh = [...ALL_BOSS_TYPES];
      for (let i = fresh.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [fresh[i], fresh[j]] = [fresh[j], fresh[i]];
      }
      if (this.lastDealt && fresh[0] === this.lastDealt && fresh.length > 1) {
        [fresh[0], fresh[1]] = [fresh[1], fresh[0]];
      }
      this.queue = fresh;
    }
    const picked = this.queue.shift()!;
    this.lastDealt = picked;
    return picked;
  }
}

/**
 * Escalating 4-phase rhythm chain for Electrical Storm Boss:
 * Phase 1 (unstable atrial/ectopic) -> Phase 2 (high-grade block/SVT) -> Phase 3 (VT/AV3) -> Phase 4 (SOS VF/Asystole)
 */
export function buildStormRhythmChain(): RhythmId[] {
  const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
  return [
    pick<RhythmId>(['PVC', 'AFIB', 'AFLUTTER', 'SINUS_ARREST']),
    pick<RhythmId>(['SVT', 'MOBITZ_1', 'MOBITZ_2']),
    pick<RhythmId>(['VT', 'AV_BLOCK_3']),
    pick<RhythmId>(['VF', 'ASYSTOLE']),
  ];
}

/** Urgent rhythm pool for MCI (Mass Casualty Incident) Boss beds */
const MCI_URGENT_POOL: RhythmId[] = [
  'AFIB',
  'AFLUTTER',
  'SVT',
  'MOBITZ_1',
  'MOBITZ_2',
  'AV_BLOCK_3',
  'VT',
  'VF',
  'ASYSTOLE',
  'SINUS_ARREST',
  'PVC',
];

export function buildMciRhythmDeck(count: number): RhythmId[] {
  const pool = [...MCI_URGENT_POOL];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const picked = pool.slice(0, count);
  // Guarantee at least 1 SOS arrest in an MCI boss!
  if (!picked.includes('VF') && !picked.includes('ASYSTOLE')) {
    picked[picked.length - 1] = Math.random() < 0.5 ? 'VF' : 'ASYSTOLE';
  }
  return picked;
}

/** High-clinical-relevance rhythms for Dr. Yigal's Morning Rounds Boss (all map directly to Pharmacology!) */
const YIGAL_ROUNDS_RHYTHMS: RhythmId[] = [
  'SVT',
  'VT',
  'VF',
  'ASYSTOLE',
  'SINUS_BRADY',
  'AFIB',
  'AFLUTTER',
  'PVC',
  'MOBITZ_2',
  'AV_BLOCK_3',
];

export function buildYigalRoundsDeck(): RhythmId[] {
  const pool = [...YIGAL_ROUNDS_RHYTHMS];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 2);
}

/**
 * Matches a rhythm diagnosed in Dr. Yigal's Morning Rounds to a clinically relevant
 * Flash Pharmacology question from MEDICATION_QUESTIONS!
 */
export function pickBossFlashPharmQuestion(rhythmId: RhythmId): PharmQuestion {
  const byId = new Map(MEDICATION_QUESTIONS.map((q) => [q.id, q]));
  const map: Partial<Record<RhythmId, string[]>> = {
    SVT: ['arr_adenosine'],
    VT: ['arr_amiodarone_vt', 'arr_magnesium_tdp'],
    VF: ['arr_amiodarone_vt', 'arr_adrenaline_arrest'],
    ASYSTOLE: ['arr_adrenaline_arrest'],
    SINUS_BRADY: ['arr_atropine_brady', 'safe_bb_contra'],
    AFIB: ['arr_beta_rate_pvc', 'arr_digoxin_af_hf', 'ac_warfarin_edu', 'safe_bb_verapamil'],
    AFLUTTER: ['arr_beta_rate_pvc', 'arr_digoxin_af_hf'],
    PVC: ['arr_beta_rate_pvc', 'safe_digoxin_tox'],
    MOBITZ_2: ['safe_bb_contra', 'safe_bb_verapamil'],
    AV_BLOCK_3: ['safe_bb_contra', 'arr_atropine_brady'],
  };

  const candidates = (map[rhythmId] ?? [])
    .map((id) => byId.get(id))
    .filter((q): q is PharmQuestion => Boolean(q));

  if (candidates.length > 0) {
    return candidates[Math.floor(Math.random() * candidates.length)];
  }
  const arrhythmiaPool = MEDICATION_QUESTIONS.filter(
    (q) => q.category === 'arrhythmia' || q.category === 'safety'
  );
  return arrhythmiaPool[Math.floor(Math.random() * arrhythmiaPool.length)] ?? MEDICATION_QUESTIONS[0];
}
