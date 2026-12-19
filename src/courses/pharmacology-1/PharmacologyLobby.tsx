import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  ChevronLeft,
  Flame,
  GraduationCap,
  Layers,
  Pill,
  Play,
  ShieldCheck,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { UserAvatar } from '../../core/components/UserAvatar';
import { countTotalMedalTiers, getMaxMedalTiers } from '../../core/data/medalsRegistry';
import { getWeakPharm1QuestionIds } from '../../core/services/playerProfile';
import type { AchYakarProfile, Pharm1DifficultyId, Pharm1UnitId } from '../../core/types/platform';
import { PHARM_EXAM_QUESTIONS, PHARM_EXAM_QUESTION_BY_ID } from './data/examQuestions';
import { PHARM_EXTRA_FLASHCARDS } from './data/flashcardExtras';
import { DRUG_MONOGRAPHS } from './data/monographs';
import { PHARM_UNITS } from './data/units';
import { PHARM_DIFFICULTY_LIST } from './types';

interface PharmacologyLobbyProps {
  profile: AchYakarProfile;
  muted: boolean;
  onUnlockAudio: () => void;
  onToggleMute: () => void;
  onOpenProfile: () => void;
  onBackToHub: () => void;
  onStartMedRoom: (difficulty: Pharm1DifficultyId) => void;
  onStartBlitz: () => void;
  onOpenPractice: (unitFilter?: Pharm1UnitId) => void;
  onOpenFlashcards: () => void;
  onOpenMonographs: () => void;
  onOpenLeaderboard: () => void;
}

