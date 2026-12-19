import { COSMETIC_BY_ID, applyCosmeticToAvatar } from '../data/cosmeticsShop';
import { detectNewlyUnlockedMedals, snapshotMedalTiers } from '../data/medalsRegistry';
import type {
  AchYakarProfile,
  AvatarAccessoryId,
  AvatarConfig,
  CardiologyStats,
  CourseId,
  MedalUnlockEvent,
  Pharm1DifficultyId,
  Pharm1UnitId,
  PharmBaseCategoryId,
  Pharmacology1Stats,
  RhythmId,
} from '../types/platform';

const PROFILE_STORAGE_KEY = 'ach_yakar_profile_v1';
export const PERSONAL_BANK_SHIFT_CAP = 150;

export const DEFAULT_AVATAR: AvatarConfig = {
  skin: 1,
  hair: 0,
  hairColor: 1,
  facial: 0,
  lipstick: 0,
  glasses: 0,
  outfit: 0,
  gear: 0,
  bg: 0,
  accessory: 'none',
};

export const DEFAULT_CARDIOLOGY_STATS: CardiologyStats = {
  totalShiftsPlayed: 0,
  totalPatientsCleared: 0,
  totalCorrect: 0,
  totalMistakes: 0,
  totalDefibShocks: 0,
  usedCoffeeWithExcel: false,
  cleanWavesCompleted: 0,
  achievedRankS: false,
  yigalInspectionsWon: 0,
  familyCleanClears: 0,
  bossesDefeated: 0,
  bonusQuizCorrect: 0,
  bonusQuizTotal: 0,
  bonusSeenIds: [],
  bonusMissedIds: [],
  bestStreak: 0,
  bestOverallScore: 0,
  bestScoreByDifficulty: { beginner: 0, advanced: 0, yigal: 0 },
  blitzBestScore: 0,
  blitzBestCleared: 0,
  rhythmStats: {},
  pharmTotalAnswered: 0,
  pharmTotalCorrect: 0,
  pharmBestStreak: 0,
  pharmCategoryCorrect: {
    acs: 0,
    hf: 0,
    arrhythmia: 0,
    anticoag: 0,
    safety: 0,
  },
  pharmQuestionStats: {},
};

export const DEFAULT_PHARM1_STATS: Pharmacology1Stats = {
  totalShiftsPlayed: 0,
  bestOverallScore: 0,
  bestScoreByDifficulty: { student: 0, ward_nurse: 0, clinical_expert: 0 },
  bestStreak: 0,
  blitzBestScore: 0,
  blitzBestCleared: 0,
  safetyHoldsCorrect: 0,
  causeEffectCorrect: 0,
  pkCalcCorrect: 0,
  antidoteBossesWon: 0,
  cardioLipidsCorrect: 0,
  examSimsCompleted: 0,
  bestExamSimScore: 0,
  practiceTotalAnswered: 0,
  practiceTotalCorrect: 0,
  practiceBestStreak: 0,
  unitStats: {},
  questionStats: {},
};

export interface AchievementDefinition {
  id: Exclude<AvatarAccessoryId, 'none'>;
  emoji: string;
  title: string;
  requirement: string;
  isUnlocked: (profile: AchYakarProfile) => boolean;
  progressText: (profile: AchYakarProfile) => string;
}

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: 'lightning',
    emoji: '⚡',
    title: 'תג ברק לחלוק',
    requirement: 'בצע 3 שוקים מוצלחים (VF / VT)',
    isUnlocked: (p) => p.cardiology.totalDefibShocks >= 3,
    progressText: (p) => `${Math.min(3, p.cardiology.totalDefibShocks)}/3 שוקים`,
  },
  {
    id: 'coffee5',
    emoji: '☕',
    title: 'כוס קפה בניין 5',
    requirement: 'הפעל קפה ואקסל מהמכונה במקביל',
    isUnlocked: (p) => p.cardiology.usedCoffeeWithExcel,
    progressText: (p) => (p.cardiology.usedCoffeeWithExcel ? 'הושלם!' : '0/1 שילוב'),
  },
  {
    id: 'gold_steth',
    emoji: '🩺',
    title: 'סטטוסקופ מוזהב',
    requirement: 'סיים גל נקי, השג ציון S או רכוש בחנות הדמות',
    isUnlocked: (p) =>
      p.cardiology.cleanWavesCompleted >= 1 ||
      p.cardiology.achievedRankS ||
      p.ownedCosmeticIds.includes('acc_gold_steth_shop'),
    progressText: (p) =>
      p.cardiology.cleanWavesCompleted >= 1 ||
      p.cardiology.achievedRankS ||
      p.ownedCosmeticIds.includes('acc_gold_steth_shop')
        ? 'נפתח!'
        : 'גל נקי / ציון S / חנות',
  },
  {
    id: 'crown',
    emoji: '👑',
    title: 'כתר אלוף המחלקה',
    requirement: 'השלם ביקורת ד״ר יגאל (3/3) או רצף 12+',
    isUnlocked: (p) => p.cardiology.yigalInspectionsWon >= 1 || p.cardiology.bestStreak >= 12,
    progressText: (p) =>
      p.cardiology.yigalInspectionsWon >= 1 || p.cardiology.bestStreak >= 12
        ? 'הושלם!'
        : `רצף שיא: ${p.cardiology.bestStreak}/12`,
  },
];

