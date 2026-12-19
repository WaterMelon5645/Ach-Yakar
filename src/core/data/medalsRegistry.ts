import type {
  AchYakarProfile,
  CourseId,
  MedalTier,
  MedalUnlockEvent,
  RhythmId,
} from '../types/platform';

export type MedalGroup =
  | 'cardiology_ecg'
  | 'cardiology_events'
  | 'cardiology_pharm'
  | 'pharm1_core';

export interface MedalDefinition {
  id: string;
  courseId: CourseId;
  group: MedalGroup;
  emoji: string;
  title: string;
  description: string;
  thresholds: [number, number, number]; // [Bronze, Silver, Gold]
  getValue: (profile: AchYakarProfile) => number;
}

function sumRhythmCorrect(profile: AchYakarProfile, ids: RhythmId[]): number {
  return ids.reduce((acc, id) => acc + (profile.cardiology.rhythmStats[id]?.correct ?? 0), 0);
}

/**
 * Extensible Cross-Course Medal Registry.
 * Stage 1 ships with all 14 Internal Med 1 (Cardiology) tiered medals (42 tiers).
 * Stage 2+ registers Pharmacology 1, Surgical 1, etc. right into this registry.
 */
export const MEDALS: MedalDefinition[] = [
  // --- Internal Med 1 · Cardiology ECG & ER (6 Medals) ---
  {
    id: 'er_veteran',
    courseId: 'internal_med_1',
    group: 'cardiology_ecg',
    emoji: '🏥',
    title: 'ותיק המיון',
    description: 'מטופלים שפונו במיון',
    thresholds: [15, 50, 120],
    getValue: (p) => p.cardiology.totalPatientsCleared,
  },
  {
    id: 'streak_king',
    courseId: 'internal_med_1',
    group: 'cardiology_ecg',
    emoji: '🔥',
    title: 'מלך הרצפים',
    description: 'רצף שיא במשמרת',
    thresholds: [7, 15, 25],
    getValue: (p) => p.cardiology.bestStreak,
  },
  {
    id: 'defib_champ',
    courseId: 'internal_med_1',
    group: 'cardiology_ecg',
    emoji: '⚡',
    title: 'אלוף הדפיברילציה',
    description: 'שוקים מוצלחים (VF / VT)',
    thresholds: [3, 10, 25],
    getValue: (p) => p.cardiology.totalDefibShocks,
  },
  {
    id: 'av_master',
    courseId: 'internal_med_1',
    group: 'cardiology_ecg',
    emoji: '🚦',
    title: 'מאסטר החסמים',
    description: 'אבחוני חסמי AV (דרגות 1/2/3)',
    thresholds: [10, 20, 35],
    getValue: (p) => sumRhythmCorrect(p, ['AV_BLOCK_1', 'MOBITZ_1', 'MOBITZ_2', 'AV_BLOCK_3']),
  },
  {
    id: 'svt_expert',
    courseId: 'internal_med_1',
    group: 'cardiology_ecg',
    emoji: '💓',
    title: 'מומחה על-חדריות',
    description: 'אבחוני AFib / AFlutter / SVT',
    thresholds: [10, 20, 35],
    getValue: (p) => sumRhythmCorrect(p, ['AFIB', 'AFLUTTER', 'SVT']),
  },
  {
    id: 'ectopic_hunter',
    courseId: 'internal_med_1',
    group: 'cardiology_ecg',
    emoji: '🔍',
    title: 'צייד הפעימות',
    description: 'אבחוני APB / PVC / דום סינוס',
    thresholds: [10, 20, 35],
    getValue: (p) => sumRhythmCorrect(p, ['APB', 'PVC', 'SINUS_ARREST']),
  },

  // --- Internal Med 1 · Rare ER Events & Bosses (4 Medals) ---
  {
    id: 'yigal_favorite',
    courseId: 'internal_med_1',
    group: 'cardiology_events',
    emoji: '👨‍⚕️',
    title: 'חביב ד״ר יגאל',
    description: 'השלמות ביקורת ד״ר יגאל (3/3)',
    thresholds: [1, 3, 7],
    getValue: (p) => p.cardiology.yigalInspectionsWon,
  },
  {
    id: 'iron_nerves',
    courseId: 'internal_med_1',
    group: 'cardiology_events',
    emoji: '🗣️',
    title: 'עצבים של ברזל',
    description: 'פינויים נקיים עם ״המשפחה על הראש״',
    thresholds: [2, 6, 15],
    getValue: (p) => p.cardiology.familyCleanClears,
  },
  {
    id: 'boss_slayer',
    courseId: 'internal_med_1',
    group: 'cardiology_events',
    emoji: '👑',
    title: 'קוטל הבוסים',
    description: 'שלבי בוס שנוצחו (סערה / אר״ן / ביקור יגאל)',
    thresholds: [1, 3, 7],
    getValue: (p) => p.cardiology.bossesDefeated,
  },
  {
    id: 'midterm_ace',
    courseId: 'internal_med_1',
    group: 'cardiology_events',
    emoji: '🎓',
    title: 'עבר את בוחן האמצע',
    description: 'שאלות בונוס של ד״ר יגאל שנענו נכון',
    thresholds: [10, 25, 50],
    getValue: (p) => p.cardiology.bonusQuizCorrect,
  },

  // --- Internal Med 1 · Cardiology Medications (4 Medals) ---
  {
    id: 'acs_expert',
    courseId: 'internal_med_1',
    group: 'cardiology_pharm',
    emoji: '❤️‍🩹',
    title: 'מומחה ACS ו-MONA',
    description: 'מקרי CAD / MI נכונים בתרופות קרדיו',
    thresholds: [5, 15, 30],
    getValue: (p) => p.cardiology.pharmCategoryCorrect.acs ?? 0,
  },
  {
    id: 'hf_ruler',
    courseId: 'internal_med_1',
    group: 'cardiology_pharm',
    emoji: '🏛️',
    title: 'שליט אי ספיקת הלב',
    description: 'מקרי HF ובצקת ריאות נכונים',
    thresholds: [5, 15, 30],
    getValue: (p) => p.cardiology.pharmCategoryCorrect.hf ?? 0,
  },
  {
    id: 'anticoag_master',
    courseId: 'internal_med_1',
    group: 'cardiology_pharm',
    emoji: '🩸',
    title: 'מאסטר נוגדי הקרישה',
    description: 'מקרי נוגדי קרישה ומסתמים נכונים',
    thresholds: [5, 15, 25],
    getValue: (p) => p.cardiology.pharmCategoryCorrect.anticoag ?? 0,
  },
  {
    id: 'safety_guardian',
    courseId: 'internal_med_1',
    group: 'cardiology_pharm',
    emoji: '🛑',
    title: 'שומר הבטיחות',
    description: 'שאלות ״מתי לא לתת?״ והתוויות נגד',
    thresholds: [5, 12, 25],
    getValue: (p) => p.cardiology.pharmCategoryCorrect.safety ?? 0,
  },

  // --- Pharmacology Course (6 Medals x 3 Tiers = 18 medal tiers) ---
  {
    id: 'pharm1_safety_guard',
    courseId: 'pharmacology_1',
    group: 'pharm1_core',
    emoji: '🛡️',
    title: 'שומר עגלת התרופות',
    description: 'עצירות נכונות של פקודות מסוכנות',
    thresholds: [5, 15, 35],
    getValue: (p) => p.pharmacology1.safetyHoldsCorrect,
  },
  {
    id: 'pharm1_receptor_master',
    courseId: 'pharmacology_1',
    group: 'pharm1_core',
    emoji: '⚡',
    title: 'מפענח הקולטנים',
    description: 'תשובות נכונות ב״מה יקרה עכשיו?״ ואוטונומית',
    thresholds: [10, 25, 55],
    getValue: (p) =>
      p.pharmacology1.causeEffectCorrect +
      (p.pharmacology1.unitStats.ans_chol?.correct ?? 0) +
      (p.pharmacology1.unitStats.ans_adren?.correct ?? 0),
  },
  {
    id: 'pharm1_pk_wizard',
    courseId: 'pharmacology_1',
    group: 'pharm1_core',
    emoji: '🧮',
    title: 'אשף הפרמקוקינטיקה',
    description: 'חישובי PK/PD ובוסי חישובון שנפתרו',
    thresholds: [5, 15, 30],
    getValue: (p) =>
      p.pharmacology1.pkCalcCorrect + (p.pharmacology1.unitStats.pk_pd?.correct ?? 0),
  },
  {
    id: 'pharm1_antidote_hero',
    courseId: 'pharmacology_1',
    group: 'pharm1_core',
    emoji: '🧪',
    title: 'גיבור חדר ההרעלות',
    description: 'בוסי אנטידוטים ואירועי רעילות שנפתרו',
    thresholds: [3, 8, 18],
    getValue: (p) => p.pharmacology1.antidoteBossesWon,
  },
  {
    id: 'pharm1_cardio_lipids',
    courseId: 'pharmacology_1',
    group: 'pharm1_core',
    emoji: '❤️‍🩹',
    title: 'מומחה קרדיו-ליפידים',
    description: 'תשובות נכונות ביחידות לב, ל״ד ושומנים',
    thresholds: [15, 40, 80],
    getValue: (p) =>
      p.pharmacology1.cardioLipidsCorrect +
      (p.pharmacology1.unitStats.htn?.correct ?? 0) +
      (p.pharmacology1.unitStats.chf_diur?.correct ?? 0) +
      (p.pharmacology1.unitStats.arrhythmia?.correct ?? 0) +
      (p.pharmacology1.unitStats.ihd_lipids?.correct ?? 0),
  },
  {
    id: 'pharm1_exam_sim',
    courseId: 'pharmacology_1',
    group: 'pharm1_core',
    emoji: '🎓',
    title: 'עבר את הסימולציה',
    description: 'ציון שיא בסימולציית מבחן 50 שאלות',
    thresholds: [60, 75, 88],
    getValue: (p) => p.pharmacology1.bestExamSimScore,
  },
];

