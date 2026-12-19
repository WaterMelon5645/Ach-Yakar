import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ReportIssueButton } from '../../../../../core/components/ReportIssueButton';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Flame,
  Home,
  Infinity as InfinityIcon,
  ListChecks,
  Pill,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import { MEDICATION_QUESTIONS, PHARM_CATEGORIES } from '../data/medicationsData';
import { hapticsEngine } from '../engine/haptics';
import { soundEngine } from '../engine/sound';
import {
  depositBankCoins,
  getWeakPharmQuestionIds,
  recordPharmacologyAttempt,
} from '../services/playerProfile';
import {
  MedalUnlockEvent,
  PharmCategoryId,
  PharmOption,
  PharmQuestion,
  PlayerProfile,
} from '../types/game';
import { MedalCelebration } from './MetallicMedal';

interface PharmacologyModeScreenProps {
  profile: PlayerProfile;
  muted: boolean;
  onToggleMute: () => void;
  onProfileUpdated: (profile: PlayerProfile) => void;
  onExit: () => void;
}

type SessionMode = 'set10' | 'infinite';
type AnswerPhase = 'answering' | 'wrong_flash' | 'wrong_explain' | 'correct';

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const QUESTIONS_BY_ID = new Map<string, PharmQuestion>(
  MEDICATION_QUESTIONS.map((q) => [q.id, q])
);

const SET_LENGTH = 10;

