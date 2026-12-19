import type {
  AchYakarProfile,
  MonitorTheme,
  Pharm1DifficultyId,
  Pharm1UnitId,
} from '../../core/types/platform';

export type { AchYakarProfile, MonitorTheme, Pharm1DifficultyId, Pharm1UnitId };

export type Pharm1Screen =
  | 'lobby'
  | 'medroom'
  | 'blitz'
  | 'practice'
  | 'flashcards'
  | 'monographs';

export interface PharmUnitDefinition {
  id: Pharm1UnitId;
  title: string;
  shortTitle: string;
  lecturesLabel: string;
  emoji: string;
  accent: 'violet' | 'indigo' | 'emerald' | 'amber' | 'sky' | 'rose' | 'cyan' | 'fuchsia';
  examWeight: number; // target count out of 50 questions in Exam Simulator (sums to 50!)
}

export interface DrugMonograph {
  id: string;
  unitId: Pharm1UnitId;
  genericName: string;
  brandNames: string;
  drugClass: string;
  mechanism: string;
  indications: string;
  adverseEffects: string;
  contraindications: string;
  nursingFocus: string;
  lecturerNote?: string;
  searchTags?: string;
}

export interface PharmExamOption {
  id: 'a' | 'b' | 'c' | 'd';
  text: string;
}

export interface PharmExamQuestion {
  id: string;
  unitId: Pharm1UnitId;
  sourceTag?: 'official_review' | 'lecture_quiz' | 'clinical_bank';
  isPkCalc?: boolean;
  stem: string;
  tableRows?: { col1: string; col2: string }[];
  tableHeaders?: [string, string];
  vitals?: { label: string; value: string; alert?: boolean }[];
  options: [PharmExamOption, PharmExamOption, PharmExamOption, PharmExamOption];
  correctId: 'a' | 'b' | 'c' | 'd';
  mechanism: string;
  clinicalLogic: string;
  nursingFocus: string;
  lecturerNote?: string;
}

export type MedRoomRoundKind =
  | 'cause_effect'
  | 'order_safety'
  | 'drawer_pick'
  | 'pk_calc'
  | 'antidote_sos';

export interface MedRoomVital {
  label: string;
  value: string;
  alert?: boolean;
}

export interface MedRoomChoice {
  id: string;
  title: string;
  subtitle?: string;
}

/**
 * Unified Med-Room Shift round schema covering all 3 user-chosen exam-aligned round types:
 * 1. `cause_effect` ("מה יקרה עכשיו?")
 * 2. `order_safety` ("אשר מתן או עצור! + בחירת סיבה") & `drawer_pick` ("שליפה מהמגירה")
 * 3. `pk_calc` & `antidote_sos` (End-of-wave Bosses!)
 */
export interface MedRoomCase {
  id: string;
  unitId: Pharm1UnitId;
  kind: MedRoomRoundKind;
  isBoss?: boolean;
  badgeText: string;
  headline: string;
  subline?: string;
  // For `order_safety`: realistic ward medication order card
  orderCard?: {
    patientAgeSex: string;
    drugName: string;
    doseAndRoute: string;
    backgroundMeds?: string;
    vitals?: MedRoomVital[];
  };
  // For `order_safety`: is it safe to APPROVE or must nurse HOLD?
  isSafeOrder?: boolean;
  // If `isSafeOrder === false`, 3 concise reasons shown immediately upon tapping HOLD!
  holdReasons?: [MedRoomChoice, MedRoomChoice, MedRoomChoice];
  correctHoldReasonId?: string;
  // For `cause_effect`, `drawer_pick`, `pk_calc`, `antidote_sos`: 4 tactile choices
  tableHeaders?: [string, string];
  tableRows?: { col1: string; col2: string }[];
  vitals?: MedRoomVital[];
  choices?: [MedRoomChoice, MedRoomChoice, MedRoomChoice, MedRoomChoice];
  correctChoiceId?: string;
  // Crisp clinical feedback & 3-part debrief
  shortTakeaway: string;
  mechanism: string;
  clinicalLogic: string;
  nursingFocus: string;
  lecturerNote?: string;
}

export interface PharmExtraFlashcard {
  id: string;
  deck: 'receptors' | 'antidotes_traps' | 'pk_formulas';
  frontBadge: string;
  frontTitle: string;
  frontPrompt: string;
  backHeadline: string;
  backDetails: string;
  nursingPearl: string;
}

export interface PharmDifficultyConfig {
  id: Pharm1DifficultyId;
  label: string;
  multiplierLabel: string;
  scoreMultiplier: number;
  secondsPerRound: number;
  bossSeconds: number;
  showUnitHint: boolean;
  description: string;
}

export const PHARM_DIFFICULTIES: Record<Pharm1DifficultyId, PharmDifficultyConfig> = {
  student: {
    id: 'student',
    label: 'סטודנט',
    multiplierLabel: '×1.0',
    scoreMultiplier: 1.0,
    secondsPerRound: 24,
    bossSeconds: 30,
    showUnitHint: true,
    description: 'קצב נוח ללמידה + תגית יחידה בכל סבב',
  },
  ward_nurse: {
    id: 'ward_nurse',
    label: 'אח/ות מחלקה',
    multiplierLabel: '×1.4',
    scoreMultiplier: 1.4,
    secondsPerRound: 17,
    bossSeconds: 22,
    showUnitHint: true,
    description: 'משמרת חלוקה אמיתית — שילוב מלא וקצב חד',
  },
  clinical_expert: {
    id: 'clinical_expert',
    label: 'מומחה קליני',
    multiplierLabel: '×2.0',
    scoreMultiplier: 2.0,
    secondsPerRound: 13,
    bossSeconds: 18,
    showUnitHint: false,
    description: 'שעון מהיר בלי רמזי יחידה — ניקוד כפול לפודיום!',
  },
};

export const PHARM_DIFFICULTY_LIST: PharmDifficultyConfig[] = [
  PHARM_DIFFICULTIES.student,
  PHARM_DIFFICULTIES.ward_nurse,
  PHARM_DIFFICULTIES.clinical_expert,
];