const VALID_ACCESSORIES: AvatarAccessoryId[] = [
  'none',
  'lightning',
  'coffee5',
  'gold_steth',
  'crown',
];

function clampIdx(n: number, max: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(max, Math.round(n)));
}

function generatePlayerId(): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const time = Date.now().toString(36).slice(-6);
  return `ay_${time}${rand}`;
}

/** Starter-safe randomizer so Onboarding never equips unowned paid shop cosmetics */
export function createRandomAvatar(unlockedAccessories: AvatarAccessoryId[] = ['none']): AvatarConfig {
  const starterOutfits = [0, 1, 2, 5, 7, 8, 9];
  const starterGlasses = [0, 1, 2, 5];
  const starterGear = [0, 1, 2, 5];
  const starterBg = [0, 1, 2, 7];
  const pickAcc = unlockedAccessories[Math.floor(Math.random() * unlockedAccessories.length)] ?? 'none';

  return {
    skin: Math.floor(Math.random() * 6),
    hair: Math.floor(Math.random() * 11),
    hairColor: Math.floor(Math.random() * 8),
    facial: Math.random() < 0.45 ? 0 : Math.floor(Math.random() * 6),
    lipstick: Math.random() < 0.65 ? 0 : Math.floor(Math.random() * 4),
    glasses: Math.random() < 0.45 ? 0 : starterGlasses[Math.floor(Math.random() * starterGlasses.length)],
    outfit: starterOutfits[Math.floor(Math.random() * starterOutfits.length)],
    gear: starterGear[Math.floor(Math.random() * starterGear.length)],
    bg: starterBg[Math.floor(Math.random() * starterBg.length)],
    accessory: pickAcc,
  };
}

/**
 * Compact Firestore-safe v3 avatar encoding (~28 chars max, well under 64-char limit).
 * Format: "v3:<skin>-<hair>-<hairColor>-<facial>-<lipstick>-<glasses>-<outfit>-<gear>-<bg>-<accessory>"
 * Base-36 single digits support up to 36 presets per slot seamlessly!
 */
export function encodeAvatarCode(cfg: AvatarConfig): string {
  const acc = VALID_ACCESSORIES.includes(cfg.accessory) ? cfg.accessory : 'none';
  const parts = [
    clampIdx(cfg.skin, 5).toString(36),
    clampIdx(cfg.hair, 10).toString(36),
    clampIdx(cfg.hairColor, 7).toString(36),
    clampIdx(cfg.facial, 5).toString(36),
    clampIdx(cfg.lipstick, 3).toString(36),
    clampIdx(cfg.glasses, 7).toString(36),
    clampIdx(cfg.outfit, 11).toString(36),
    clampIdx(cfg.gear, 5).toString(36),
    clampIdx(cfg.bg, 8).toString(36),
    acc,
  ];
  return `v3:${parts.join('-')}`;
}

export function decodeAvatarCode(code?: string | null): AvatarConfig | null {
  if (!code || typeof code !== 'string') return null;

  const m = code.match(
    /^v[23]:([0-9a-z])-([0-9a-z])-([0-9a-z])-([0-9a-z])-([0-9a-z])-([0-9a-z])-([0-9a-z])-([0-9a-z])-([0-9a-z])-(none|lightning|coffee5|gold_steth|crown)$/
  );
  if (m) {
    return {
      skin: clampIdx(parseInt(m[1], 36), 5),
      hair: clampIdx(parseInt(m[2], 36), 10),
      hairColor: clampIdx(parseInt(m[3], 36), 7),
      facial: clampIdx(parseInt(m[4], 36), 5),
      lipstick: clampIdx(parseInt(m[5], 36), 3),
      glasses: clampIdx(parseInt(m[6], 36), 7),
      outfit: clampIdx(parseInt(m[7], 36), 11),
      gear: clampIdx(parseInt(m[8], 36), 5),
      bg: clampIdx(parseInt(m[9], 36), 8),
      accessory: m[10] as AvatarAccessoryId,
    };
  }
  return null;
}

