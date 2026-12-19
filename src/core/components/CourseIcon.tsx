import React from 'react';
import {
  Baby,
  ClipboardCheck,
  HeartPulse,
  Hourglass,
  Pill,
  Scissors,
} from 'lucide-react';
import type { CourseId } from '../types/platform';

interface CourseIconProps {
  courseId: CourseId;
  className?: string;
  strokeWidth?: number;
}

/**
 * Cohesive clinical vector emblems for each of the 6 nursing courses.
 * Replaces inconsistent system emojis with crisp, uniform iconography.
 */
export const CourseIcon: React.FC<CourseIconProps> = ({
  courseId,
  className = 'w-5 h-5',
  strokeWidth = 2.1,
}) => {
  switch (courseId) {
    case 'internal_med_1':
      return <HeartPulse className={className} strokeWidth={strokeWidth} />;
    case 'pharmacology_1':
      return <Pill className={className} strokeWidth={strokeWidth} />;
    case 'surgical_1':
      return <Scissors className={className} strokeWidth={strokeWidth} />;
    case 'pediatrics_1':
      return <Baby className={className} strokeWidth={strokeWidth} />;
    case 'geriatrics':
      return <Hourglass className={className} strokeWidth={strokeWidth} />;
    case 'clinical_principles':
      return <ClipboardCheck className={className} strokeWidth={strokeWidth} />;
  }
};