export const MEDAL_GROUP_META: { id: MedalGroup; courseId: CourseId; title: string; subtitle: string }[] = [
  { id: 'pharm1_core', courseId: 'pharmacology_1', title: '💊 פרמקולוגיה', subtitle: '6 מדליות חדר תרופות ומבחן' },
  { id: 'cardiology_ecg', courseId: 'internal_med_1', title: '⚡ פנימית · אק״ג ומיון', subtitle: '6 מדליות מוניטור' },
  { id: 'cardiology_events', courseId: 'internal_med_1', title: '⚔️ פנימית · בוסים ואירועים', subtitle: '4 מדליות שטח ובוסים' },
  { id: 'cardiology_pharm', courseId: 'internal_med_1', title: '❤️‍🩹 פנימית · תרופות קרדיולוגיה', subtitle: '4 מדליות תרופות לב' },
];

export const TIER_ORDER: Record<MedalTier, number> = {
  none: 0,
  bronze: 1,
  silver: 2,
  gold: 3,
};

export const TIER_LABELS_HE: Record<Exclude<MedalTier, 'none'>, string> = {
  bronze: 'ארד',
  silver: 'כסף',
  gold: 'זהב',
};

export function getMedalTier(medal: MedalDefinition, profile: AchYakarProfile): MedalTier {
  const val = medal.getValue(profile);
  if (val >= medal.thresholds[2]) return 'gold';
  if (val >= medal.thresholds[1]) return 'silver';
  if (val >= medal.thresholds[0]) return 'bronze';
  return 'none';
}

