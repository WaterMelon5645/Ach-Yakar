import React, { useState } from 'react';
import {
  Award,
  ChevronLeft,
  Clock,
  Coins,
  Flame,
  GraduationCap,
  HelpCircle,
  Moon,
  Palette,
  Play,
  ShoppingBag,
  Sparkles,
  Sun,
  Trophy,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ACTIVE_COURSES, COURSES, COURSE_ACCENT_STYLES, COURSE_BY_ID } from '../data/courses';
import { countTotalMedalTiers, getMaxMedalTiers } from '../data/medalsRegistry';
import type {
  AchYakarProfile,
  ChallengeInfo,
  CourseId,
  CourseMetadata,
} from '../types/platform';
import { AkMonogram } from './AkMonogram';
import { ComingSoonCourseModal } from './ComingSoonCourseModal';
import { CourseIcon } from './CourseIcon';
import { GoldenStethoscopeLogo } from './GoldenStethoscopeLogo';
import { HubGuideModal } from './HubGuideModal';
import { UserAvatar } from './UserAvatar';

export type HubTheme = 'dark' | 'light' | 'pink';

interface HubHomeScreenProps {
  profile: AchYakarProfile;
  challenge: ChallengeInfo | null;
  muted: boolean;
  hubTheme: HubTheme;
  onUnlockAudio: () => void;
  onToggleMute: () => void;
  onCycleHubTheme: () => void;
  onOpenProfile: () => void;
  onOpenMedals: () => void;
  onOpenCosmeticsShop: () => void;
  onOpenLeaderboard: () => void;
  onOpenCourse: (courseId: CourseId) => void;
}

