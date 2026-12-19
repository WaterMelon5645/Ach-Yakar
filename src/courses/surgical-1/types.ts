import type { AchYakarProfile } from '../../core/types/platform';

export type { AchYakarProfile };

/**
 * The 5 independent Surgical Nursing subtopics (taught by separate lecturers).
 * Each subtopic can be flipped from 'coming_soon' to 'active' individually as soon
 * as its lecture slides pass Clinical QA — no need to wait for all 5!
 */
export type SurgicalSubtopicId =
  | 'breast'
  | 'orthopedics'
  | 'urology'
  | 'operating_room'
  | 'wounds_burns';

export type SurgicalSubtopicStatus = 'active' | 'coming_soon';

export interface SurgicalSubtopicMetadata {
  id: SurgicalSubtopicId;
  title: string;
  shortTitle: string;
  emoji: string;
  accent: 'rose' | 'sky' | 'amber' | 'indigo' | 'orange';
  status: SurgicalSubtopicStatus;
  lecturerLabel: string;
  tagline: string;
  focusAreas: string[];
}

export interface SurgicalCaseOption {
  id: 'a' | 'b' | 'c' | 'd';
  text: string;
}

/** Unified schema for future Surgical practice, exam simulator, and ward triage cases */
export interface SurgicalCaseQuestion {
  id: string;
  subtopicId: SurgicalSubtopicId;
  stem: string;
  vitals?: { label: string; value: string; alert?: boolean }[];
  options: [SurgicalCaseOption, SurgicalCaseOption, SurgicalCaseOption, SurgicalCaseOption];
  correctId: 'a' | 'b' | 'c' | 'd';
  mechanism: string;
  clinicalLogic: string;
  nursingFocus: string;
  lecturerNote?: string;
}

export interface SurgicalUnitStats {
  correct: number;
  wrong: number;
}

export type SurgicalScreen =
  | { view: 'lobby' }
  | { view: 'subtopic'; subtopicId: SurgicalSubtopicId };