export function getMedalProgress(medal: MedalDefinition, profile: AchYakarProfile): {
  value: number;
  tier: MedalTier;
  nextThreshold: number;
  progressPct: number;
  unlockedCount: number;
} {
  const value = medal.getValue(profile);
  const [b, s, g] = medal.thresholds;
  const tier = getMedalTier(medal, profile);
  const unlockedCount = TIER_ORDER[tier];

  if (tier === 'gold') {
    return { value, tier, nextThreshold: g, progressPct: 100, unlockedCount };
  }
  const nextThreshold = tier === 'none' ? b : tier === 'bronze' ? s : g;
  const progressPct = Math.min(100, Math.round((value / Math.max(1, nextThreshold)) * 100));
  return { value, tier, nextThreshold, progressPct, unlockedCount };
}

export function countTotalMedalTiers(profile: AchYakarProfile, courseId?: CourseId): number {
  return MEDALS.filter((m) => !courseId || m.courseId === courseId).reduce(
    (sum, m) => sum + TIER_ORDER[getMedalTier(m, profile)],
    0
  );
}

export function getMaxMedalTiers(courseId?: CourseId): number {
  return MEDALS.filter((m) => !courseId || m.courseId === courseId).length * 3;
}

export function snapshotMedalTiers(profile: AchYakarProfile): Record<string, MedalTier> {
  const snap: Record<string, MedalTier> = {};
  for (const m of MEDALS) {
    snap[m.id] = getMedalTier(m, profile);
  }
  return snap;
}

export function detectNewlyUnlockedMedals(
  before: Record<string, MedalTier>,
  afterProfile: AchYakarProfile
): MedalUnlockEvent[] {
  const unlocked: MedalUnlockEvent[] = [];
  for (const m of MEDALS) {
    const prevTier = before[m.id] ?? 'none';
    const nextTier = getMedalTier(m, afterProfile);
    if (TIER_ORDER[nextTier] > TIER_ORDER[prevTier] && nextTier !== 'none') {
      unlocked.push({
        medalId: m.id,
        courseId: m.courseId,
        title: m.title,
        emoji: m.emoji,
        tier: nextTier,
        description: m.description,
      });
    }
  }
  return unlocked;
}

export function computeDynamicPlayerTitle(profile: AchYakarProfile): string {
  const totalTiers = countTotalMedalTiers(profile);
  const totalCases =
    profile.cardiology.totalPatientsCleared +
    profile.cardiology.pharmTotalCorrect +
    profile.pharmacology1.practiceTotalCorrect +
    profile.pharmacology1.safetyHoldsCorrect +
    profile.pharmacology1.causeEffectCorrect;
  if (totalTiers >= 24 || totalCases >= 180) return 'אח/ות יקר/ה מוזהב/ת ✨';
  if (totalTiers >= 12 || totalCases >= 80) return 'קלינאי/ת בכיר/ה ⚡';
  if (totalTiers >= 4 || totalCases >= 20) return 'אח/ות במחלקה 🩺';
  return 'סטודנט/ית לסיעוד 🎓';
}