export const PharmacologyLobby: React.FC<PharmacologyLobbyProps> = ({
  profile,
  muted,
  onUnlockAudio,
  onToggleMute,
  onOpenProfile,
  onBackToHub,
  onStartMedRoom,
  onStartBlitz,
  onOpenPractice,
  onOpenFlashcards,
  onOpenMonographs,
  onOpenLeaderboard,
}) => {
  const [shiftModalOpen, setShiftModalOpen] = useState(false);

  const stats = profile.pharmacology1;
  const pharmMedals = countTotalMedalTiers(profile, 'pharmacology_1');
  const pharmMaxMedals = getMaxMedalTiers('pharmacology_1');
  const weakCount = useMemo(
    () =>
      getWeakPharm1QuestionIds(stats).filter((id) => PHARM_EXAM_QUESTION_BY_ID.has(id)).length,
    [stats]
  );
  const totalFlashcards = DRUG_MONOGRAPHS.length + PHARM_EXTRA_FLASHCARDS.length;

  const weakestUnit = useMemo(() => {
    let worst: { id: Pharm1UnitId; title: string; emoji: string; acc: number } | null = null;
    for (const u of PHARM_UNITS) {
      const entry = stats.unitStats[u.id];
      if (!entry || entry.correct + entry.wrong < 2) continue;
      const acc = Math.round((entry.correct / (entry.correct + entry.wrong)) * 100);
      if (!worst || acc < worst.acc) {
        worst = { id: u.id, title: u.shortTitle, emoji: u.emoji, acc };
      }
    }
    return worst;
  }, [stats.unitStats]);

  const handleChooseDifficulty = (diff: Pharm1DifficultyId) => {
    onUnlockAudio();
    setShiftModalOpen(false);
    onStartMedRoom(diff);
  };

  return (
    <main
      onPointerDown={onUnlockAudio}
      className="relative flex-1 min-h-0 flex flex-col overflow-hidden bg-gradient-to-b from-[#1a1333] via-[#131129] to-[#0c0d1f] text-slate-100"
    >
      {/* Warm Violet + Amber Studio Glow */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 95% 42% at 50% -6%, rgba(167,139,250,0.32) 0%, rgba(251,191,36,0.12) 48%, rgba(12,13,31,0) 80%)',
        }}
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.05) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      />

      {/* Top Navigation Bar */}
      <header className="relative z-10 shrink-0 px-4 pt-3 pb-2 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBackToHub}
          className="inline-flex items-center gap-1.5 px-3 h-8 rounded-full bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.16] text-[11.5px] font-extrabold text-slate-100 active:scale-95 transition-all"
        >
          <ArrowRight className="w-3.5 h-3.5 text-violet-300" />
          <span>חזרה ל-Hub</span>
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onUnlockAudio();
              onToggleMute();
            }}
            aria-label={muted ? 'הפעל סאונד' : 'השתק סאונד'}
            className={`w-8 h-8 rounded-full border flex items-center justify-center active:scale-95 transition-all ${
              muted
                ? 'bg-white/[0.05] border-white/[0.12] text-slate-400'
                : 'bg-emerald-400/20 border-emerald-300/45 text-emerald-200'
            }`}
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={onOpenProfile}
            aria-label="פרופיל שחקן"
            className="p-0.5 rounded-full border border-violet-300/40 bg-white/[0.08] active:scale-95 transition-all"
          >
            <UserAvatar config={profile.avatar} size={28} />
          </button>
        </div>
      </header>

      {/* Scroll-Safe Content Body */}
      <div className="relative z-10 flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pt-1 pb-4 space-y-3">
        {/* Radiant Course Hero Card */}
        <section className="relative rounded-[24px] border border-violet-300/35 bg-gradient-to-br from-[#2a1d54]/95 via-[#1f1742]/95 to-[#161333]/95 p-3.5 overflow-hidden shadow-[0_14px_34px_-12px_rgba(139,92,246,0.45),inset_0_1px_0_rgba(255,255,255,0.14)]">
          <div
            className="pointer-events-none absolute -top-10 -left-8 w-36 h-36 rounded-full blur-2xl opacity-45"
            style={{
              background: 'radial-gradient(circle, rgba(196,181,253,0.6), transparent 70%)',
            }}
          />

          <div className="relative z-10 flex items-center gap-3">
            <div className="w-12 h-12 rounded-[16px] bg-gradient-to-br from-violet-400 via-purple-500 to-fuchsia-600 flex items-center justify-center shrink-0 shadow-[0_6px_18px_-4px_rgba(168,85,247,0.75)]">
              <Pill className="w-6 h-6 text-white" strokeWidth={2.3} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h1 className="text-[22px] font-black tracking-tight leading-none text-white">
                  פרמקולוגיה
                </h1>
                <span className="text-[9.5px] font-black px-2 py-0.5 rounded-full bg-violet-400/20 border border-violet-300/45 text-violet-100">
                  8 יחידות · מאומת קלינית
                </span>
              </div>
              <p className="text-[11px] font-semibold text-violet-200/85 mt-1 leading-snug">
                PK/PD · אוטונומית · יל״ד · אי-ספיקת לב · אריתמיות · IHD ושומנים
              </p>
            </div>
          </div>

          {/* 3 Compact KPI Tiles */}
          <div className="relative z-10 grid grid-cols-3 gap-1.5 mt-3 pt-2.5 border-t border-white/[0.1]">
            <div className="py-1.5 px-2 rounded-xl bg-amber-400/12 border border-amber-300/25 text-center">
              <div className="font-mono-num text-[13px] font-black text-amber-200 leading-none">
                {stats.bestOverallScore.toLocaleString('en-US')}
              </div>
              <div className="text-[9.5px] font-bold text-amber-100/75 mt-0.5">שיא משמרת</div>
            </div>

            <div className="py-1.5 px-2 rounded-xl bg-violet-400/15 border border-violet-300/30 text-center">
              <div className="font-mono-num text-[13px] font-black text-violet-100 leading-none">
                {pharmMedals}/{pharmMaxMedals}
              </div>
              <div className="text-[9.5px] font-bold text-violet-200/75 mt-0.5">מדליות קורס</div>
            </div>

            <div className="py-1.5 px-2 rounded-xl bg-emerald-400/12 border border-emerald-300/25 text-center">
              <div className="font-mono-num text-[13px] font-black text-emerald-200 leading-none">
                {stats.bestExamSimScore > 0 ? `${stats.bestExamSimScore}` : '—'}
              </div>
              <div className="text-[9.5px] font-bold text-emerald-100/75 mt-0.5">שיא סימולטור</div>
            </div>
          </div>
        </section>

        {/* Primary Flagship Game CTA: משמרת חדר התרופות */}
        <button
          type="button"
          onClick={() => {
            onUnlockAudio();
            setShiftModalOpen(true);
          }}
          className="group relative w-full rounded-[22px] p-4 text-right overflow-hidden bg-gradient-to-l from-violet-500 via-purple-500 to-fuchsia-500 border border-violet-200/50 shadow-[0_14px_30px_-8px_rgba(168,85,247,0.65)] active:scale-[0.98] transition-all"
        >
          <div className="pointer-events-none absolute -left-6 -bottom-6 w-28 h-28 rounded-full bg-amber-300/25 blur-xl" />
          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-950/30 border border-white/25 text-[9.5px] font-black text-amber-200 mb-1.5">
                <Sparkles className="w-3 h-3" />
                <span>משחק הדגל · 3 סוגי סבבים + בוסים</span>
              </div>
              <h2 className="text-[18px] font-black text-white leading-tight">
                משמרת חדר התרופות
              </h2>
              <p className="text-[11px] font-bold text-violet-50/90 mt-1 leading-snug">
                מה יקרה עכשיו? · אשר או עצור פקודה! · שליפת בקבוקון ובוסי PK ואנטידוט
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-sm border border-white/30 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Play className="w-6 h-6 fill-white text-white translate-x-[-1px]" />
            </div>
          </div>
        </button>

        {/* 2x2 Secondary Modes Grid */}
        <div className="grid grid-cols-2 gap-2.5">
          {/* Practice + 50Q Exam Simulator */}
          <button
            type="button"
            onClick={() => {
              onUnlockAudio();
              onOpenPractice();
            }}
            className="rounded-[20px] p-3.5 text-right bg-gradient-to-br from-sky-500/20 via-[#1a2240]/95 to-[#131932]/95 border border-sky-400/35 hover:border-sky-300/60 flex flex-col justify-between min-h-[116px] active:scale-[0.97] transition-all shadow-md"
          >
            <div className="flex items-center justify-between">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center shadow-md">
                <GraduationCap className="w-5 h-5 text-white" />
              </div>
              {weakCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-rose-500/25 border border-rose-400/50 text-[9px] font-black text-rose-200">
                  {weakCount} חולשות
                </span>
              )}
            </div>
            <div className="mt-2.5">
              <h3 className="text-[13.5px] font-black text-white leading-tight">
                תרגול וסימולטור
              </h3>
              <p className="text-[10.5px] font-semibold text-sky-200/80 mt-0.5 leading-snug">
                {PHARM_EXAM_QUESTIONS.length} שאלות · מבחן 50 שאלות
              </p>
            </div>
          </button>

          {/* 3D Flashcards */}
          <button
            type="button"
            onClick={() => {
              onUnlockAudio();
              onOpenFlashcards();
            }}
            className="rounded-[20px] p-3.5 text-right bg-gradient-to-br from-emerald-500/20 via-[#142736]/95 to-[#101d2b]/95 border border-emerald-400/35 hover:border-emerald-300/60 flex flex-col justify-between min-h-[116px] active:scale-[0.97] transition-all shadow-md"
          >
            <div className="flex items-center justify-between">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center shadow-md">
                <Layers className="w-5 h-5 text-white" />
              </div>
              <span className="px-2 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-300/40 text-[9px] font-black text-emerald-100">
                3D Flip
              </span>
            </div>
            <div className="mt-2.5">
              <h3 className="text-[13.5px] font-black text-white leading-tight">כרטיסיות 3D</h3>
              <p className="text-[10.5px] font-semibold text-emerald-200/80 mt-0.5 leading-snug">
                {totalFlashcards} כרטיסיות · תרופות, קולטנים ו-PK
              </p>
            </div>
          </button>

          {/* Fast Monograph Dictionary */}
          <button
            type="button"
            onClick={() => {
              onUnlockAudio();
              onOpenMonographs();
            }}
            className="rounded-[20px] p-3.5 text-right bg-gradient-to-br from-amber-500/18 via-[#261f33]/95 to-[#1a1628]/95 border border-amber-400/35 hover:border-amber-300/60 flex flex-col justify-between min-h-[108px] active:scale-[0.97] transition-all shadow-md"
          >
            <div className="flex items-center justify-between">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-md">
                <BookOpen className="w-5 h-5 text-slate-950" />
              </div>
              <span className="px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-[9px] font-black text-amber-100">
                חיפוש מהיר
              </span>
            </div>
            <div className="mt-2">
              <h3 className="text-[13.5px] font-black text-white leading-tight">
                מילון מונוגרפיות
              </h3>
              <p className="text-[10.5px] font-semibold text-amber-100/80 mt-0.5 leading-snug">
                {DRUG_MONOGRAPHS.length} כרטיסי תרופות · כרטיסים מלאים
              </p>
            </div>
          </button>

          {/* Course 3D Podium */}
          <button
            type="button"
            onClick={() => {
              onUnlockAudio();
              onOpenLeaderboard();
            }}
            className="rounded-[20px] p-3.5 text-right bg-gradient-to-br from-fuchsia-500/18 via-[#241838]/95 to-[#17122a]/95 border border-fuchsia-400/35 hover:border-fuchsia-300/60 flex flex-col justify-between min-h-[108px] active:scale-[0.97] transition-all shadow-md"
          >
            <div className="flex items-center justify-between">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-fuchsia-400 to-purple-600 flex items-center justify-center shadow-md">
                <Trophy className="w-5 h-5 text-white" />
              </div>
              <span className="px-2 py-0.5 rounded-full bg-fuchsia-400/20 border border-fuchsia-300/40 text-[9px] font-black text-fuchsia-100">
                פודיום 3D
              </span>
            </div>
            <div className="mt-2">
              <h3 className="text-[13.5px] font-black text-white leading-tight">
                פודיום פרמקולוגיה
              </h3>
              <p className="text-[10.5px] font-semibold text-fuchsia-100/80 mt-0.5 leading-snug">
                שיאי המשמרת שלך ושל הכיתה
              </p>
            </div>
          </button>
        </div>

        {/* Optional Smart Recommendation Banner (Weakest Unit or Quick Blitz Shortcut) */}
        {weakestUnit ? (
          <button
            type="button"
            onClick={() => onOpenPractice(weakestUnit.id)}
            className="w-full rounded-2xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.12] px-3.5 py-2.5 flex items-center justify-between gap-2 text-right active:scale-[0.98] transition-all"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="text-lg shrink-0">{weakestUnit.emoji}</span>
              <div className="min-w-0">
                <div className="text-[11px] font-black text-amber-200">
                  המלצת חיזוק אישית ({weakestUnit.acc}% דיוק)
                </div>
                <div className="text-[10.5px] font-semibold text-slate-300 truncate">
                  כדאי לתרגל את יחידת {weakestUnit.title}
                </div>
              </div>
            </div>
            <ChevronLeft className="w-4 h-4 text-slate-400 shrink-0" />
          </button>
        ) : (
          <div className="rounded-2xl bg-white/[0.05] border border-white/[0.1] px-3.5 py-2.5 flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-emerald-300 shrink-0" />
            <p className="text-[10.5px] font-semibold text-slate-300 leading-snug">
              כלל ברזל במשמרת: 3 לבבות שווים לכולם בכל הרמות, ומטבעות שנצברים עוברים ישר לחנות הדמות!
            </p>
          </div>
        )}
      </div>

      {/* Difficulty + Blitz 60s Picker Modal */}
      {shiftModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-3"
          onClick={() => setShiftModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-[26px] bg-gradient-to-b from-[#201942] to-[#13112a] border border-violet-300/35 p-4 shadow-2xl space-y-3"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-[17px] font-black text-white">בחירת רמת משמרת</h2>
                <p className="text-[11px] font-semibold text-violet-200/80">
                  3 לבבות בכל הרמות · ככל שהרמה גבוהה יותר, הניקוד מוכפל!
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShiftModalOpen(false)}
                aria-label="סגור"
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              {PHARM_DIFFICULTY_LIST.map((diff) => {
                const best = stats.bestScoreByDifficulty[diff.id] ?? 0;
                const accentClass =
                  diff.id === 'student'
                    ? 'border-emerald-400/40 bg-emerald-500/10 hover:bg-emerald-500/20'
                    : diff.id === 'ward_nurse'
                      ? 'border-violet-400/45 bg-violet-500/15 hover:bg-violet-500/25'
                      : 'border-amber-400/50 bg-amber-500/15 hover:bg-amber-500/25';
                const badgeClass =
                  diff.id === 'student'
                    ? 'bg-emerald-400/20 text-emerald-200'
                    : diff.id === 'ward_nurse'
                      ? 'bg-violet-400/25 text-violet-100'
                      : 'bg-amber-400/25 text-amber-200';
                return (
                  <button
                    key={diff.id}
                    type="button"
                    onClick={() => handleChooseDifficulty(diff.id)}
                    className={`w-full rounded-2xl border p-3 text-right flex items-center justify-between gap-2 active:scale-[0.98] transition-all ${accentClass}`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[14px] font-black text-white">{diff.label}</span>
                        <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${badgeClass}`}>
                          ניקוד {diff.multiplierLabel}
                        </span>
                        <span className="text-[10px] font-bold text-slate-300 font-mono-num">
                          {diff.secondsPerRound} שנ׳
                        </span>
                      </div>
                      <p className="text-[10.5px] font-semibold text-slate-300 mt-0.5">
                        {diff.description}
                      </p>
                      {best > 0 && (
                        <div className="inline-flex items-center gap-1 text-[10px] font-extrabold text-amber-200 mt-1">
                          <Award className="w-3 h-3" />
                          <span>שיא אישי: {best.toLocaleString('en-US')}</span>
                        </div>
                      )}
                    </div>
                    <ChevronLeft className="w-4 h-4 text-slate-300 shrink-0" />
                  </button>
                );
              })}
            </div>

            {/* Divider + 60s Blitz Fast Mode */}
            <div className="pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => {
                  onUnlockAudio();
                  setShiftModalOpen(false);
                  onStartBlitz();
                }}
                className="w-full rounded-2xl bg-gradient-to-l from-amber-400 via-orange-400 to-rose-400 text-slate-950 p-3 flex items-center justify-between gap-2 shadow-lg active:scale-[0.98] transition-all"
              >
                <div className="flex items-center gap-2.5 text-right">
                  <div className="w-9 h-9 rounded-xl bg-slate-950/15 flex items-center justify-center shrink-0">
                    <Zap className="w-5 h-5 fill-slate-950 text-slate-950" />
                  </div>
                  <div>
                    <div className="text-[13.5px] font-black leading-tight flex items-center gap-1.5">
                      <span>בזק פרמקולוגיה · 60 שניות</span>
                      <Flame className="w-3.5 h-3.5" />
                    </div>
                    <div className="text-[10.5px] font-extrabold text-slate-900/80">
                      שליפה מהירה ללא הפסקה · שיא:{' '}
                      {stats.blitzBestScore > 0
                        ? `${stats.blitzBestScore.toLocaleString('en-US')} (${stats.blitzBestCleared} מקרים)`
                        : 'טרם נקבע'}
                    </div>
                  </div>
                </div>
                <ChevronLeft className="w-4 h-4 shrink-0" />
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