export const HubHomeScreen: React.FC<HubHomeScreenProps> = ({
  profile,
  challenge,
  muted,
  hubTheme,
  onUnlockAudio,
  onToggleMute,
  onCycleHubTheme,
  onOpenProfile,
  onOpenMedals,
  onOpenCosmeticsShop,
  onOpenLeaderboard,
  onOpenCourse,
}) => {
  const [previewCourse, setPreviewCourse] = useState<CourseMetadata | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);

  const isLight = hubTheme === 'light';
  const isPink = hubTheme === 'pink';
  const isBrightSurface = isLight || isPink;

  const totalMedals = countTotalMedalTiers(profile);
  const maxMedals = getMaxMedalTiers();

  const handleCourseClick = (course: CourseMetadata) => {
    onUnlockAudio();
    if (course.status === 'active') {
      onOpenCourse(course.id);
    } else {
      setPreviewCourse(course);
    }
  };

  const continueCourseId: CourseId = profile.lastVisitedCourse ?? 'internal_med_1';
  const continueLabel =
    continueCourseId === 'internal_med_1'
      ? 'פנימית · קרדיולוגיה'
      : COURSE_BY_ID[continueCourseId].shortTitle;
  const greetingName = profile.displayName ? `היי, ${profile.displayName}` : 'הפרופיל שלי';

  const rootBg = isLight
    ? 'bg-gradient-to-b from-[#f4f7fc] via-[#eef4fb] to-[#e9f0f8] text-slate-900'
    : isPink
      ? 'bg-gradient-to-b from-[#fff5f8] via-[#fdecf2] to-[#fbe4ec] text-slate-900'
      : 'bg-gradient-to-b from-[#13223e] via-[#101c34] to-[#0c1528] text-slate-100';

  const themeBadgeLabel = isLight ? 'בהיר' : isPink ? 'ורוד' : 'לילה';

  return (
    <main
      onPointerDown={onUnlockAudio}
      className={`relative flex-1 min-h-0 flex flex-col overflow-hidden transition-colors duration-300 ${rootBg}`}
    >
      {/* Warm Radiant Studio Lighting (eliminates gloomy flat black!) */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: isLight
            ? 'radial-gradient(ellipse 95% 40% at 50% -6%, rgba(251,191,36,0.22) 0%, rgba(56,189,248,0.12) 45%, rgba(244,247,252,0) 78%)'
            : isPink
              ? 'radial-gradient(ellipse 95% 40% at 50% -6%, rgba(244,114,182,0.25) 0%, rgba(251,191,36,0.15) 45%, rgba(255,245,248,0) 78%)'
              : 'radial-gradient(ellipse 100% 42% at 50% -6%, rgba(251,191,36,0.24) 0%, rgba(56,189,248,0.12) 46%, rgba(16,28,52,0) 80%)',
        }}
      />
      {/* Subtle warm dot pattern */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: isBrightSurface
            ? 'radial-gradient(rgba(15,23,42,0.06) 1px, transparent 1px)'
            : 'radial-gradient(rgba(255,255,255,0.055) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      />

      {/* ================= TOP FIXED HEADER ZONE ================= */}
      <div className="relative z-10 shrink-0 px-4 pt-3 pb-2 space-y-2.5">
        {/* 1. Top Navigation Strip */}
        <header className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenProfile();
            }}
            className={`inline-flex items-center gap-2 pl-3 pr-1 py-1 rounded-full border backdrop-blur-md transition-all active:scale-95 min-w-0 max-w-[58%] shadow-sm ${
              isBrightSurface
                ? 'bg-white/90 hover:bg-white border-slate-200/90 text-slate-800'
                : 'bg-white/[0.09] hover:bg-white/[0.14] border-white/[0.18] text-white'
            }`}
          >
            <UserAvatar config={profile.avatar} size={24} />
            <span className="text-[11.5px] font-extrabold truncate">{greetingName}</span>
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onCycleHubTheme();
              }}
              aria-label="החלף ערכת צבעים"
              className={`inline-flex items-center gap-1 px-2.5 h-8 rounded-full border text-[10.5px] font-extrabold backdrop-blur-md transition-all active:scale-95 shadow-sm ${
                isLight
                  ? 'bg-amber-100 border-amber-300 text-amber-900'
                  : isPink
                    ? 'bg-rose-200/90 border-rose-300 text-rose-950'
                    : 'bg-amber-400/15 hover:bg-amber-400/25 border-amber-300/40 text-amber-100'
              }`}
            >
              {isLight ? (
                <Sun className="w-3.5 h-3.5 text-amber-600" />
              ) : isPink ? (
                <Palette className="w-3.5 h-3.5 text-rose-600" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-amber-300" />
              )}
              <span>{themeBadgeLabel}</span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setGuideOpen(true);
              }}
              aria-label="איך עובד אח יקר"
              className={`w-8 h-8 rounded-full border flex items-center justify-center backdrop-blur-md transition-all active:scale-95 shadow-sm ${
                isBrightSurface
                  ? 'bg-white/90 hover:bg-white border-slate-200/90 text-slate-600 hover:text-amber-600'
                  : 'bg-white/[0.08] hover:bg-white/[0.14] border-white/[0.16] text-slate-200 hover:text-amber-200'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onUnlockAudio();
                onToggleMute();
              }}
              aria-label={muted ? 'הפעל סאונד' : 'השתק סאונד'}
              className={`w-8 h-8 rounded-full border flex items-center justify-center backdrop-blur-md transition-all active:scale-95 shadow-sm ${
                muted
                  ? isBrightSurface
                    ? 'bg-white/75 border-slate-200 text-slate-400'
                    : 'bg-white/[0.05] border-white/[0.12] text-slate-400'
                  : isBrightSurface
                    ? 'bg-emerald-100 border-emerald-300 text-emerald-700'
                    : 'bg-emerald-400/20 border-emerald-300/45 text-emerald-200'
              }`}
            >
              {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
          </div>
        </header>

        {/* Optional Incoming Challenge Banner */}
        {challenge && (
          <div className="rounded-2xl bg-gradient-to-l from-amber-500/25 via-orange-500/20 to-rose-500/25 border border-amber-400/60 px-3 py-1.5 flex items-center justify-center gap-2">
            <Flame className="w-4 h-4 text-amber-400 shrink-0 animate-pulse" />
            <span
              className={`text-[11px] font-extrabold text-center ${
                isBrightSurface ? 'text-amber-950' : 'text-amber-100'
              }`}
            >
              {challenge.challenger} איתגר אותך לעבור{' '}
              <span className="font-mono-num font-black">
                {challenge.targetScore.toLocaleString('en-US')}
              </span>{' '}
              נק׳!
            </span>
          </div>
        )}

        {/* 2. Warm Luminous Flagship Hero Card (combines Logo + Title + Unified KPIs) */}
        <section
          className={`relative rounded-[24px] border p-3 overflow-hidden shadow-lg ${
            isLight
              ? 'bg-white/95 border-amber-200/90 shadow-[0_10px_30px_-12px_rgba(245,158,11,0.22)]'
              : isPink
                ? 'bg-white/90 border-rose-200/90 shadow-[0_10px_30px_-12px_rgba(244,63,94,0.18)]'
                : 'bg-gradient-to-br from-[#1d3054]/95 via-[#182745]/95 to-[#13203b]/95 border-amber-300/30 shadow-[0_12px_32px_-12px_rgba(251,191,36,0.25),inset_0_1px_0_rgba(255,255,255,0.14)]'
          }`}
        >
          {/* Warm top sunlight gleam inside hero card */}
          <div
            className="pointer-events-none absolute -top-12 -right-8 w-40 h-40 rounded-full blur-2xl opacity-35"
            style={{
              background: isPink
                ? 'radial-gradient(circle, rgba(244,114,182,0.55), transparent 70%)'
                : 'radial-gradient(circle, rgba(251,191,36,0.55), transparent 70%)',
            }}
          />

          <div className="relative z-10 flex items-center gap-3">
            {/* Radiant Golden Stethoscope Jewel Medallion */}
            <div
              className={`relative p-[2px] rounded-[18px] shrink-0 shadow-md ${
                isBrightSurface
                  ? 'bg-gradient-to-br from-amber-300 via-yellow-400 to-amber-500'
                  : 'bg-gradient-to-br from-amber-200 via-amber-400 to-amber-700'
              }`}
            >
              <div
                className={`w-[50px] h-[50px] rounded-[16px] flex items-center justify-center ${
                  isBrightSurface
                    ? 'bg-gradient-to-br from-[#1c2b48] to-[#0f1a30]'
                    : 'bg-gradient-to-br from-[#1b2b4a] to-[#0f192e]'
                }`}
              >
                <GoldenStethoscopeLogo size={38} />
              </div>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h1
                  className={`text-[25px] font-black tracking-tight leading-none ${
                    isBrightSurface
                      ? 'bg-gradient-to-l from-amber-600 via-amber-700 to-slate-900 bg-clip-text text-transparent'
                      : 'bg-gradient-to-b from-white via-amber-50 to-amber-300 bg-clip-text text-transparent'
                  }`}
                >
                  אח יקר
                </h1>
                <span
                  className={`text-[9.5px] font-extrabold px-2 py-0.5 rounded-full border ${
                    isBrightSurface
                      ? 'bg-amber-50 border-amber-300 text-amber-800'
                      : 'bg-amber-400/18 border-amber-300/45 text-amber-200'
                  }`}
                >
                  סיעוד ישראל ✨
                </span>
              </div>
              <p
                className={`text-[11.5px] font-semibold mt-1 leading-none ${
                  isBrightSurface ? 'text-slate-500' : 'text-slate-300'
                }`}
              >
                לומדים חכם, מתרגלים קלינית ושולטים במחלקה
              </p>
            </div>
          </div>

          {/* Crisp Elevated KPI Strip inside the Hero Card */}
          <div
            className={`relative z-10 grid grid-cols-3 gap-1.5 mt-2.5 pt-2.5 border-t ${
              isBrightSurface ? 'border-slate-100' : 'border-white/[0.1]'
            }`}
          >
            <button
              type="button"
              onClick={onOpenCosmeticsShop}
              className={`py-1.5 px-2 rounded-xl flex items-center justify-center gap-1.5 transition-all active:scale-95 ${
                isBrightSurface
                  ? 'bg-amber-50 hover:bg-amber-100/80 border border-amber-200/80'
                  : 'bg-amber-400/12 hover:bg-amber-400/20 border border-amber-300/25'
              }`}
            >
              <Coins
                className={`w-3.5 h-3.5 shrink-0 ${
                  isBrightSurface ? 'text-amber-600' : 'text-amber-300'
                }`}
              />
              <span
                className={`font-mono-num text-[12px] font-black leading-none ${
                  isBrightSurface ? 'text-amber-900' : 'text-amber-100'
                }`}
              >
                {profile.bankCoins.toLocaleString('en-US')}
              </span>
              <span
                className={`text-[9.5px] font-bold leading-none ${
                  isBrightSurface ? 'text-amber-700/80' : 'text-amber-200/75'
                }`}
              >
                קופה
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenMedals}
              className={`py-1.5 px-2 rounded-xl flex items-center justify-center gap-1.5 transition-all active:scale-95 ${
                isBrightSurface
                  ? 'bg-emerald-50 hover:bg-emerald-100/80 border border-emerald-200/80'
                  : 'bg-emerald-400/12 hover:bg-emerald-400/20 border border-emerald-300/25'
              }`}
            >
              <Award
                className={`w-3.5 h-3.5 shrink-0 ${
                  isBrightSurface ? 'text-emerald-600' : 'text-emerald-300'
                }`}
              />
              <span
                className={`font-mono-num text-[12px] font-black leading-none ${
                  isBrightSurface ? 'text-emerald-900' : 'text-emerald-100'
                }`}
              >
                {totalMedals}/{maxMedals}
              </span>
              <span
                className={`text-[9.5px] font-bold leading-none ${
                  isBrightSurface ? 'text-emerald-700/80' : 'text-emerald-200/75'
                }`}
              >
                מדליות
              </span>
            </button>

            <div
              className={`py-1.5 px-2 rounded-xl flex items-center justify-center gap-1.5 ${
                isBrightSurface
                  ? 'bg-sky-50 border border-sky-200/80'
                  : 'bg-sky-400/12 border border-sky-300/25'
              }`}
            >
              <GraduationCap
                className={`w-3.5 h-3.5 shrink-0 ${
                  isBrightSurface ? 'text-sky-600' : 'text-sky-300'
                }`}
              />
              <span
                className={`font-mono-num text-[12px] font-black leading-none ${
                  isBrightSurface ? 'text-sky-900' : 'text-sky-100'
                }`}
              >
                {ACTIVE_COURSES.length}/{COURSES.length}
              </span>
              <span
                className={`text-[9.5px] font-bold leading-none ${
                  isBrightSurface ? 'text-sky-700/80' : 'text-sky-200/75'
                }`}
              >
                פעיל
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* ================= MIDDLE SCROLL-SAFE VIBRANT 2x3 COURSE GRID ================= */}
      <section className="relative z-10 flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pt-1 pb-2">
        <div className="flex items-center justify-between px-0.5 mb-2">
          <span
            className={`text-[12px] font-black tracking-tight ${
              isBrightSurface ? 'text-slate-800' : 'text-white'
            }`}
          >
            הקורסים שלך בתואר
          </span>
          <span
            className={`text-[10px] font-bold ${
              isBrightSurface ? 'text-slate-500' : 'text-slate-400'
            }`}
          >
            בחר/י מחלקה להתחיל
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {COURSES.map((course) => {
            const style = COURSE_ACCENT_STYLES[course.accent];
            const isActive = course.status === 'active';
            const isNext = course.id === 'surgical_1';
            const isVioletActive = isActive && course.accent === 'violet';
            const courseMedals = isActive ? countTotalMedalTiers(profile, course.id) : 0;
            const courseMaxMedals = isActive ? getMaxMedalTiers(course.id) : 0;
            const medalPct =
              courseMaxMedals > 0 ? Math.round((courseMedals / courseMaxMedals) * 100) : 0;

            return (
              <button
                key={course.id}
                type="button"
                onClick={() => handleCourseClick(course)}
                className={`group relative rounded-[20px] border p-3 text-right flex flex-col justify-between min-h-[104px] transition-all duration-200 active:scale-[0.97] overflow-hidden ${
                  isBrightSurface
                    ? `${style.lightCardBg} ${style.lightCardBorder} shadow-[0_6px_18px_-8px_rgba(15,23,42,0.14)]`
                    : `${style.cardBg} ${style.cardBorder} ${style.glow} shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]`
                }`}
              >
                {/* Delicate Course Watermark on Active Cards */}
                {isActive && course.id === 'internal_med_1' && (
                  <svg
                    viewBox="0 0 140 40"
                    fill="none"
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-1 left-0 w-full h-10 opacity-[0.18]"
                  >
                    <path
                      d="M0 24H36L43 17L50 32L59 8L67 28L74 24H140"
                      stroke={isBrightSurface ? '#059669' : '#34d399'}
                      strokeWidth="2.3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}

                {isActive && course.id === 'pharmacology_1' && (
                  <svg
                    viewBox="0 0 140 44"
                    fill="none"
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-1 left-0 w-full h-11 opacity-[0.2]"
                  >
                    <path
                      d="M0 32C24 32 30 10 54 10C78 10 88 28 112 28C124 28 132 22 140 18"
                      stroke={isBrightSurface ? '#7c3aed' : '#c4b5fd'}
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                    <circle cx="54" cy="10" r="3" fill={isBrightSurface ? '#7c3aed' : '#c4b5fd'} />
                    <circle cx="112" cy="28" r="2.5" fill={isBrightSurface ? '#7c3aed' : '#c4b5fd'} />
                  </svg>
                )}

                {/* Top Row: Vibrant Solid Jewel Icon + Friendly Status Pill */}
                <div className="relative z-10 flex items-center justify-between gap-2">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${style.jewelIconBg}`}
                  >
                    <CourseIcon courseId={course.id} className="w-[18px] h-[18px]" strokeWidth={2.3} />
                  </div>

                  {isActive ? (
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[9.5px] font-black shrink-0 ${
                        isVioletActive
                          ? isBrightSurface
                            ? 'bg-violet-100 border-violet-300 text-violet-800'
                            : 'bg-violet-400/25 border-violet-300/55 text-violet-100'
                          : isBrightSurface
                            ? 'bg-emerald-100 border-emerald-300 text-emerald-800'
                            : 'bg-emerald-400/20 border-emerald-300/50 text-emerald-100'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full animate-pulse ${
                          isVioletActive ? 'bg-violet-300' : 'bg-emerald-400'
                        }`}
                      />
                      פתוח
                    </span>
                  ) : isNext ? (
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[9px] font-black shrink-0 ${
                        isBrightSurface
                          ? 'bg-sky-100 border-sky-300 text-sky-800'
                          : 'bg-sky-400/20 border-sky-300/45 text-sky-100'
                      }`}
                    >
                      <Sparkles className="w-2.5 h-2.5" />
                      הבא
                    </span>
                  ) : (
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[9px] font-bold shrink-0 ${
                        isBrightSurface
                          ? `${style.lightBadgeBg} ${style.lightBadgeText}`
                          : `${style.badgeBg} ${style.badgeText}`
                      }`}
                    >
                      <Clock className="w-2.5 h-2.5" />
                      בקרוב
                    </span>
                  )}
                </div>

                {/* Bottom Block: Crisp Title + Single-Line Subtitle */}
                <div className="relative z-10 mt-2.5 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <h2
                      className={`text-[13.5px] font-black leading-tight tracking-tight truncate ${
                        isBrightSurface ? 'text-slate-900' : 'text-white'
                      }`}
                    >
                      {course.shortTitle}
                    </h2>
                    {isActive && (
                      <ChevronLeft
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isVioletActive
                            ? isBrightSurface
                              ? 'text-violet-600'
                              : 'text-violet-300'
                            : isBrightSurface
                              ? 'text-emerald-600'
                              : 'text-emerald-300'
                        }`}
                      />
                    )}
                  </div>
                  <p
                    className={`text-[10.5px] font-semibold mt-0.5 truncate ${
                      isBrightSurface ? 'text-slate-500' : 'text-slate-300/85'
                    }`}
                  >
                    {course.compactMeta}
                  </p>
                </div>

                {/* Delicate Active Progress Hairline */}
                {isActive && (
                  <div
                    className={`absolute inset-x-0 bottom-0 h-[3.5px] ${
                      isBrightSurface
                        ? isVioletActive
                          ? 'bg-violet-100'
                          : 'bg-emerald-100'
                        : 'bg-slate-950/60'
                    }`}
                  >
                    <div
                      className={`h-full transition-all ${
                        isVioletActive
                          ? 'bg-gradient-to-l from-violet-400 to-fuchsia-300'
                          : 'bg-gradient-to-l from-emerald-400 to-teal-300'
                      }`}
                      style={{ width: `${Math.max(14, medalPct)}%` }}
                    />
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* ================= BOTTOM FIXED DOCK ZONE ================= */}
      <footer
        className={`relative z-10 shrink-0 px-4 pt-2 pb-2.5 border-t space-y-2 backdrop-blur-lg ${
          isLight
            ? 'bg-white/85 border-slate-200/80'
            : isPink
              ? 'bg-white/80 border-rose-200/80'
              : 'bg-[#0e192e]/95 border-white/[0.1]'
        }`}
      >
        {/* Warm Radiant Primary Quick-Resume CTA */}
        <button
          type="button"
          onClick={() => {
            onUnlockAudio();
            onOpenCourse(continueCourseId);
          }}
          className="w-full py-2.5 px-3.5 rounded-2xl bg-gradient-to-l from-amber-400 via-yellow-300 to-amber-300 text-slate-950 font-black text-[13px] flex items-center justify-between shadow-[0_8px_22px_-6px_rgba(245,158,11,0.55)] active:scale-[0.98] transition-all"
        >
          <span className="flex items-center gap-2 min-w-0">
            <span className="w-6 h-6 rounded-full bg-slate-950/15 flex items-center justify-center shrink-0">
              <Play className="w-3.5 h-3.5 fill-slate-950 translate-x-[-0.5px]" />
            </span>
            <span className="truncate">המשך לתרגול · {continueLabel}</span>
          </span>
          <ChevronLeft className="w-4 h-4 shrink-0" />
        </button>

        {/* Elevated Glass Navigation Dock */}
        <nav
          aria-label="ניווט ראשי"
          className={`grid grid-cols-3 gap-1.5 p-1 rounded-2xl border shadow-sm ${
            isBrightSurface
              ? 'bg-slate-100/90 border-slate-200/90'
              : 'bg-[#172644]/90 border-white/[0.14]'
          }`}
        >
          <button
            type="button"
            onClick={onOpenLeaderboard}
            className={`py-1.5 rounded-xl flex items-center justify-center gap-1.5 text-[11.5px] font-extrabold transition-all active:scale-95 ${
              isBrightSurface
                ? 'bg-white hover:bg-amber-50 text-slate-800 shadow-sm'
                : 'hover:bg-white/[0.08] text-slate-100'
            }`}
          >
            <Trophy
              className={`w-4 h-4 shrink-0 ${
                isBrightSurface ? 'text-amber-500' : 'text-amber-300'
              }`}
            />
            <span>פודיום</span>
          </button>

          <button
            type="button"
            onClick={onOpenCosmeticsShop}
            className={`py-1.5 rounded-xl flex items-center justify-center gap-1.5 text-[11.5px] font-extrabold transition-all active:scale-95 ${
              isBrightSurface
                ? 'bg-white hover:bg-sky-50 text-slate-800 shadow-sm'
                : 'hover:bg-white/[0.08] text-slate-100'
            }`}
          >
            <ShoppingBag
              className={`w-4 h-4 shrink-0 ${
                isBrightSurface ? 'text-sky-500' : 'text-sky-300'
              }`}
            />
            <span>חנות דמות</span>
          </button>

          <button
            type="button"
            onClick={onOpenProfile}
            className={`py-1.5 rounded-xl flex items-center justify-center gap-1.5 text-[11.5px] font-extrabold transition-all active:scale-95 ${
              isBrightSurface
                ? 'bg-white hover:bg-emerald-50 text-slate-800 shadow-sm'
                : 'hover:bg-white/[0.08] text-slate-100'
            }`}
          >
            <User
              className={`w-4 h-4 shrink-0 ${
                isBrightSurface ? 'text-emerald-600' : 'text-emerald-300'
              }`}
            />
            <span>פרופיל</span>
          </button>
        </nav>

        {/* Discreet Footer Row + AK Straw Hat Credit */}
        <div className="flex items-center justify-between px-1">
          <span
            className={`text-[9.5px] font-semibold tracking-wide ${
              isBrightSurface ? 'text-slate-400' : 'text-slate-400/80'
            }`}
          >
            אח יקר · פלטפורמת לימוד לסיעוד
          </span>
          <AkMonogram />
        </div>
      </footer>

      {previewCourse && (
        <ComingSoonCourseModal
          course={previewCourse}
          onClose={() => setPreviewCourse(null)}
        />
      )}

      {guideOpen && <HubGuideModal onClose={() => setGuideOpen(false)} />}
    </main>
  );
};