function normalizeAvatar(raw: Record<string, unknown> | undefined): AvatarConfig {
  if (!raw) return { ...DEFAULT_AVATAR };
  return {
    skin: clampIdx(Number(raw.skin ?? 1), 5),
    hair: clampIdx(Number(raw.hair ?? 0), 10),
    hairColor: clampIdx(Number(raw.hairColor ?? 1), 7),
    facial: clampIdx(Number(raw.facial ?? 0), 5),
    lipstick: clampIdx(Number(raw.lipstick ?? 0), 3),
    glasses: clampIdx(Number(raw.glasses ?? 0), 7),
    outfit: clampIdx(Number(raw.outfit ?? 0), 11),
    gear: clampIdx(Number(raw.gear ?? 0), 5),
    bg: clampIdx(Number(raw.bg ?? 0), 8),
    accessory: VALID_ACCESSORIES.includes(raw.accessory as AvatarAccessoryId)
      ? (raw.accessory as AvatarAccessoryId)
      : 'none',
  };
}

function createFreshProfile(): AchYakarProfile {
  return {
    playerId: generatePlayerId(),
    displayName: '',
    nameChangeUsed: false,
    bankCoins: 0,
    ownedCosmeticIds: [],
    avatar: { ...DEFAULT_AVATAR },
    lastVisitedCourse: null,
    lastVisitedLabel: null,
    courseBestNormalized: {},
    cardiology: {
      ...DEFAULT_CARDIOLOGY_STATS,
      bestScoreByDifficulty: { beginner: 0, advanced: 0, yigal: 0 },
      rhythmStats: {},
      pharmCategoryCorrect: { ...DEFAULT_CARDIOLOGY_STATS.pharmCategoryCorrect },
      pharmQuestionStats: {},
    },
    pharmacology1: {
      ...DEFAULT_PHARM1_STATS,
      bestScoreByDifficulty: { student: 0, ward_nurse: 0, clinical_expert: 0 },
      unitStats: {},
      questionStats: {},
    },
  };
}

