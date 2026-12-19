import type { DifficultyConfig, DifficultyId } from '../types/game';

/**
 * 3 Difficulty Tiers:
 *  - beginner (מתחיל):  ×1.0 score | ~48/35/25/19s in Wave 1
 *  - advanced (מתקדם):  ×1.4 score | ~35/25/18/14s in Wave 1
 *  - yigal    (יגאל):   ×2.0 score | ~24/17/12/9.5s in Wave 1
 * Plus unfocused background beds drain at 55% speed across all tiers!
 */
export const DIFFICULTIES: Record<DifficultyId, DifficultyConfig> = {
  beginner: {
    id: 'beginner',
    label: 'מתחיל',
    multiplierLabel: '×1.0',
    scoreMultiplier: 1.0,
    drainScale: 0.58,
    spawnScale: 1.35,
    description: 'קצב נוח לנשימה ומדידת משבצות בנחת — מעולה לחימום וללמידה.',
    shortTagline: 'יותר זמן • ניקוד רגיל',
  },
  advanced: {
    id: 'advanced',
    label: 'מתקדם',
    multiplierLabel: '×1.4',
    scoreMultiplier: 1.4,
    drainScale: 0.80,
    spawnScale: 1.05,
    description: 'אתגר אמיתי למתקדמים — פחות זמן למחשבה, יותר נקודות על כל אבחון.',
    shortTagline: 'פחות זמן • +40% ניקוד',
  },
  yigal: {
    id: 'yigal',
    label: 'יגאל',
    multiplierLabel: '×2.0',
    scoreMultiplier: 2.0,
    drainScale: 1.16,
    spawnScale: 0.82,
    description: 'מיון בשיא העומס לבעלי דופק יציב — קצב מטורף ופי 2 נקודות לטבלה!',
    shortTagline: 'עומס שיא • פי 2 נקודות!',
  },
};

export const DIFFICULTY_LIST: DifficultyConfig[] = [
  DIFFICULTIES.beginner,
  DIFFICULTIES.advanced,
  DIFFICULTIES.yigal,
];

export const BACKGROUND_BED_DRAIN_FACTOR = 0.55; // Unfocused beds drain 45% slower!
