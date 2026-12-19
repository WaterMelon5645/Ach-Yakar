import type { PharmExamQuestion } from '../types';
import { EXAM_QUESTIONS_PART1 } from './examQuestionsPart1';
import { EXAM_QUESTIONS_PART2 } from './examQuestionsPart2';

/**
 * Complete Verified Pharmacology 1 Exam Question Bank (117 questions across all 8 units:
 * 59 in Part 1 + 58 in Part 2? Currently 18+10+16+15 = 59 in Part 1 & 15+14+13+16 = 58 in Part 2 ← 117 questions!).
 */
export const PHARM_EXAM_QUESTIONS: PharmExamQuestion[] = [
  ...EXAM_QUESTIONS_PART1,
  ...EXAM_QUESTIONS_PART2,
];

export const PHARM_EXAM_QUESTION_BY_ID = new Map<string, PharmExamQuestion>(
  PHARM_EXAM_QUESTIONS.map((q) => [q.id, q])
);