export function loadPlayerProfile(): AchYakarProfile {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) {
      const fresh = createFreshProfile();
      savePlayerProfile(fresh);
      return fresh;
    }

    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const c = (parsed.cardiology ?? {}) as Partial<CardiologyStats>;
    const p1 = (parsed.pharmacology1 ?? {}) as Partial<Pharmacology1Stats>;
    const bestByDiff = (c.bestScoreByDifficulty ?? {}) as Partial<
      Record<'beginner' | 'advanced' | 'yigal', number>
    >;
    const p1BestByDiff = (p1.bestScoreByDifficulty ?? {}) as Partial<
      Record<Pharm1DifficultyId, number>
    >;
    const pharmCat = (c.pharmCategoryCorrect ?? {}) as Partial<Record<PharmBaseCategoryId, number>>;

    return {
      playerId:
        typeof parsed.playerId === 'string' && parsed.playerId.length >= 6
          ? parsed.playerId
          : generatePlayerId(),
      displayName: typeof parsed.displayName === 'string' ? parsed.displayName.slice(0, 16) : '',
      nameChangeUsed: Boolean(parsed.nameChangeUsed),
      bankCoins: Math.max(0, Math.floor(Number(parsed.bankCoins ?? 0) || 0)),
      ownedCosmeticIds: Array.isArray(parsed.ownedCosmeticIds)
        ? parsed.ownedCosmeticIds.map(String)
        : [],
      avatar: normalizeAvatar(parsed.avatar as Record<string, unknown> | undefined),
      lastVisitedCourse:
        typeof parsed.lastVisitedCourse === 'string'
          ? (parsed.lastVisitedCourse as CourseId)
          : null,
      lastVisitedLabel:
        typeof parsed.lastVisitedLabel === 'string' ? parsed.lastVisitedLabel.slice(0, 40) : null,
      courseBestNormalized:
        parsed.courseBestNormalized && typeof parsed.courseBestNormalized === 'object'
          ? (parsed.courseBestNormalized as Partial<Record<CourseId, number>>)
          : {},
      cardiology: {
        totalShiftsPlayed: Number(c.totalShiftsPlayed ?? 0),
        totalPatientsCleared: Number(c.totalPatientsCleared ?? 0),
        totalCorrect: Number(c.totalCorrect ?? 0),
        totalMistakes: Number(c.totalMistakes ?? 0),
        totalDefibShocks: Number(c.totalDefibShocks ?? 0),
        usedCoffeeWithExcel: Boolean(c.usedCoffeeWithExcel),
        cleanWavesCompleted: Number(c.cleanWavesCompleted ?? 0),
        achievedRankS: Boolean(c.achievedRankS),
        yigalInspectionsWon: Number(c.yigalInspectionsWon ?? 0),
        familyCleanClears: Number(c.familyCleanClears ?? 0),
        bossesDefeated: Number(c.bossesDefeated ?? 0),
        bonusQuizCorrect: Number(c.bonusQuizCorrect ?? 0),
        bonusQuizTotal: Number(c.bonusQuizTotal ?? 0),
        bonusSeenIds: Array.isArray(c.bonusSeenIds) ? c.bonusSeenIds.map(String) : [],
        bonusMissedIds: Array.isArray(c.bonusMissedIds) ? c.bonusMissedIds.map(String) : [],
        bestStreak: Number(c.bestStreak ?? 0),
        bestOverallScore: Number(c.bestOverallScore ?? 0),
        bestScoreByDifficulty: {
          beginner: Number(bestByDiff.beginner ?? 0),
          advanced: Number(bestByDiff.advanced ?? 0),
          yigal: Number(bestByDiff.yigal ?? 0),
        },
        blitzBestScore: Math.max(0, Math.floor(Number(c.blitzBestScore ?? 0) || 0)),
        blitzBestCleared: Math.max(0, Math.floor(Number(c.blitzBestCleared ?? 0) || 0)),
        rhythmStats: c.rhythmStats && typeof c.rhythmStats === 'object' ? c.rhythmStats : {},
        pharmTotalAnswered: Number(c.pharmTotalAnswered ?? 0),
        pharmTotalCorrect: Number(c.pharmTotalCorrect ?? 0),
        pharmBestStreak: Number(c.pharmBestStreak ?? 0),
        pharmCategoryCorrect: {
          acs: Number(pharmCat.acs ?? 0),
          hf: Number(pharmCat.hf ?? 0),
          arrhythmia: Number(pharmCat.arrhythmia ?? 0),
          anticoag: Number(pharmCat.anticoag ?? 0),
          safety: Number(pharmCat.safety ?? 0),
        },
        pharmQuestionStats:
          c.pharmQuestionStats && typeof c.pharmQuestionStats === 'object'
            ? c.pharmQuestionStats
            : {},
      },
      pharmacology1: {
        totalShiftsPlayed: Number(p1.totalShiftsPlayed ?? 0),
        bestOverallScore: Number(p1.bestOverallScore ?? 0),
        bestScoreByDifficulty: {
          student: Number(p1BestByDiff.student ?? 0),
          ward_nurse: Number(p1BestByDiff.ward_nurse ?? 0),
          clinical_expert: Number(p1BestByDiff.clinical_expert ?? 0),
        },
        bestStreak: Number(p1.bestStreak ?? 0),
        blitzBestScore: Math.max(0, Math.floor(Number(p1.blitzBestScore ?? 0) || 0)),
        blitzBestCleared: Math.max(0, Math.floor(Number(p1.blitzBestCleared ?? 0) || 0)),
        safetyHoldsCorrect: Number(p1.safetyHoldsCorrect ?? 0),
        causeEffectCorrect: Number(p1.causeEffectCorrect ?? 0),
        pkCalcCorrect: Number(p1.pkCalcCorrect ?? 0),
        antidoteBossesWon: Number(p1.antidoteBossesWon ?? 0),
        cardioLipidsCorrect: Number(p1.cardioLipidsCorrect ?? 0),
        examSimsCompleted: Number(p1.examSimsCompleted ?? 0),
        bestExamSimScore: Math.max(0, Math.min(100, Math.round(Number(p1.bestExamSimScore ?? 0) || 0))),
        practiceTotalAnswered: Number(p1.practiceTotalAnswered ?? 0),
        practiceTotalCorrect: Number(p1.practiceTotalCorrect ?? 0),
        practiceBestStreak: Number(p1.practiceBestStreak ?? 0),
        unitStats: p1.unitStats && typeof p1.unitStats === 'object' ? p1.unitStats : {},
        questionStats:
          p1.questionStats && typeof p1.questionStats === 'object' ? p1.questionStats : {},
      },
    };
  } catch {
    return createFreshProfile();
  }
}

export function savePlayerProfile(profile: AchYakarProfile): void {
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota restrictions
  }
}

export function depositBankCoins(amount: number): AchYakarProfile {
  const safeAdd = Math.max(0, Math.round(amount));
  const profile = loadPlayerProfile();
  if (safeAdd > 0) {
    profile.bankCoins = Math.min(999999, profile.bankCoins + safeAdd);
    savePlayerProfile(profile);
  }
  return profile;
}

export function purchaseCosmeticItem(itemId: string): {
  success: boolean;
  reason?: 'not_found' | 'already_owned' | 'insufficient_coins';
  profile: AchYakarProfile;
} {
  const profile = loadPlayerProfile();
  const item = COSMETIC_BY_ID.get(itemId);
  if (!item) return { success: false, reason: 'not_found', profile };
  if (profile.ownedCosmeticIds.includes(item.id)) {
    return { success: false, reason: 'already_owned', profile };
  }
  if (profile.bankCoins < item.price) {
    return { success: false, reason: 'insufficient_coins', profile };
  }
  profile.bankCoins -= item.price;
  profile.ownedCosmeticIds = [...profile.ownedCosmeticIds, item.id];
  profile.avatar = applyCosmeticToAvatar(profile.avatar, item);
  savePlayerProfile(profile);
  return { success: true, profile };
}

