import type {
  AchYakarProfile,
  AvatarAccessoryId,
  AvatarConfig,
  AvatarExpression,
  CardiologyStats,
  ChallengeInfo,
  DifficultyId,
  MedalTier,
  MedalUnlockEvent,
  MonitorTheme,
  PharmBaseCategoryId,
  RhythmId,
  RhythmStatEntry,
} from '../../../../../core/types/platform';

export type {
  AchYakarProfile,
  AchYakarProfile as PlayerProfile,
  AvatarAccessoryId,
  AvatarConfig,
  AvatarExpression,
  CardiologyStats,
  CardiologyStats as PlayerStats,
  ChallengeInfo,
  DifficultyId,
  MedalTier,
  MedalUnlockEvent,
  MonitorTheme,
  PharmBaseCategoryId,
  RhythmId,
  RhythmStatEntry,
};

export type PracticeCategoryId =
  | 'all'
  | 'weaknesses'
  | 'sinus'
  | 'premature'
  | 'supraventricular'
  | 'av_blocks'
  | 'ventricular_sos';

export type PharmCategoryId =
  | 'all'
  | 'mistakes'
  | 'acs'
  | 'hf'
  | 'arrhythmia'
  | 'anticoag'
  | 'safety';

export interface PharmVital {
  label: string;
  value: string;
  alert?: boolean;
}

export interface PharmOption {
  id: string;
  title: string;
  subtitle: string;
}

export interface PharmQuestion {
  id: string;
  category: PharmBaseCategoryId;
  categoryLabel: string;
  vignette: string;
  vitals: PharmVital[];
  options: [PharmOption, PharmOption, PharmOption, PharmOption];
  correctOptionId: string;
  shortSummary: string;
  mechanism: string;
  clinicalLogic: string;
  nursingFocus: string;
}

export type UrgencyTier = 'slow' | 'medium' | 'fast' | 'critical';
export type AvatarMood = 'calm' | 'sweaty' | 'dizzy' | 'chest_pain' | 'arrest';

export type ConsumableItemId =
  | 'coffee_b10'
  | 'coffee_b5'
  | 'excel'
  | 'shift_nurse'
  | 'yigal'
  | 'pocket_note'
  | 'senior_backup'
  | 'clinical_freeze'
  | 'close_doors';

export type PassiveUpgradeId = 'passive_littmann' | 'passive_hoka' | 'passive_defib';
export type ShopItemId = ConsumableItemId | PassiveUpgradeId;

export type BossType = 'storm' | 'mci' | 'yigal_rounds';

export interface ActiveBossState {
  type: BossType;
  wave: number;
  title: string;
  subtitle: string;
  step: number;
  totalSteps: number;
  stormQueue?: RhythmId[];
  mciRemainingSpawns?: number;
}

export interface MidtermBonusQuestion {
  id: string;
  question: string;
  correctAnswer: string;
  distractors: [string, string, string];
  explanation: string;
}

export type CardioScreen =
  | 'lobby'
  | 'playing'
  | 'practice'
  | 'pharmacology'
  | 'blitz'
  | 'flashcards'
  | 'gameover';

export type RankGrade = 'S' | 'A' | 'B' | 'C';

export interface DifficultyConfig {
  id: DifficultyId;
  label: string;
  multiplierLabel: string;
  scoreMultiplier: number;
  drainScale: number;
  spawnScale: number;
  description: string;
  shortTagline: string;
}

export interface RhythmDefinition {
  id: RhythmId;
  hebrewName: string;
  englishName: string;
  urgency: UrgencyTier;
  isCriticalReward: boolean;
  isCardiacArrest: boolean;
  baseDrainPerSec: number;
  hrMin: number;
  hrMax: number;
  spo2Min: number;
  spo2Max: number;
  avatarMood: AvatarMood;
  dialogues: string[];
  distractors: [RhythmId, RhythmId, RhythmId];
  hintOnFirstMistake: string;
  cueOnMistake: string;
  visualRule: string;
  keyVisualFocus: string;
}

export interface PatientVisualProfile {
  skinTone: string;
  hairColor: string;
  shirtColor: string;
  hairStyle: 0 | 1 | 2 | 3;
  hasGlasses: boolean;
}

export interface PatientInstance {
  uid: string;
  bedIndex: number;
  rhythmId: RhythmId;
  hr: number;
  displayHr: number;
  spo2: number;
  dialogue: string;
  stability: number;
  options: RhythmId[];
  eliminatedOptions: RhythmId[];
  wrongTappedOptions: RhythmId[];
  wrongAttempts: number;
  usedFiftyFifty: boolean;
  usedPocketNote?: boolean;
  deteriorationMult: number;
  familyNagging?: boolean;
  isBossPatient?: boolean;
  stormPhase?: number;
  stormTotal?: number;
  visualProfile: PatientVisualProfile;
  ecgSeed: number;
  ecgTime: number;
  arrivedAt: number;
}

export interface Inventory {
  coffee_b10: number;
  coffee_b5: number;
  excel: number;
  shift_nurse: number;
  yigal: number;
  pocket_note: number;
  senior_backup: number;
  clinical_freeze: number;
  close_doors: number;
}

export interface OwnedPassives {
  passive_littmann: boolean;
  passive_hoka: boolean;
  passive_defib: boolean;
}

export interface ActiveCoffeeBuff {
  type: 'coffee_b10' | 'coffee_b5';
  label: string;
  drainFactor: number;
  remainingSec: number;
  totalSec: number;
}

export interface ActiveExcelBuff {
  remainingSec: number;
  totalSec: number;
  coinMultiplier: number;
}

export interface YigalInspectionState {
  progress: number;
  target: number;
}

export interface RareEventBanner {
  id: string;
  kind: 'family' | 'yigal_inspect' | 'burekas';
  title: string;
  subtitle: string;
}

export type PatientOutcomeEmoji = '🟩' | '🟨' | '🟥';

export interface MistakeRecord {
  id: string;
  wave: number;
  correctRhythm: RhythmId;
  tappedRhythm: RhythmId | null;
  reason: 'wrong_answer' | 'crashed';
}

export interface FloatingPopup {
  id: string;
  text: string;
  tone: 'emerald' | 'amber' | 'red' | 'cyan';
}

export interface ToastNotice {
  id: string;
  text: string;
  tone: 'error' | 'info' | 'coffee' | 'yigal' | 'warning';
}

export interface LeaderboardEntry {
  id: string;
  nickname: string;
  score: number;
  wave: number;
  patientsCleared: number;
  difficulty: DifficultyId;
  metaSummary?: string;
  playerId?: string;
  avatarCode?: string;
  createdAt: number;
  isCurrentUser?: boolean;
}

export interface RunSummary {
  score: number;
  coinsEarned: number;
  patientsCleared: number;
  maxCombo: number;
  highestWave: number;
  difficulty: DifficultyId;
  rank: RankGrade;
  outcomes: PatientOutcomeEmoji[];
  mistakes: MistakeRecord[];
  unlockedMedals: MedalUnlockEvent[];
  autoSubmitStatus: 'pending' | 'saved_new_pb' | 'kept_higher_pb' | 'zero_score' | 'error';
  previousBestScore: number;
  leftoverCoinsBanked: number;
}
