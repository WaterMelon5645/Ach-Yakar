import type { CourseAccent, CourseId, CourseMetadata } from '../types/platform';

export const COURSES: CourseMetadata[] = [
  {
    id: 'internal_med_1',
    title: 'סיעוד המבוגר הפנימי',
    shortTitle: 'פנימית',
    compactMeta: 'קרדיולוגיה ואק״ג',
    tagline: 'קרדיולוגיה, אק״ג ותרופות לב',
    emoji: '🫀',
    status: 'active',
    statusBadge: 'יחידת קרדיולוגיה פעילה',
    accent: 'emerald',
    subtopicsPreview: ['קרדיולוגיה ואק״ג (פעיל)', 'יחידות פנימית נוספות (בהמשך)'],
    hasLeaderboard: true,
    leaderboardLabel: 'פנימית · קרדיולוגיה',
  },
  {
    id: 'pharmacology_1',
    title: 'פרמקולוגיה',
    shortTitle: 'פרמקולוגיה',
    compactMeta: '8 יחידות · חדר תרופות',
    tagline: 'משמרת חדר תרופות, סימולטור מבחן 50 שאלות וכרטיסיות 3D',
    emoji: '💊',
    status: 'active',
    statusBadge: '8 יחידות פעילות',
    accent: 'violet',
    subtopicsPreview: ['משמרת חדר התרופות', 'תרגול 8 יחידות וסימולטור 50 שאלות', 'כרטיסיות 3D ומילון מונוגרפיות'],
    hasLeaderboard: true,
    leaderboardLabel: 'פרמקולוגיה',
  },
  {
    id: 'surgical_1',
    title: 'סיעוד המבוגר הכירורגי',
    shortTitle: 'כירורגית',
    compactMeta: '5 תתי-נושאים',
    tagline: '5 תתי-נושאים מסודרים ממרצים שונים',
    emoji: '🩺',
    status: 'coming_soon',
    statusBadge: '5 תתי-נושאים · בקרוב',
    accent: 'sky',
    subtopicsPreview: [
      'כירורגיית שד',
      'אורתופדיה',
      'אורולוגיה',
      'סיעוד המטופל בחדר הניתוח',
      'פצעים וכוויות',
    ],
    hasLeaderboard: true,
    leaderboardLabel: 'כירורגית',
  },
  {
    id: 'pediatrics_1',
    title: 'סיעוד הפג, הילד והמתבגר',
    shortTitle: 'ילדים ופגים',
    compactMeta: 'פג, ילד ומתבגר',
    tagline: 'מדדים לפי גיל, מינונים, התפתחות ודגלים אדומים',
    emoji: '🧸',
    status: 'coming_soon',
    statusBadge: 'בקרוב',
    accent: 'teal',
    subtopicsPreview: ['פג ויילוד', 'מדדים ומינונים לפי משקל', 'אבני דרך ודגלים אדומים'],
    hasLeaderboard: true,
    leaderboardLabel: 'ילדים ופגים',
  },
  {
    id: 'geriatrics',
    title: 'גרונטולוגיה וגריאטריה',
    shortTitle: 'גריאטריה',
    compactMeta: 'אומדן ובטיחות בזקנה',
    tagline: 'אומדן כוללני, ריבוי תרופות, דליריום ובטיחות',
    emoji: '🕰️',
    status: 'coming_soon',
    statusBadge: 'בקרוב',
    accent: 'amber',
    subtopicsPreview: ['תסמונות גריאטריות', 'ריבוי תרופות ומניעת נפילות', 'דליריום מול דמנציה ודיכאון'],
    hasLeaderboard: true,
    leaderboardLabel: 'גריאטריה',
  },
  {
    id: 'clinical_principles',
    title: 'עקרונות הסיעוד הקליני',
    shortTitle: 'עקרונות הסיעוד',
    compactMeta: 'מיומנויות יסוד',
    tagline: 'תהליך הסיעוד, בקרת זיהומים ומיומנויות יסוד',
    emoji: '📋',
    status: 'coming_soon',
    statusBadge: 'בקרוב',
    accent: 'indigo',
    subtopicsPreview: ['תהליך הסיעוד (ADPIE)', 'בידודים ובקרת זיהומים', 'מדדים ובטיחות מטופל'],
    hasLeaderboard: true,
    leaderboardLabel: 'עקרונות הסיעוד',
  },
];