export function recordLastVisited(courseId: CourseId, label: string): AchYakarProfile {
  const profile = loadPlayerProfile();
  profile.lastVisitedCourse = courseId;
  profile.lastVisitedLabel = label;
  savePlayerProfile(profile);
  return profile;
}

export function updatePlayerProfile(updater: (profile: AchYakarProfile) => void): {
  profile: AchYakarProfile;
  newlyUnlocked: AchievementDefinition[];
  newlyUnlockedMedals: MedalUnlockEvent[];
} {
  const profile = loadPlayerProfile();
  const prevUnlocked = new Set(
    ACHIEVEMENTS.filter((a) => a.isUnlocked(profile)).map((a) => a.id)
  );
  const prevMedals = snapshotMedalTiers(profile);

  updater(profile);
  savePlayerProfile(profile);

  const newlyUnlocked = ACHIEVEMENTS.filter(
    (a) => a.isUnlocked(profile) && !prevUnlocked.has(a.id)
  );
  const newlyUnlockedMedals = detectNewlyUnlockedMedals(prevMedals, profile);

  return { profile, newlyUnlocked, newlyUnlockedMedals };
}

/** Fair 0..1000 score normalizer per course for the cross-course "אלופי התואר" podium */
export function normalizeCourseScore(courseId: CourseId, rawScore: number): number {
  const safe = Math.max(0, rawScore);
  if (safe === 0) return 0;
  // Smooth diminishing-returns curve tuned per course so ~15,000 in ECG ≈ 900/1000
  const referenceCap: Record<CourseId, number> = {
    internal_med_1: 18000,
    pharmacology_1: 10000,
    surgical_1: 10000,
    pediatrics_1: 10000,
    geriatrics: 10000,
    clinical_principles: 10000,
  };
  const cap = referenceCap[courseId] ?? 10000;
  const ratio = Math.min(1, safe / cap);
  // Slightly curved so early meaningful scores feel rewarding while top masters push toward 1000
  return Math.min(1000, Math.max(1, Math.round(Math.pow(ratio, 0.82) * 1000)));
}

export function recordBlitzResult(
  score: number,
  cleared: number
): { profile: AchYakarProfile; isNewBest: boolean; bankBonus: number } {
  const safeScore = Math.max(0, Math.round(score));
  const safeCleared = Math.max(0, Math.round(cleared));
  const bankBonus = Math.min(35, safeCleared * 2);
  const profile = loadPlayerProfile();
  const isNewBest = safeScore > 0 && safeScore > profile.cardiology.blitzBestScore;
  if (isNewBest) {
    profile.cardiology.blitzBestScore = safeScore;
  }
  if (safeCleared > profile.cardiology.blitzBestCleared) {
    profile.cardiology.blitzBestCleared = safeCleared;
  }
  if (bankBonus > 0) {
    profile.bankCoins = Math.min(999999, profile.bankCoins + bankBonus);
  }
  savePlayerProfile(profile);
  return { profile, isNewBest, bankBonus };
}

export function recordRhythmAttempt(rhythmId: RhythmId, isCorrect: boolean) {
  return updatePlayerProfile((p) => {
    const curr = p.cardiology.rhythmStats[rhythmId] ?? { correct: 0, wrong: 0 };
    if (isCorrect) {
      curr.correct += 1;
      p.cardiology.totalCorrect += 1;
      p.cardiology.totalPatientsCleared += 1;
    } else {
      curr.wrong += 1;
      p.cardiology.totalMistakes += 1;
    }
    p.cardiology.rhythmStats[rhythmId] = curr;
  });
}

export function recordCardioPharmAttempt(params: {
  questionId: string;
  category: PharmBaseCategoryId;
  isCorrect: boolean;
  currentStreak: number;
}) {
  return updatePlayerProfile((p) => {
    p.cardiology.pharmTotalAnswered += 1;
    const qEntry = p.cardiology.pharmQuestionStats[params.questionId] ?? {
      correct: 0,
      wrong: 0,
    };
    if (params.isCorrect) {
      p.cardiology.pharmTotalCorrect += 1;
      p.cardiology.pharmCategoryCorrect[params.category] =
        (p.cardiology.pharmCategoryCorrect[params.category] ?? 0) + 1;
      if (params.currentStreak > p.cardiology.pharmBestStreak) {
        p.cardiology.pharmBestStreak = params.currentStreak;
      }
      qEntry.correct += 1;
    } else {
      qEntry.wrong += 1;
    }
    p.cardiology.pharmQuestionStats[params.questionId] = qEntry;
  });
}

