import React from 'react';
import type { CardiologyModuleProps } from './internal-medicine-1/units/cardiology/CardiologyModule';
import type { CourseId } from '../core/types/platform';

/**
 * Lazy-loaded Course Module Registry.
 * Each future course (Pharmacology 1, Surgical 1, Pediatrics 1, Geriatrics, Clinical Principles)
 * registers its lazy entry right here without ever bloating the main Hub bundle.
 */
export const LazyInternalMed1 = React.lazy(
  () => import('./internal-medicine-1/units/cardiology/CardiologyModule')
);

export const LazyPharmacology1 = React.lazy(
  () => import('./pharmacology-1/PharmacologyCourse')
);

export type ActiveCourseRendererProps = CardiologyModuleProps;

export function isCourseImplemented(courseId: CourseId): boolean {
  return courseId === 'internal_med_1' || courseId === 'pharmacology_1';
}
