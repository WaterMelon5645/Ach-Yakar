import type { SurgicalSubtopicId, SurgicalSubtopicMetadata } from '../types';

/**
 * Modular 5-subtopic registry for Course 3: Adult Surgical Nursing.
 * Flip any single subtopic's `status` to `'active'` once its lecture materials are
 * ingested and clinically verified.
 */
export const SURGICAL_SUBTOPICS: SurgicalSubtopicMetadata[] = [
  {
    id: 'breast',
    title: 'כירורגיית שד',
    shortTitle: 'כירורגיית שד',
    emoji: '🎗️',
    accent: 'rose',
    status: 'coming_soon',
    lecturerLabel: 'תת-נושא 1 · ממתין למצגות',
    tagline: 'בדיקות סקר, ניתוחי שד, נקזים ומניעת לימפדמה',
    focusAreas: ['מסטקטומיה ולמפקטומיה', 'טיפול בנקז ג׳קסון-פראט', 'זהירות בזרוע מנותחת (לימפדמה)'],
  },
  {
    id: 'orthopedics',
    title: 'אורתופדיה',
    shortTitle: 'אורתופדיה',
    emoji: '🦴',
    accent: 'sky',
    status: 'coming_soon',
    lecturerLabel: 'תת-נושא 2 · ממתין למצגות',
    tagline: 'שברים, גבס, מתיחות, החלפת מפרק וסיבוכי חירום',
    focusAreas: ['תסמונת המדור (6 Ps)', 'תסחיף שומני ו-DVT', 'זהירות לאחר החלפת ירך'],
  },
  {
    id: 'urology',
    title: 'אורולוגיה',
    shortTitle: 'אורולוגיה',
    emoji: '💧',
    accent: 'amber',
    status: 'coming_soon',
    lecturerLabel: 'תת-נושא 3 · ממתין למצגות',
    tagline: 'BPH, שטיפות שלפוחית, קטטרים, אבנים וגידולים',
    focusAreas: ['שטיפת שלפוחית רציפה (CBI)', 'טיפול לאחר TURP', 'מניעת זיהום וחסימת קטטר'],
  },
  {
    id: 'operating_room',
    title: 'סיעוד המטופל בחדר הניתוח',
    shortTitle: 'חדר הניתוח',
    emoji: '🏥',
    accent: 'indigo',
    status: 'coming_soon',
    lecturerLabel: 'תת-נושא 4 · ממתין למצגות',
    tagline: 'טרום-ניתוח, Time-Out, סטריליות, הרדמה והתאוששות',
    focusAreas: ['בטיחות וזיהוי Time-Out', 'סטריליות ואספסיס', 'אומדן התאוששות (PACU) וסיבוכים'],
  },
  {
    id: 'wounds_burns',
    title: 'פצעים וכוויות',
    shortTitle: 'פצעים וכוויות',
    emoji: '🔥',
    accent: 'orange',
    status: 'coming_soon',
    lecturerLabel: 'תת-נושא 5 · ממתין למצגות',
    tagline: 'דרגות כוויה, כלל התשיעיות, פארקלנד וחבישות',
    focusAreas: ['חישוב נוזלים (Parkland)', 'אומדן נתיב אוויר ושאיפת עשן', 'זיהוי זיהום ושלבי ריפוי פצע'],
  },
];

export const SURGICAL_SUBTOPIC_BY_ID: Record<SurgicalSubtopicId, SurgicalSubtopicMetadata> =
  SURGICAL_SUBTOPICS.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {} as Record<SurgicalSubtopicId, SurgicalSubtopicMetadata>
  );

export const ACTIVE_SURGICAL_SUBTOPICS = SURGICAL_SUBTOPICS.filter((s) => s.status === 'active');