export function recordBonusQuizAttempt(
  questionId: string,
  isCorrect: boolean,
  totalBankSize: number
) {
  return updatePlayerProfile((p) => {
    p.cardiology.bonusQuizTotal += 1;
    if (!p.cardiology.bonusSeenIds.includes(questionId)) {
      p.cardiology.bonusSeenIds = [...p.cardiology.bonusSeenIds, questionId];
    }
    if (p.cardiology.bonusSeenIds.length >= totalBankSize) {
      p.cardiology.bonusSeenIds = [];
    }
    if (isCorrect) {
      p.cardiology.bonusQuizCorrect += 1;
      p.cardiology.bonusMissedIds = p.cardiology.bonusMissedIds.filter((id) => id !== questionId);
    } else if (!p.cardiology.bonusMissedIds.includes(questionId)) {
      p.cardiology.bonusMissedIds = [...p.cardiology.bonusMissedIds, questionId];
    }
  });
}

export function recordBossDefeated() {
  return updatePlayerProfile((p) => {
    p.cardiology.bossesDefeated += 1;
  });
}

export interface CareerSummary {
  totalPatientsCleared: number;
  accuracyPct: number | null;
  strongestRhythm: RhythmId | null;
  weakestRhythm: RhythmId | null;
  familyAccuracy: {
    sinus: number | null;
    svt: number | null;
    avBlocks: number | null;
    ventricular: number | null;
  };
}

function calcGroupAcc(stats: CardiologyStats, ids: RhythmId[]): number | null {
  let c = 0;
  let w = 0;
  for (const id of ids) {
    c += stats.rhythmStats[id]?.correct ?? 0;
    w += stats.rhythmStats[id]?.wrong ?? 0;
  }
  return c + w > 0 ? Math.round((c / (c + w)) * 100) : null;
}

export function getCardiologySummary(stats: CardiologyStats): CareerSummary {
  const totalAttempts = stats.totalCorrect + stats.totalMistakes;
  const accuracyPct =
    totalAttempts > 0 ? Math.round((stats.totalCorrect / totalAttempts) * 100) : null;

  let strongest: { id: RhythmId; score: number } | null = null;
  let weakest: { id: RhythmId; score: number } | null = null;

  (Object.keys(stats.rhythmStats) as RhythmId[]).forEach((id) => {
    const entry = stats.rhythmStats[id];
    if (!entry) return;
    const total = entry.correct + entry.wrong;
    if (total === 0) return;

    const acc = entry.correct / total;
    const errRate = entry.wrong / total;

    if (entry.correct > 0) {
      const strengthScore = acc * 100 + Math.min(entry.correct, 10) * 1.5;
      if (!strongest || strengthScore > strongest.score) {
        strongest = { id, score: strengthScore };
      }
    }

    if (entry.wrong > 0) {
      const weakScore = errRate * 100 + Math.min(entry.wrong, 10) * 2.5;
      if (!weakest || weakScore > weakest.score) {
        weakest = { id, score: weakScore };
      }
    }
  });

  return {
    totalPatientsCleared: stats.totalPatientsCleared,
    accuracyPct,
    strongestRhythm: strongest ? (strongest as { id: RhythmId }).id : null,
    weakestRhythm: weakest ? (weakest as { id: RhythmId }).id : null,
    familyAccuracy: {
      sinus: calcGroupAcc(stats, [
        'NSR',
        'SINUS_TACHY',
        'SINUS_BRADY',
        'SINUS_ARRHYTHMIA',
        'SINUS_ARREST',
        'APB',
      ]),
      svt: calcGroupAcc(stats, ['AFIB', 'AFLUTTER', 'SVT']),
      avBlocks: calcGroupAcc(stats, ['AV_BLOCK_1', 'MOBITZ_1', 'MOBITZ_2', 'AV_BLOCK_3']),
      ventricular: calcGroupAcc(stats, ['PVC', 'VT', 'VF', 'ASYSTOLE']),
    },
  };
}

export function getWeakRhythms(
  stats: CardiologyStats
): { id: RhythmId; errorRatePct: number; wrong: number }[] {
  const items: { id: RhythmId; errorRatePct: number; wrong: number; weight: number }[] = [];

  (Object.keys(stats.rhythmStats) as RhythmId[]).forEach((id) => {
    const entry = stats.rhythmStats[id];
    if (!entry || entry.wrong <= 0) return;
    const total = entry.correct + entry.wrong;
    const errRate = entry.wrong / Math.max(1, total);
    items.push({
      id,
      errorRatePct: Math.round(errRate * 100),
      wrong: entry.wrong,
      weight: errRate * 100 + Math.min(entry.wrong, 8) * 3,
    });
  });

  items.sort((a, b) => b.weight - a.weight);
  return items.slice(0, 6).map(({ id, errorRatePct, wrong }) => ({ id, errorRatePct, wrong }));
}