export const PharmacologyModeScreen: React.FC<PharmacologyModeScreenProps> = ({
  profile,
  muted,
  onToggleMute,
  onProfileUpdated,
  onExit,
}) => {
  const [category, setCategory] = useState<PharmCategoryId>('all');
  const [sessionMode, setSessionMode] = useState<SessionMode>('set10');

  // Queue of question IDs for current set/stream
  const [queueIds, setQueueIds] = useState<string[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [shuffledOptions, setShuffledOptions] = useState<PharmOption[]>([]);

  const [phase, setPhase] = useState<AnswerPhase>('answering');
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [expandedCorrect, setExpandedCorrect] = useState(false);

  // Current set/session counters
  const [streak, setStreak] = useState(0);
  const [sessionBestStreak, setSessionBestStreak] = useState(0);
  const [sessionCorrect, setSessionCorrect] = useState(0);
  const [sessionAnswered, setSessionAnswered] = useState(0);
  const [sessionMistakeIds, setSessionMistakeIds] = useState<string[]>([]);
  const [setCompleted, setSetCompleted] = useState(false);
  const [setCoinsRewarded, setSetCoinsRewarded] = useState(0);

  // Dopamine Medal celebrations
  const [modalMedals, setModalMedals] = useState<MedalUnlockEvent[]>([]);
  const [sessionUnlockedMedals, setSessionUnlockedMedals] = useState<MedalUnlockEvent[]>([]);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const profileStatsRef = useRef(profile.cardiology);
  profileStatsRef.current = profile.cardiology;

  const buildPool = useCallback((cat: PharmCategoryId, customIds?: string[]): PharmQuestion[] => {
    if (customIds && customIds.length > 0) {
      return customIds
        .map((id) => QUESTIONS_BY_ID.get(id))
        .filter((q): q is PharmQuestion => Boolean(q));
    }
    if (cat === 'all') return MEDICATION_QUESTIONS;
    if (cat === 'mistakes') {
      const weakIds = getWeakPharmQuestionIds(profileStatsRef.current);
      return weakIds
        .map((id) => QUESTIONS_BY_ID.get(id))
        .filter((q): q is PharmQuestion => Boolean(q));
    }
    return MEDICATION_QUESTIONS.filter((q) => q.category === cat);
  }, []);

  const startFreshSession = useCallback(
    (cat: PharmCategoryId, mode: SessionMode, customIds?: string[]) => {
      const pool = buildPool(cat, customIds);
      const shuffled = shuffleArray(pool);
      const picked =
        mode === 'set10' ? shuffled.slice(0, Math.min(SET_LENGTH, shuffled.length)) : shuffled;

      setQueueIds(picked.map((q) => q.id));
      setCurrentIdx(0);
      setShuffledOptions(picked[0] ? shuffleArray(picked[0].options) : []);
      setPhase('answering');
      setSelectedOptionId(null);
      setExpandedCorrect(false);
      setStreak(0);
      setSessionBestStreak(0);
      setSessionCorrect(0);
      setSessionAnswered(0);
      setSessionMistakeIds([]);
      setSetCompleted(false);
      setSetCoinsRewarded(0);
      setSessionUnlockedMedals([]);
    },
    [buildPool]
  );

  // Initialize once on mount
  const initializedRef = useRef(false);
  useEffect(() => {
    if (!initializedRef.current) {
      initializedRef.current = true;
      startFreshSession('all', 'set10');
    }
  }, [startFreshSession]);

  // Dedicated timer for the 700ms green-flash on wrong answer -> opens 3-part Clinical Logic card!
  // Isolated in its own effect depending ONLY on `phase` so profile state updates NEVER cancel it.
  useEffect(() => {
    if (phase !== 'wrong_flash') return;
    const timerId = window.setTimeout(() => {
      setPhase('wrong_explain');
      window.requestAnimationFrame(() => {
        scrollRef.current?.scrollTo({
          top: scrollRef.current.scrollHeight,
          behavior: 'smooth',
        });
      });
    }, 700);
    return () => window.clearTimeout(timerId);
  }, [phase]);

  const currentQuestion: PharmQuestion | null = useMemo(() => {
    const id = queueIds[currentIdx];
    return id ? QUESTIONS_BY_ID.get(id) ?? null : null;
  }, [queueIds, currentIdx]);

  const totalInSet = queueIds.length;

  const handleSelectCategory = (nextCat: PharmCategoryId) => {
    setCategory(nextCat);
    startFreshSession(nextCat, sessionMode);
  };

  const handleToggleMode = (nextMode: SessionMode) => {
    if (nextMode === sessionMode) return;
    setSessionMode(nextMode);
    if (setCompleted) {
      startFreshSession(category, nextMode);
    } else if (nextMode === 'infinite' && queueIds.length > 0) {
      // Seamlessly extend current queue with the remaining questions in this category
      const pool = buildPool(category);
      const existing = new Set(queueIds);
      const extras = shuffleArray(pool.filter((q) => !existing.has(q.id))).map((q) => q.id);
      setQueueIds((prev) => [...prev, ...extras]);
    } else {
      startFreshSession(category, nextMode);
    }
  };

  const handleOptionTap = (optId: string) => {
    if (phase !== 'answering' || !currentQuestion) return;
    soundEngine.unlock();
    setSelectedOptionId(optId);

    const isCorrect = optId === currentQuestion.correctOptionId;
    const nextStreak = isCorrect ? streak + 1 : 0;

    const { profile: updatedProfile, newlyUnlockedMedals } = recordPharmacologyAttempt({
      questionId: currentQuestion.id,
      category: currentQuestion.category,
      isCorrect,
      currentStreak: nextStreak,
    });
    onProfileUpdated(updatedProfile);

    setSessionAnswered((a) => a + 1);

    if (isCorrect) {
      setPhase('correct');
      setExpandedCorrect(false);
      setStreak(nextStreak);
      setSessionBestStreak((b) => Math.max(b, nextStreak));
      setSessionCorrect((c) => c + 1);
      soundEngine.playSuccess(nextStreak, false);
      hapticsEngine.vibrateSuccess();

      if (newlyUnlockedMedals.length > 0) {
        const topTier = newlyUnlockedMedals.some((m) => m.tier === 'gold')
          ? 'gold'
          : newlyUnlockedMedals.some((m) => m.tier === 'silver')
            ? 'silver'
            : 'bronze';
        soundEngine.playMedalJingle(topTier);
        setModalMedals(newlyUnlockedMedals);
        setSessionUnlockedMedals((prev) => [...prev, ...newlyUnlockedMedals]);
      }
    } else {
      // Mistake: mark wrong red + flash correct green for ~700ms -> dedicated useEffect opens 3-part card!
      setPhase('wrong_flash');
      setStreak(0);
      setSessionMistakeIds((prev) =>
        prev.includes(currentQuestion.id) ? prev : [...prev, currentQuestion.id]
      );
      soundEngine.playError(false);
      hapticsEngine.vibrateError(false);
    }
  };

  const handleNext = () => {
    const nextIdx = currentIdx + 1;

    if (sessionMode === 'set10' && nextIdx >= queueIds.length) {
      // Reward Personal Bank coins for completing a 10-question Pharmacology set (+2 per correct +5 bonus if >=70%)
      const acc = sessionAnswered > 0 ? sessionCorrect / sessionAnswered : 0;
      const earnedCoins = sessionCorrect * 2 + (sessionCorrect >= 5 && acc >= 0.7 ? 5 : 0);
      if (earnedCoins > 0) {
        const updated = depositBankCoins(earnedCoins);
        onProfileUpdated(updated);
      }
      setSetCoinsRewarded(earnedCoins);
      setSetCompleted(true);
      soundEngine.playCleanWaveFanfare();
      return;
    }

    if (nextIdx >= queueIds.length) {
      // Infinite mode: reshuffle pool cleanly avoiding immediate repeat
      const pool = buildPool(category);
      let fresh = shuffleArray(pool);
      if (fresh.length > 1 && currentQuestion && fresh[0].id === currentQuestion.id) {
        [fresh[0], fresh[1]] = [fresh[1], fresh[0]];
      }
      const nextQ = fresh[0];
      setQueueIds(fresh.map((q) => q.id));
      setCurrentIdx(0);
      setShuffledOptions(nextQ ? shuffleArray(nextQ.options) : []);
    } else {
      const nextQ = QUESTIONS_BY_ID.get(queueIds[nextIdx]);
      setCurrentIdx(nextIdx);
      setShuffledOptions(nextQ ? shuffleArray(nextQ.options) : []);
    }

    setPhase('answering');
    setSelectedOptionId(null);
    setExpandedCorrect(false);
    scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const correctOption = currentQuestion?.options.find(
    (o) => o.id === currentQuestion.correctOptionId
  );

  const accuracyPct =
    sessionAnswered > 0 ? Math.round((sessionCorrect / sessionAnswered) * 100) : 0;

  return (
    <div className="h-[100dvh] w-full max-w-md mx-auto flex flex-col overflow-hidden bg-[#070b10] text-slate-100 select-none">
      {/* Top Clinic Header */}
      <header className="shrink-0 px-2.5 pt-2 pb-1.5 bg-[#0b1320] border-b border-slate-800/90 flex items-center justify-between gap-1.5">
        <button
          type="button"
          onClick={onExit}
          className="px-2 py-1 rounded-xl bg-slate-900 border border-slate-700/80 text-slate-300 hover:text-white text-[11px] font-bold flex items-center gap-1 shrink-0"
        >
          <Home className="w-3.5 h-3.5" />
          <span>בית</span>
        </button>

        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-xl bg-violet-500/20 border border-violet-400/50 flex items-center justify-center shrink-0">
            <Pill className="w-4 h-4 text-violet-300" />
          </div>
          <div className="min-w-0">
            <div className="text-[13px] font-black text-violet-100 leading-tight truncate">
              תרגול תרופות
            </div>
            <div className="text-[9.5px] font-bold text-slate-400 leading-none truncate">
              רוקחות קרדיולוגית
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {/* Set 10 vs Infinite compact toggle */}
          <div className="flex items-center rounded-lg bg-slate-900 border border-slate-700/80 p-0.5 text-[10px] font-extrabold">
            <button
              type="button"
              onClick={() => handleToggleMode('set10')}
              className={`px-1.5 py-0.5 rounded-md flex items-center gap-0.5 transition-colors ${
                sessionMode === 'set10'
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="סט של 10 שאלות"
            >
              <ListChecks className="w-3 h-3" />
              <span>10</span>
            </button>
            <button
              type="button"
              onClick={() => handleToggleMode('infinite')}
              className={`px-1.5 py-0.5 rounded-md flex items-center transition-colors ${
                sessionMode === 'infinite'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="תרגול אינסופי"
            >
              <InfinityIcon className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'הפעל צליל' : 'השתק צליל'}
            className="p-1.5 rounded-lg bg-slate-900 border border-slate-700/80 text-slate-300"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-400" />}
          </button>
        </div>
      </header>

      {/* Topic Filter Chips */}
      <div className="shrink-0 px-2.5 py-1.5 bg-[#09101b] border-b border-slate-800/80 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {PHARM_CATEGORIES.map((tab) => {
          const active = category === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleSelectCategory(tab.id)}
              className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-extrabold border transition-all ${
                active
                  ? tab.id === 'mistakes'
                    ? 'bg-rose-500/25 border-rose-400 text-rose-100'
                    : 'bg-sky-500/25 border-sky-400 text-sky-100'
                  : 'bg-slate-900/90 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Progress & Streak Strip */}
      {!setCompleted && currentQuestion && (
        <div className="shrink-0 px-3 py-1.5 bg-[#0a1220] border-b border-slate-800/60 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <span className="text-[11px] font-black font-mono-num text-sky-300 shrink-0">
              {sessionMode === 'set10'
                ? `שאלה ${Math.min(currentIdx + 1, totalInSet)} / ${totalInSet}`
                : `מקרה #${sessionAnswered + (phase === 'answering' ? 1 : 0)}`}
            </span>
            {sessionMode === 'set10' && (
              <div className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-l from-sky-400 to-emerald-400 transition-all duration-300"
                  style={{
                    width: `${Math.round(
                      ((currentIdx + (phase !== 'answering' ? 1 : 0)) / Math.max(1, totalInSet)) * 100
                    )}%`,
                  }}
                />
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-black font-mono-num border ${
                streak >= 3
                  ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                  : 'bg-slate-900 border-slate-700 text-slate-300'
              }`}
            >
              <Flame className={`w-3 h-3 ${streak >= 3 ? 'text-amber-400' : 'text-slate-500'}`} />
              <span>{streak}</span>
            </span>
          </div>
        </div>
      )}

      {/* Main Scrollable Content Area */}
      <div
        ref={scrollRef}
        className="flex-1 min-h-0 overflow-y-auto custom-scroll px-3 py-2.5 space-y-2.5"
      >
        {/* EMPTY STATE: No mistakes yet in "הטעויות שלי" */}
        {!setCompleted && !currentQuestion && (
          <div className="mt-6 rounded-3xl bg-[#0e1726] border border-slate-800 p-5 text-center space-y-3">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-500/15 border border-emerald-400/40 flex items-center justify-center">
              <Pill className="w-7 h-7 text-emerald-300" />
            </div>
            <h3 className="text-base font-black text-white">אפס טעויות תרופות עד כה!</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              עדיין אין מקרים שפספסת בתרגול התרופות. תרגל/י מקרים מכל הקטגוריות, וכל טעות שתקרה
              תיאסף אוטומטית לכאן לחיזוק ממוקד.
            </p>
            <button
              type="button"
              onClick={() => handleSelectCategory('all')}
              className="w-full py-2.5 rounded-xl bg-violet-500 hover:bg-violet-400 text-slate-950 font-black text-sm active:scale-95 transition-transform"
            >
              עבור לכל 39 המקרים
            </button>
          </div>
        )}

        {/* SET COMPLETED SUMMARY SCREEN */}
        {setCompleted && (
          <div className="space-y-3 pb-4">
            <div className="rounded-3xl bg-gradient-to-b from-violet-950/60 via-[#0f1828] to-[#0a101b] border border-violet-400/40 p-4 text-center space-y-3">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-violet-500/20 border border-violet-400/50 flex items-center justify-center">
                <Pill className="w-7 h-7 text-violet-200" />
              </div>
              <div>
                <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-[10.5px] font-black mb-1">
                  <Sparkles className="w-3 h-3" />
                  <span>סיכום סט תרופות</span>
                </div>
                <h2 className="text-xl font-black text-white">
                  {accuracyPct >= 90
                    ? 'שליטה קלינית מרשימה!'
                    : accuracyPct >= 70
                      ? 'עבודה מצוינת בתרגול!'
                      : 'יופי של תרגול — ככה לומדים!'}
                </h2>
                <p className="text-xs text-slate-300 mt-0.5">
                  {accuracyPct >= 80
                    ? 'ההיגיון הפרמקולוגי שלך חד ומדויק.'
                    : 'הטעויות שלך נשמרו ב״הטעויות שלי״ — כדאי לתרגל אותן מיד.'}
                </p>
              </div>

              {setCoinsRewarded > 0 && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-200 text-xs font-black">
                  <span>🏦 +{setCoinsRewarded} 🪙 נכנסו לקופה האישית!</span>
                </div>
              )}

              <div className="grid grid-cols-3 gap-2 pt-1">
                <div className="rounded-2xl bg-slate-950/75 border border-slate-800 p-2.5">
                  <div className="text-[10px] text-slate-400 font-bold">שליטה בסט</div>
                  <div className="font-mono-num text-xl font-black text-emerald-300">
                    {accuracyPct}%
                  </div>
                </div>
                <div className="rounded-2xl bg-slate-950/75 border border-slate-800 p-2.5">
                  <div className="text-[10px] text-slate-400 font-bold">תשובות נכונות</div>
                  <div className="font-mono-num text-xl font-black text-white">
                    {sessionCorrect}/{sessionAnswered}
                  </div>
                </div>
                <div className="rounded-2xl bg-slate-950/75 border border-slate-800 p-2.5">
                  <div className="text-[10px] text-slate-400 font-bold">רצף שיא</div>
                  <div className="font-mono-num text-xl font-black text-amber-300">
                    {sessionBestStreak} 🔥
                  </div>
                </div>
              </div>
            </div>

            {sessionUnlockedMedals.length > 0 && (
              <MedalCelebration medals={sessionUnlockedMedals} variant="inline" />
            )}

            <div className="space-y-2">
              {sessionMistakeIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setCategory('mistakes');
                    startFreshSession('mistakes', 'set10', sessionMistakeIds);
                  }}
                  className="w-full py-3 rounded-2xl bg-gradient-to-l from-rose-500 to-amber-500 text-slate-950 font-black text-sm flex items-center justify-center gap-1.5 shadow-lg active:scale-95 transition-transform"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>תרגל שוב את הטעויות שלי ({sessionMistakeIds.length})</span>
                </button>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => startFreshSession(category, 'set10')}
                  className="py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm active:scale-95 transition-transform"
                >
                  סט 10 חדש
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSessionMode('infinite');
                    startFreshSession(category, 'infinite');
                  }}
                  className="py-2.5 rounded-2xl bg-sky-500/20 border border-sky-400/50 text-sky-200 font-black text-sm active:scale-95 transition-transform"
                >
                  המשך אינסופי ∞
                </button>
              </div>

              <button
                type="button"
                onClick={onExit}
                className="w-full py-2.5 rounded-2xl bg-slate-900 border border-slate-800 text-slate-300 font-bold text-xs"
              >
                חזרה למסך הבית
              </button>
            </div>
          </div>
        )}

        {/* ACTIVE CLINICAL CASE CARD */}
        {!setCompleted && currentQuestion && (
          <>
            <div className="rounded-2xl bg-gradient-to-b from-[#121d2f] to-[#0c1422] border border-slate-700/80 p-3 shadow-lg space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-500/15 border border-sky-400/35 text-sky-300 text-[10.5px] font-black">
                  💊 {currentQuestion.categoryLabel}
                </span>
                <span className="text-[10px] font-bold text-slate-400">
                  בחר/י החלטה טיפולית
                </span>
              </div>

              <p className="text-[13.5px] font-bold text-white leading-relaxed">
                {currentQuestion.vignette}
              </p>

              {/* Vitals Badges */}
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                {currentQuestion.vitals.map((v, i) => (
                  <div
                    key={i}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-bold ${
                      v.alert
                        ? 'bg-rose-500/15 border-rose-400/50 text-rose-200'
                        : 'bg-slate-900/90 border-slate-700/80 text-slate-200'
                    }`}
                  >
                    <span className="text-slate-400 font-semibold">{v.label}:</span>
                    <span className="font-mono-num font-black" dir="ltr">
                      {v.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* 4 Shuffled Drug Options */}
            <div className="space-y-2">
              {shuffledOptions.map((opt) => {
                const isSelected = selectedOptionId === opt.id;
                const isCorrectOpt = opt.id === currentQuestion.correctOptionId;
                const locked = phase !== 'answering';

                let btnStyle =
                  'bg-[#111b2c] border-slate-700/90 hover:border-sky-400/60 text-white active:scale-[0.985]';

                if (locked) {
                  if (isCorrectOpt) {
                    btnStyle =
                      phase === 'wrong_flash'
                        ? 'bg-emerald-500/30 border-emerald-400 text-emerald-100 animate-pharm-correct-flash ring-2 ring-emerald-400/70'
                        : 'bg-emerald-500/20 border-emerald-400 text-emerald-100';
                  } else if (isSelected && !isCorrectOpt) {
                    btnStyle = 'bg-rose-500/25 border-rose-500 text-rose-100 animate-er-shake';
                  } else {
                    btnStyle = 'bg-slate-900/50 border-slate-800/70 text-slate-500 opacity-55';
                  }
                }

                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={locked}
                    onClick={() => handleOptionTap(opt.id)}
                    className={`w-full text-right rounded-2xl border px-3.5 py-2.5 transition-all flex items-center justify-between gap-2 ${btnStyle}`}
                  >
                    <div className="min-w-0">
                      <div className="text-[13px] font-black leading-snug">{opt.title}</div>
                      <div className="text-[11px] font-semibold opacity-80 leading-snug mt-0.5">
                        {opt.subtitle}
                      </div>
                    </div>

                    {locked && isCorrectOpt && (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    )}
                    {locked && isSelected && !isCorrectOpt && (
                      <XCircle className="w-5 h-5 text-rose-400 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* CORRECT FEEDBACK: Fast Summary + Expand Logic Toggle + Next */}
            {phase === 'correct' && (
              <div className="rounded-2xl bg-emerald-950/40 border border-emerald-500/50 p-3 space-y-2.5 animate-medal-pop">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="text-[13px] font-black text-emerald-300">
                      מדויק! בחירה קלינית נכונה ✓
                    </div>
                    <p className="text-[12px] text-emerald-50/95 font-semibold leading-relaxed mt-0.5">
                      {currentQuestion.shortSummary}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setExpandedCorrect((v) => !v)}
                  className="w-full py-1.5 px-2.5 rounded-xl bg-slate-900/80 border border-emerald-500/30 text-emerald-200 text-[11px] font-extrabold flex items-center justify-between"
                >
                  <span className="flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>{expandedCorrect ? 'הסתר הסבר מעמיק' : 'הרחב הסבר (מנגנון ודגש סיעודי)'}</span>
                  </span>
                  {expandedCorrect ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </button>

                {expandedCorrect && (
                  <ClinicalLogicBlocks question={currentQuestion} />
                )}

                <div className="flex justify-end">
                  <ReportIssueButton
                    courseId="internal_med_1"
                    itemId={currentQuestion.id}
                    itemTitle={currentQuestion.shortSummary.slice(0, 90)}
                    screen="cardio_pharm"
                    compact
                  />
                </div>

                <button
                  type="button"
                  onClick={handleNext}
                  className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm flex items-center justify-center gap-1.5 shadow-lg active:scale-95 transition-transform"
                >
                  <span>
                    {sessionMode === 'set10' && currentIdx + 1 >= totalInSet
                      ? 'לסיכום הסט'
                      : 'למקרה הבא'}
                  </span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* WRONG FEEDBACK (0.7s flash phase indicator) */}
            {phase === 'wrong_flash' && (
              <div className="rounded-xl bg-rose-950/50 border border-rose-500/50 px-3 py-2 text-center text-xs font-black text-rose-200">
                שים/י לב לתשובה הנכונה המהבהבת בירוק... פותח היגיון רפואי
              </div>
            )}

            {/* WRONG FEEDBACK: Deep 3-Part Clinical Logic Card */}
            {phase === 'wrong_explain' && (
              <div className="rounded-2xl bg-[#101827] border border-rose-500/55 p-3 space-y-2.5 animate-medal-pop">
                <div className="flex items-center gap-2.5 pb-1.5 border-b border-slate-800">
                  <div className="w-9 h-9 rounded-xl bg-rose-500/20 border border-rose-400/45 flex items-center justify-center shrink-0">
                    <BookOpen className="w-4 h-4 text-rose-300" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-extrabold text-rose-300">
                      היגיון רפואי — בוא נעצור רגע להבין
                    </div>
                    <div className="text-[12.5px] font-black text-emerald-300 truncate">
                      התשובה הנכונה: {correctOption?.title}
                    </div>
                  </div>
                </div>

                <ClinicalLogicBlocks question={currentQuestion} />

                <div className="flex justify-end">
                  <ReportIssueButton
                    courseId="internal_med_1"
                    itemId={currentQuestion.id}
                    itemTitle={currentQuestion.shortSummary.slice(0, 90)}
                    screen="cardio_pharm"
                    compact
                  />
                </div>

                <button
                  type="button"
                  onClick={handleNext}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-l from-sky-500 to-emerald-500 text-slate-950 font-black text-sm flex items-center justify-center gap-1.5 shadow-lg active:scale-95 transition-transform"
                >
                  <span>
                    {sessionMode === 'set10' && currentIdx + 1 >= totalInSet
                      ? 'הבנתי — לסיכום הסט'
                      : 'הבנתי — למקרה הבא'}
                  </span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Immediate Dopamine Medal Modal upon unlocking a medal in Pharmacology Mode */}
      {modalMedals.length > 0 && (
        <MedalCelebration medals={modalMedals} onClose={() => setModalMedals([])} />
      )}
    </div>
  );
};

const ClinicalLogicBlocks: React.FC<{ question: PharmQuestion }> = ({ question }) => (
  <div className="space-y-2 text-[11.5px] leading-relaxed">
    <div className="rounded-xl bg-sky-950/35 border border-sky-500/30 p-2.5">
      <div className="text-[11px] font-black text-sky-300 mb-0.5">1. מנגנון פעולה</div>
      <p className="text-slate-100 font-medium">{question.mechanism}</p>
    </div>

    <div className="rounded-xl bg-emerald-950/30 border border-emerald-500/30 p-2.5">
      <div className="text-[11px] font-black text-emerald-300 mb-0.5">2. ההיגיון הקליני</div>
      <p className="text-slate-100 font-medium">{question.clinicalLogic}</p>
    </div>

    <div className="rounded-xl bg-amber-950/35 border border-amber-500/40 p-2.5">
      <div className="text-[11px] font-black text-amber-300 mb-0.5 flex items-center gap-1">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
        <span>3. דגש קליני וסיעודי</span>
      </div>
      <p className="text-amber-50/95 font-medium">{question.nursingFocus}</p>
    </div>
  </div>
);
