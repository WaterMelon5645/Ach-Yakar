import { DIFFICULTIES } from '../data/difficulties.ts';
import { RHYTHMS } from '../data/rhythms.ts';
import type {
  DifficultyId,
  PatientOutcomeEmoji,
  RankGrade,
  RhythmId,
  UrgencyTier,
} from '../types/game';

export interface ComboTier {
  multiplier: number;
  label: string;
  streakBonusCoins: number;
}

/**
 * Balanced streak coin rewards (`0 / +2 / +3 / +5 / +6`) to keep Waves 1–2 generous
 * while preventing runaway Wave 5+ hyper-inflation.
 */
export function getComboTier(streak: number): ComboTier {
  if (streak >= 12) return { multiplier: 4, label: 'x4', streakBonusCoins: 6 };
  if (streak >= 8) return { multiplier: 3, label: 'x3', streakBonusCoins: 5 };
  if (streak >= 5) return { multiplier: 2, label: 'x2', streakBonusCoins: 3 };
  if (streak >= 3) return { multiplier: 1.5, label: 'x1.5', streakBonusCoins: 2 };
  return { multiplier: 1, label: 'x1', streakBonusCoins: 0 };
}

export interface DiagnosisReward {
  points: number;
  coins: number;
  speedTag: string | null;
  emoji: PatientOutcomeEmoji;
  isRecovery: boolean;
}

export const CLEAN_WAVE_BONUS_COINS = 15;
export const PRE_SHOP_BONUS_COINS = 20;
export const BOSS_CLEAR_BONUS_COINS = 45;
export const BOSS_CLEAR_BASE_POINTS = 500;

/**
 * Human Time-Floor Caps (Section 1):
 * Guarantees every freshly arriving focused patient always stays readable by real ECG analysis
 * even at Wave 15+ Endless! Difficulty continues scaling through bed crowding, confusion weight,
 * rare events, and RNG Bosses.
 */
export const HUMAN_FLOOR_SECONDS: Record<UrgencyTier, number> = {
  slow: 11.5,
  medium: 9.5,
  fast: 8.0,
  critical: 7.0,
};

export function getEffectiveDrainPerSec(rhythmId: RhythmId, waveDrainMult: number): number {
  const def = RHYTHMS[rhythmId];
  const rawDrain = def.baseDrainPerSec * waveDrainMult;
  const maxHumanDrain = 100 / HUMAN_FLOOR_SECONDS[def.urgency];
  return Math.min(rawDrain, maxHumanDrain);
}

export function isBossWave(waveNumber: number): boolean {
  return waveNumber > 0 && waveNumber % 3 === 0;
}

export function getWaveTargetPatients(waveNumber: number): number {
  if (waveNumber <= 1) return 6;
  return 8;
}

export function getWaveConfigByWave(
  waveNumber: number,
  difficulty: DifficultyId = 'beginner'
): {
  wave: number;
  maxBeds: number;
  drainMultiplier: number;
  spawnIntervalMs: number;
  isBoss: boolean;
  targetPatients: number;
} {
  const diff = DIFFICULTIES[difficulty];
  const safeWave = Math.max(1, waveNumber);
  const boss = isBossWave(safeWave);

  if (safeWave === 1) {
    return {
      wave: 1,
      maxBeds: 2,
      drainMultiplier: Number((1.0 * diff.drainScale).toFixed(3)),
      spawnIntervalMs: Math.round(4200 * diff.spawnScale),
      isBoss: false,
      targetPatients: 6,
    };
  }

  if (safeWave === 2) {
    return {
      wave: 2,
      maxBeds: 3,
      drainMultiplier: Number((1.14 * diff.drainScale).toFixed(3)),
      spawnIntervalMs: Math.round(3300 * diff.spawnScale),
      isBoss: false,
      targetPatients: 8,
    };
  }

  // Wave 3+: 4 simultaneous beds, +8% drain per wave (bounded per-bed by HUMAN_FLOOR_SECONDS!)
  const extraWaves = safeWave - 3;
  const drainMultiplier = Number(
    (1.14 * Math.pow(1.08, extraWaves + 1) * diff.drainScale).toFixed(3)
  );
  const baseSpawn = Math.max(1600, 2750 - extraWaves * 165);

  return {
    wave: safeWave,
    maxBeds: 4,
    drainMultiplier,
    spawnIntervalMs: Math.round(baseSpawn * diff.spawnScale),
    isBoss: boss,
    targetPatients: 8,
  };
}