export function getWeakCardioPharmQuestionIds(stats: CardiologyStats): string[] {
  const items: { id: string; weight: number }[] = [];
  for (const [id, entry] of Object.entries(stats.pharmQuestionStats)) {
    if (!entry || entry.wrong <= 0 || entry.correct >= entry.wrong * 2) continue;
    const total = entry.correct + entry.wrong;
    const errRate = entry.wrong / Math.max(1, total);
    items.push({ id, weight: errRate * 100 + Math.min(entry.wrong, 8) * 4 });
  }
  items.sort((a, b) => b.weight - a.weight);
  return items.map((x) => x.id);
}

// =========================================================================
// Course #2: Pharmacology 1 stat & progression helpers
// =========================================================================

export function recordPharm1PracticeAttempt(params: {
  questionId: string;
  unitId: Pharm1UnitId;
  isCorrect: boolean;
  currentStreak: number;
  isPkCalc?: boolean;
}) {
  return updatePlayerProfile((p) => {
    const s = p.pharmacology1;
    s.practiceTotalAnswered += 1;
    const uEntry = s.unitStats[params.unitId] ?? { correct: 0, wrong: 0 };
    const qEntry = s.questionStats[params.questionId] ?? { correct: 0, wrong: 0 };
    if (params.isCorrect) {
      s.practiceTotalCorrect += 1;
      uEntry.correct += 1;
      qEntry.correct += 1;
      if (params.currentStreak > s.practiceBestStreak) {
        s.practiceBestStreak = params.currentStreak;
      }
      if (params.isPkCalc) s.pkCalcCorrect += 1;
    } else {
      uEntry.wrong += 1;
      qEntry.wrong += 1;
    }
    s.unitStats[params.unitId] = uEntry;
    s.questionStats[params.questionId] = qEntry;
  });
}

export function recordPharm1MedRoomStep(params: {
  caseId: string;
  unitId: Pharm1UnitId;
  roundKind: 'cause_effect' | 'order_safety' | 'drawer_pick' | 'pk_calc' | 'antidote_sos';
  wasHoldOrder?: boolean;
  isCorrect: boolean;
  currentStreak: number;
}) {
  return updatePlayerProfile((p) => {
    const s = p.pharmacology1;
    const qEntry = s.questionStats[params.caseId] ?? { correct: 0, wrong: 0 };
    const uEntry = s.unitStats[params.unitId] ?? { correct: 0, wrong: 0 };
    if (params.isCorrect) {
      qEntry.correct += 1;
      uEntry.correct += 1;
      if (params.currentStreak > s.bestStreak) s.bestStreak = params.currentStreak;
      if (params.roundKind === 'order_safety' && params.wasHoldOrder) s.safetyHoldsCorrect += 1;
      if (
        params.roundKind === 'cause_effect' &&
        params.unitId !== 'ans_chol' &&
        params.unitId !== 'ans_adren'
      ) {
        s.causeEffectCorrect += 1;
      }
      if (params.roundKind === 'pk_calc') s.pkCalcCorrect += 1;
      if (params.roundKind === 'antidote_sos') s.antidoteBossesWon += 1;
      if (
        params.unitId === 'htn' ||
        params.unitId === 'chf_diur' ||
        params.unitId === 'arrhythmia' ||
        params.unitId === 'ihd_lipids'
      ) {
        s.cardioLipidsCorrect += 1;
      }
    } else {
      qEntry.wrong += 1;
      uEntry.wrong += 1;
    }
    s.unitStats[params.unitId] = uEntry;
    s.questionStats[params.caseId] = qEntry;
  });
}

export function recordPharm1ShiftComplete(params: {
  difficulty: Pharm1DifficultyId;
  score: number;
  maxStreak: number;
  coinsEarned: number;
}) {
  const safeScore = Math.max(0, Math.round(params.score));
  const bankBonus = Math.min(PERSONAL_BANK_SHIFT_CAP, Math.max(0, Math.round(params.coinsEarned)));
  const before = loadPlayerProfile().pharmacology1;
  const prevBestOverall = before.bestOverallScore;
  const prevBestDiff = before.bestScoreByDifficulty[params.difficulty] ?? 0;
  const isNewPB = safeScore > 0 && (safeScore > prevBestOverall || safeScore > prevBestDiff);

  const res = updatePlayerProfile((p) => {
    const s = p.pharmacology1;
    s.totalShiftsPlayed += 1;
    if (params.maxStreak > s.bestStreak) s.bestStreak = params.maxStreak;
    if (safeScore > s.bestOverallScore) s.bestOverallScore = safeScore;
    if (safeScore > (s.bestScoreByDifficulty[params.difficulty] ?? 0)) {
      s.bestScoreByDifficulty[params.difficulty] = safeScore;
    }
    const norm = normalizeCourseScore('pharmacology_1', safeScore);
    if (norm > (p.courseBestNormalized.pharmacology_1 ?? 0)) {
      p.courseBestNormalized.pharmacology_1 = norm;
    }
    if (bankBonus > 0) {
      p.bankCoins = Math.min(999999, p.bankCoins + bankBonus);
    }
  });

  return {
    ...res,
    isNewPB,
    previousBestScore: Math.max(prevBestOverall, prevBestDiff),
    bankBonus,
  };
}

