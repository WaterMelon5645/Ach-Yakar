import type { PracticeCategoryId, RhythmId } from '../types/game';
import { ALL_RHYTHM_IDS } from './rhythms.ts';

export interface PracticeCategoryDefinition {
  id: PracticeCategoryId;
  label: string;
  rhythms: RhythmId[];
}

export const PRACTICE_CATEGORIES: PracticeCategoryDefinition[] = [
  {
    id: 'all',
    label: 'הכול (17)',
    rhythms: ALL_RHYTHM_IDS,
  },
  {
    id: 'weaknesses',
    label: '🎯 החולשות שלי',
    rhythms: [], // Dynamically resolved from player's per-rhythm error history in localStorage
  },
  {
    id: 'sinus',
    label: 'קצבי סינוס',
    rhythms: ['NSR', 'SINUS_TACHY', 'SINUS_BRADY', 'SINUS_ARRHYTHMIA', 'SINUS_ARREST'],
  },
  {
    id: 'premature',
    label: 'פעימות מוקדמות APB/PVC',
    rhythms: ['APB', 'PVC'],
  },
  {
    id: 'supraventricular',
    label: 'על-חדריות',
    rhythms: ['AFIB', 'AFLUTTER', 'SVT'],
  },
  {
    id: 'av_blocks',
    label: 'חסמי AV',
    rhythms: ['AV_BLOCK_1', 'MOBITZ_1', 'MOBITZ_2', 'AV_BLOCK_3'],
  },
  {
    id: 'ventricular_sos',
    label: 'חדרים ו-SOS',
    rhythms: ['VT', 'VF', 'ASYSTOLE'],
  },
];

export const PRACTICE_CATEGORIES_BY_ID: Record<PracticeCategoryId, PracticeCategoryDefinition> =
  PRACTICE_CATEGORIES.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {} as Record<PracticeCategoryId, PracticeCategoryDefinition>
  );