/** Backwards-compatible wrapper used by existing verification checks */
export function getWaveConfig(
  patientsCleared: number,
  difficulty: DifficultyId = 'beginner'
): {
  wave: number;
  maxBeds: number;
  drainMultiplier: number;
  spawnIntervalMs: number;
} {
  if (patientsCleared < 6) {
    return getWaveConfigByWave(1, difficulty);
  }
  if (patientsCleared < 14) {
    return getWaveConfigByWave(2, difficulty);
  }
  const extraWaves = Math.floor((patientsCleared - 14) / 8);
  return getWaveConfigByWave(3 + extraWaves, difficulty);
}

export function shouldOpenShopAfterClear(newPatientsCleared: number): boolean {
  if (newPatientsCleared === 6) return true;
  if (newPatientsCleared === 14) return true;
  if (newPatientsCleared > 14 && (newPatientsCleared - 14) % 8 === 0) return true;
  return false;
}

export function computeDiagnosisReward(params: {
  rhythmId: RhythmId;
  stabilityPct: number;
  newComboStreak: number;
  hadPreviousMistake: boolean;
  usedYigal: boolean;
  difficulty: DifficultyId;
  excelActive?: boolean;
  hokaActive?: boolean;
}): DiagnosisReward {
  const def = RHYTHMS[params.rhythmId];
  const diffMult = DIFFICULTIES[params.difficulty].scoreMultiplier;
  const basePts = def.isCriticalReward ? 150 : 100;
  const baseCoins = def.isCriticalReward ? 15 : 10;

  if (params.usedYigal) {
    const rawPts = params.hadPreviousMistake ? basePts * 0.5 : basePts;
    const coins = params.hadPreviousMistake ? Math.round(baseCoins * 0.5) : baseCoins;
    return {
      points: Math.round(rawPts * diffMult),
      coins,
      speedTag: '🃏 יגאל!',
      emoji: '🟨',
      isRecovery: false,
    };
  }

  if (params.hadPreviousMistake) {
    return {
      points: Math.round(basePts * 0.5 * diffMult),
      coins: Math.round(baseCoins * 0.5),
      speedTag: 'חצי תגמול',
      emoji: '🟨',
      isRecovery: true,
    };
  }

  let speedPts = 0;
  let speedCoins = 0;
  let speedTag: string | null = null;
  let emoji: PatientOutcomeEmoji = '🟩';

  if (params.stabilityPct > 75) {
    speedPts = 50;
    speedCoins = 5;
    speedTag = '⚡ בזק!';
  } else if (params.stabilityPct >= 50) {
    speedPts = 25;
    speedCoins = 2;
    speedTag = '⏱️ מהיר';
  } else {
    emoji = '🟨';
  }

  const tier = getComboTier(params.newComboStreak);
  const points = Math.round((basePts + speedPts) * tier.multiplier * diffMult);
  let coins = baseCoins + speedCoins + tier.streakBonusCoins;

  // Permanent Shift Passive (Hoka shoes): +20% coins on every clean first-try diagnosis
  if (params.hokaActive) {
    coins = Math.ceil(coins * 1.2);
  }

  // Excel from vending machine: x1.5 coins (rounded up) on Fast/Blitz diagnoses (>=50% stability)
  if (params.excelActive && params.stabilityPct >= 50) {
    coins = Math.ceil(coins * 1.5);
  }

  return {
    points,
    coins,
    speedTag,
    emoji,
    isRecovery: false,
  };
}

export function computeRank(score: number): RankGrade {
  if (score >= 3200) return 'S';
  if (score >= 1900) return 'A';
  if (score >= 950) return 'B';
  return 'C';
}

export function buildChallengeUrl(challengerName: string | null, score: number): string {
  if (typeof window === 'undefined') return '';
  const url = new URL(window.location.origin + window.location.pathname);
  if (score > 0) {
    url.searchParams.set('target', String(Math.round(score)));
    if (challengerName && challengerName.trim()) {
      url.searchParams.set('challenger', challengerName.trim().slice(0, 20));
    }
  }
  return url.toString();
}

export function buildWhatsAppShareText(params: {
  rank: RankGrade;
  score: number;
  outcomes: PatientOutcomeEmoji[];
  maxCombo: number;
  highestWave: number;
  challengerName?: string | null;
}): string {
  const formattedScore = params.score.toLocaleString('en-US');
  const recentStrip = params.outcomes.length > 0 ? params.outcomes.slice(-10).join('') : '🟥';
  const shareUrl = buildChallengeUrl(params.challengerName ?? null, params.score);

  return [
    `✨🩺 אח יקר | פנימית (קרדיולוגיה) · ציון: ${params.rank} (${formattedScore} נק׳)`,
    `${recentStrip} | רצף שיא: ${params.maxCombo} 🔥 | שרדתי עד גל ${params.highestWave}`,
    `חושבים שתבדילו בין APB, PVC ומוביץ 2 בלי לקרוא ליגאל? בואו נראה אתכם עוברים אותי 👇`,
    shareUrl,
  ]
    .filter(Boolean)
    .join('\n');
}