export const COURSE_BY_ID: Record<CourseId, CourseMetadata> = COURSES.reduce(
  (acc, course) => {
    acc[course.id] = course;
    return acc;
  },
  {} as Record<CourseId, CourseMetadata>
);

export const ACTIVE_COURSES = COURSES.filter((c) => c.status === 'active');

export interface AccentStyleSet {
  // Luminous Twilight Dark Theme (rich sapphire-navy + vibrant jewel tints)
  cardBorder: string;
  cardBg: string;
  iconBg: string;
  // Crisp Daylight Light / Rose Theme
  lightCardBorder: string;
  lightCardBg: string;
  // Solid Vibrant Jewel Icon Badge (looks alive on BOTH dark and light!)
  jewelIconBg: string;
  badgeBg: string;
  badgeText: string;
  lightBadgeBg: string;
  lightBadgeText: string;
  glow: string;
  titleColor: string;
  softText: string;
}

export const COURSE_ACCENT_STYLES: Record<CourseAccent, AccentStyleSet> = {
  emerald: {
    cardBorder: 'border-emerald-400/55 hover:border-emerald-300/85',
    cardBg: 'bg-gradient-to-br from-emerald-500/22 via-[#152d38]/95 to-[#112036]/95',
    iconBg: 'bg-emerald-500/20 border-emerald-400/45 text-emerald-200',
    lightCardBorder: 'border-emerald-300/90 hover:border-emerald-400',
    lightCardBg: 'bg-gradient-to-br from-emerald-50 via-white to-teal-50/70',
    jewelIconBg: 'bg-gradient-to-br from-emerald-400 to-teal-500 text-slate-950 shadow-[0_6px_16px_-3px_rgba(16,185,129,0.5)]',
    badgeBg: 'bg-emerald-400/20 border-emerald-300/50',
    badgeText: 'text-emerald-100',
    lightBadgeBg: 'bg-emerald-100 border-emerald-300',
    lightBadgeText: 'text-emerald-800',
    glow: 'shadow-[0_10px_28px_-10px_rgba(16,185,129,0.42)]',
    titleColor: 'text-white',
    softText: 'text-emerald-300',
  },
  violet: {
    cardBorder: 'border-violet-400/45 hover:border-violet-300/75',
    cardBg: 'bg-gradient-to-br from-violet-500/20 via-[#1d2144]/95 to-[#141d35]/95',
    iconBg: 'bg-violet-500/20 border-violet-400/45 text-violet-200',
    lightCardBorder: 'border-violet-200 hover:border-violet-400',
    lightCardBg: 'bg-gradient-to-br from-violet-50/90 via-white to-purple-50/60',
    jewelIconBg: 'bg-gradient-to-br from-violet-400 to-purple-500 text-white shadow-[0_6px_16px_-3px_rgba(139,92,246,0.45)]',
    badgeBg: 'bg-violet-400/20 border-violet-300/45',
    badgeText: 'text-violet-100',
    lightBadgeBg: 'bg-violet-100 border-violet-300',
    lightBadgeText: 'text-violet-800',
    glow: 'shadow-[0_10px_26px_-12px_rgba(139,92,246,0.38)]',
    titleColor: 'text-white',
    softText: 'text-violet-300',
  },
  sky: {
    cardBorder: 'border-sky-400/35 hover:border-sky-300/65',
    cardBg: 'bg-gradient-to-br from-sky-500/18 via-[#152842]/95 to-[#121e34]/95',
    iconBg: 'bg-sky-500/20 border-sky-400/40 text-sky-200',
    lightCardBorder: 'border-sky-200 hover:border-sky-400',
    lightCardBg: 'bg-gradient-to-br from-sky-50/90 via-white to-blue-50/60',
    jewelIconBg: 'bg-gradient-to-br from-sky-400 to-blue-500 text-white shadow-[0_6px_16px_-3px_rgba(56,189,248,0.42)]',
    badgeBg: 'bg-sky-400/18 border-sky-300/40',
    badgeText: 'text-sky-100',
    lightBadgeBg: 'bg-sky-100 border-sky-300',
    lightBadgeText: 'text-sky-800',
    glow: 'shadow-[0_8px_22px_-12px_rgba(56,189,248,0.28)]',
    titleColor: 'text-white',
    softText: 'text-sky-300',
  },
  teal: {
    cardBorder: 'border-teal-400/35 hover:border-teal-300/65',
    cardBg: 'bg-gradient-to-br from-teal-400/18 via-[#132c3b]/95 to-[#121f34]/95',
    iconBg: 'bg-teal-500/20 border-teal-400/40 text-teal-200',
    lightCardBorder: 'border-teal-200 hover:border-teal-400',
    lightCardBg: 'bg-gradient-to-br from-teal-50/90 via-white to-cyan-50/60',
    jewelIconBg: 'bg-gradient-to-br from-teal-300 to-cyan-500 text-slate-950 shadow-[0_6px_16px_-3px_rgba(45,212,191,0.42)]',
    badgeBg: 'bg-teal-400/18 border-teal-300/40',
    badgeText: 'text-teal-100',
    lightBadgeBg: 'bg-teal-100 border-teal-300',
    lightBadgeText: 'text-teal-800',
    glow: 'shadow-[0_8px_22px_-12px_rgba(45,212,191,0.28)]',
    titleColor: 'text-white',
    softText: 'text-teal-300',
  },
  amber: {
    cardBorder: 'border-amber-400/35 hover:border-amber-300/65',
    cardBg: 'bg-gradient-to-br from-amber-400/18 via-[#262336]/95 to-[#141d34]/95',
    iconBg: 'bg-amber-500/20 border-amber-400/40 text-amber-200',
    lightCardBorder: 'border-amber-200 hover:border-amber-400',
    lightCardBg: 'bg-gradient-to-br from-amber-50/90 via-white to-orange-50/60',
    jewelIconBg: 'bg-gradient-to-br from-amber-300 to-orange-400 text-slate-950 shadow-[0_6px_16px_-3px_rgba(251,191,36,0.42)]',
    badgeBg: 'bg-amber-400/18 border-amber-300/40',
    badgeText: 'text-amber-100',
    lightBadgeBg: 'bg-amber-100 border-amber-300',
    lightBadgeText: 'text-amber-900',
    glow: 'shadow-[0_8px_22px_-12px_rgba(251,191,36,0.28)]',
    titleColor: 'text-white',
    softText: 'text-amber-300',
  },
  indigo: {
    cardBorder: 'border-indigo-400/35 hover:border-indigo-300/65',
    cardBg: 'bg-gradient-to-br from-indigo-400/20 via-[#1a2244]/95 to-[#121c34]/95',
    iconBg: 'bg-indigo-500/20 border-indigo-400/40 text-indigo-200',
    lightCardBorder: 'border-indigo-200 hover:border-indigo-400',
    lightCardBg: 'bg-gradient-to-br from-indigo-50/90 via-white to-blue-50/60',
    jewelIconBg: 'bg-gradient-to-br from-indigo-400 to-blue-500 text-white shadow-[0_6px_16px_-3px_rgba(129,140,248,0.42)]',
    badgeBg: 'bg-indigo-400/18 border-indigo-300/40',
    badgeText: 'text-indigo-100',
    lightBadgeBg: 'bg-indigo-100 border-indigo-300',
    lightBadgeText: 'text-indigo-800',
    glow: 'shadow-[0_8px_22px_-12px_rgba(129,140,248,0.28)]',
    titleColor: 'text-white',
    softText: 'text-indigo-300',
  },
};