export function recordPharm1BlitzResult(score: number, cleared: number) {
  const safeScore = Math.max(0, Math.round(score));
  const safeCleared = Math.max(0, Math.round(cleared));
  const bankBonus = Math.min(40, safeCleared * 2);
  const before = loadPlayerProfile().pharmacology1.blitzBestScore;
  const isNewBest = safeScore > 0 && safeScore > before;

  const res = updatePlayerProfile((p) => {
    if (isNewBest) p.pharmacology1.blitzBestScore = safeScore;
    if (safeCleared > p.pharmacology1.blitzBestCleared) {
      p.pharmacology1.blitzBestCleared = safeCleared;
    }
    if (bankBonus > 0) {
      p.bankCoins = Math.min(999999, p.bankCoins + bankBonus);
    }
  });

  return { profile: res.profile, isNewBest, bankBonus, newlyUnlockedMedals: res.newlyUnlockedMedals };
}

export function recordPharm1ExamSimulation(gradePct: number, answeredCount = 50) {
  const safeGrade = Math.max(0, Math.min(100, Math.round(gradePct)));
  const bankBonus =
    answeredCount < 20
      ? 0
      : safeGrade >= 60
        ? Math.min(80, Math.round(safeGrade * 0.7))
        : 15;
  const res = updatePlayerProfile((p) => {
    p.pharmacology1.examSimsCompleted += 1;
    if (safeGrade > p.pharmacology1.bestExamSimScore) {
      p.pharmacology1.bestExamSimScore = safeGrade;
    }
    if (bankBonus > 0) {
      p.bankCoins = Math.min(999999, p.bankCoins + bankBonus);
    }
  });
  return { ...res, bankBonus };
}

export function recordPharm1ExamSimulationBatch(params: {
  attempts: {
    questionId: string;
    unitId: Pharm1UnitId;
    isCorrect: boolean;
    isPkCalc?: boolean;
  }[];
  gradePct: number;
  answeredCount: number;
}) {
  const safeGrade = Math.max(0, Math.min(100, Math.round(params.gradePct)));
  const bankBonus =
    params.answeredCount < 20
      ? 0
      : safeGrade >= 60
        ? Math.min(80, Math.round(safeGrade * 0.7))
        : 15;

  const res = updatePlayerProfile((p) => {
    const s = p.pharmacology1;
    for (const att of params.attempts) {
      s.practiceTotalAnswered += 1;
      const uEntry = s.unitStats[att.unitId] ?? { correct: 0, wrong: 0 };
      const qEntry = s.questionStats[att.questionId] ?? { correct: 0, wrong: 0 };
      if (att.isCorrect) {
        s.practiceTotalCorrect += 1;
        uEntry.correct += 1;
        qEntry.correct += 1;
        if (att.isPkCalc) s.pkCalcCorrect += 1;
      } else {
        uEntry.wrong += 1;
        qEntry.wrong += 1;
      }
      s.unitStats[att.unitId] = uEntry;
      s.questionStats[att.questionId] = qEntry;
    }
    s.examSimsCompleted += 1;
    if (safeGrade > s.bestExamSimScore) {
      s.bestExamSimScore = safeGrade;
    }
    if (bankBonus > 0) {
      p.bankCoins = Math.min(999999, p.bankCoins + bankBonus);
    }
  });

  return { ...res, bankBonus };
}

export function getWeakPharm1QuestionIds(stats: Pharmacology1Stats): string[] {
  const items: { id: string; weight: number }[] = [];
  for (const [id, entry] of Object.entries(stats.questionStats)) {
    if (!entry || entry.wrong <= 0 || entry.correct >= entry.wrong * 2) continue;
    const total = entry.correct + entry.wrong;
    const errRate = entry.wrong / Math.max(1, total);
    items.push({ id, weight: errRate * 100 + Math.min(entry.wrong, 8) * 4 });
  }
  items.sort((a, b) => b.weight - a.weight);
  return items.map((x) => x.id);
}
