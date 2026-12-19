import type { Pharm1UnitId, PharmUnitDefinition } from '../types';

/**
 * 8 Core Units covering 100% of Lectures 1–5 & 7–10 + Nursing Drug Handbook + Antiarrhythmics.
 * `examWeight` sums cleanly to 50 for realistic 50-question Exam Simulations!
 */
export const PHARM_UNITS: PharmUnitDefinition[] = [
  {
    id: 'pk_pd',
    title: 'יסודות, פרמקוקינטיקה ופרמקודינמיקה',
    shortTitle: 'PK / PD ודרכי מתן',
    lecturesLabel: 'הרצאות 1–2 + ספרות',
    emoji: '🧮',
    accent: 'violet',
    examWeight: 9,
  },
  {
    id: 'dev_reg',
    title: 'פיתוח תרופות, רגולציה וגנריקה',
    shortTitle: 'פיתוח ורגולציה',
    lecturesLabel: 'הרצאה 2',
    emoji: '🔬',
    accent: 'indigo',
    examWeight: 4,
  },
  {
    id: 'ans_chol',
    title: 'מערכת אוטונומית — כולינרגית ו-NMJ',
    shortTitle: 'כולינרגית ו-NMJ',
    lecturesLabel: 'הרצאה 3 + עזר',
    emoji: '🧠',
    accent: 'emerald',
    examWeight: 7,
  },
  {
    id: 'ans_adren',
    title: 'מערכת אוטונומית — אדרנרגית',
    shortTitle: 'אדרנרגית',
    lecturesLabel: 'הרצאה 4',
    emoji: '⚡',
    accent: 'amber',
    examWeight: 7,
  },
  {
    id: 'htn',
    title: 'יתר לחץ דם וחוסמי α/β',
    shortTitle: 'יתר ל״ד וחוסמי α/β',
    lecturesLabel: 'הרצאה 5',
    emoji: '🩺',
    accent: 'sky',
    examWeight: 6,
  },
  {
    id: 'chf_diur',
    title: 'אי-ספיקת לב ומשתנים',
    shortTitle: 'אי-ספיקת לב ומשתנים',
    lecturesLabel: 'הרצאה 7',
    emoji: '💧',
    accent: 'cyan',
    examWeight: 6,
  },
  {
    id: 'arrhythmia',
    title: 'טיפול תרופתי בהפרעות קצב',
    shortTitle: 'אנטי-אריתמיות',
    lecturesLabel: 'הרצאה 8 (ד״ר אנדריא)',
    emoji: '💓',
    accent: 'rose',
    examWeight: 5,
  },
  {
    id: 'ihd_lipids',
    title: 'מחלת לב איסכמית והיפרליפידמיה',
    shortTitle: 'IHD ושומנים',
    lecturesLabel: 'הרצאות 9–10',
    emoji: '🛡️',
    accent: 'fuchsia',
    examWeight: 6,
  },
];

export const PHARM_UNIT_BY_ID: Record<Pharm1UnitId, PharmUnitDefinition> = PHARM_UNITS.reduce(
  (acc, u) => {
    acc[u.id] = u;
    return acc;
  },
  {} as Record<Pharm1UnitId, PharmUnitDefinition>
);
