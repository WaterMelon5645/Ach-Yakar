export type CourseId =
  | 'internal_med_1'
  | 'pharmacology_1'
  | 'surgical_1'
  | 'pediatrics_1'
  | 'geriatrics'
  | 'clinical_principles';

export type CourseStatus = 'active' | 'coming_soon';

export type CourseAccent = 'emerald' | 'violet' | 'sky' | 'teal' | 'amber' | 'indigo';

export type MonitorTheme = 'dark' | 'pink';

export type AvatarAccessoryId = 'none' | 'lightning' | 'coffee5' | 'gold_steth' | 'crown';

export type AvatarExpression = 'calm' | 'stressed' | 'hyped' | 'oops' | 'happy';

export interface AvatarConfig {
  skin: number; // 0..5
  hair: number; // 0..10
  hairColor: number; // 0..7
  facial: number; // 0..5
  lipstick: number; // 0..3
  glasses: number; // 0..7
  outfit: number; // 0..11 (incl. 2 Ach Yakar luxury shop outfits!)
  gear: number; // 0..5
  bg: number; // 0..8 (incl. Golden Aura shop bg!)
  accessory: AvatarAccessoryId;
}

export type CosmeticSlot = 'outfit' | 'glasses' | 'gear' | 'bg' | 'accessory';

export interface CosmeticItem {
  id: string;
  slot: CosmeticSlot;
  value: number | AvatarAccessoryId;
  title: string;
  subtitle: string;
  price: number;
  emoji: string;
  rarity: 'classic' | 'rare' | 'gold';
}

export type MedalTier = 'none' | 'bronze' | 'silver' | 'gold';

export interface MedalUnlockEvent {
  medalId: string;
  courseId: CourseId;
  title: string;
  emoji: string;
  tier: Exclude<MedalTier, 'none'>;
  description: string;
}

export interface CourseMetadata {
  id: CourseId;
  title: string;
  shortTitle: string;
  compactMeta: string;
  tagline: string;
  emoji: string;
  status: CourseStatus;
  statusBadge: string;
  accent: CourseAccent;
  subtopicsPreview?: string[];
  hasLeaderboard: boolean;
  leaderboardLabel: string;
}

export type RhythmId =
  | 'NSR'
  | 'SINUS_TACHY'
  | 'SINUS_BRADY'
  | 'SINUS_ARRHYTHMIA'
  | 'SINUS_ARREST'
  | 'APB'
  | 'PVC'
  | 'AFIB'
  | 'AFLUTTER'
  | 'SVT'
  | 'AV_BLOCK_1'
  | 'MOBITZ_1'
  | 'MOBITZ_2'
  | 'AV_BLOCK_3'
  | 'VT'
  | 'VF'
  | 'ASYSTOLE';

export type DifficultyId = 'beginner' | 'advanced' | 'yigal';

export type Pharm1DifficultyId = 'student' | 'ward_nurse' | 'clinical_expert';

export type Pharm1UnitId =
  | 'pk_pd'
  | 'dev_reg'
  | 'ans_chol'
  | 'ans_adren'
  | 'htn'
  | 'chf_diur'
  | 'arrhythmia'
  | 'ihd_lipids';

export type PharmBaseCategoryId = 'acs' | 'hf' | 'arrhythmia' | 'anticoag' | 'safety';

export interface UnitStatEntry {
  correct: number;
  wrong: number;
}

export interface Pharmacology1Stats {
  totalShiftsPlayed: number;
  bestOverallScore: number;
  bestScoreByDifficulty: Record<Pharm1DifficultyId, number>;
  bestStreak: number;
  blitzBestScore: number;
  blitzBestCleared: number;
  safetyHoldsCorrect: number;
  causeEffectCorrect: number;
  pkCalcCorrect: number;
  antidoteBossesWon: number;
  cardioLipidsCorrect: number;
  examSimsCompleted: number;
  bestExamSimScore: number; // 0..100
  practiceTotalAnswered: number;
  practiceTotalCorrect: number;
  practiceBestStreak: number;
  unitStats: Partial<Record<Pharm1UnitId, UnitStatEntry>>;
  questionStats: Record<string, UnitStatEntry>;
}

export interface RhythmStatEntry {
  correct: number;
  wrong: number;
}

export interface CardiologyStats {
  totalShiftsPlayed: number;
  totalPatientsCleared: number;
  totalCorrect: number;
  totalMistakes: number;
  totalDefibShocks: number;
  usedCoffeeWithExcel: boolean;
  cleanWavesCompleted: number;
  achievedRankS: boolean;
  yigalInspectionsWon: number;
  familyCleanClears: number;
  bossesDefeated: number;
  bonusQuizCorrect: number;
  bonusQuizTotal: number;
  bonusSeenIds: string[];
  bonusMissedIds: string[];
  bestStreak: number;
  bestOverallScore: number;
  bestScoreByDifficulty: Record<DifficultyId, number>;
  blitzBestScore: number;
  blitzBestCleared: number;
  rhythmStats: Partial<Record<RhythmId, RhythmStatEntry>>;
  // Cardiology Medications inside Internal Med 1 -> Unit 1
  pharmTotalAnswered: number;
  pharmTotalCorrect: number;
  pharmBestStreak: number;
  pharmCategoryCorrect: Record<PharmBaseCategoryId, number>;
  pharmQuestionStats: Record<string, { correct: number; wrong: number }>;
}

export interface AchYakarProfile {
  playerId: string;
  displayName: string;
  nameChangeUsed: boolean;
  bankCoins: number;
  ownedCosmeticIds: string[];
  avatar: AvatarConfig;
  lastVisitedCourse: CourseId | null;
  lastVisitedLabel: string | null;
  courseBestNormalized: Partial<Record<CourseId, number>>;
  cardiology: CardiologyStats;
  pharmacology1: Pharmacology1Stats;
}

export interface ChallengeInfo {
  challenger: string;
  targetScore: number;
  courseId?: CourseId;
}

export interface LeaderboardEntryV2 {
  id: string;
  courseId: CourseId;
  modeId: string;
  nickname: string;
  playerId: string;
  avatarCode?: string;
  rawScore: number;
  normalizedScore: number; // 0..1000 scale for fair Degree Champions ranking
  metaSummary: string;
  createdAt: number;
  isCurrentUser?: boolean;
}

export interface OverallChampionEntry {
  playerId: string;
  nickname: string;
  avatarCode?: string;
  totalNormalizedScore: number;
  coursesPlayed: number;
  bestByCourse: Partial<Record<CourseId, number>>;
  latestAt: number;
  isCurrentUser?: boolean;
}
