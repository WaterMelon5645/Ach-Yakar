import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Coins,
  FileCheck2,
  Flame,
  GraduationCap,
  Grid,
  Play,
  RotateCcw,
  Target,
  X,
  XCircle,
} from 'lucide-react';
import { MetallicMedal } from '../../../core/components/MetallicMedal';
import { ReportIssueButton } from '../../../core/components/ReportIssueButton';
import { hapticsEngine } from '../../../core/engine/haptics';
import { soundEngine } from '../../../core/engine/sound';
import {
  getWeakPharm1QuestionIds,
  recordPharm1ExamSimulationBatch,
  recordPharm1PracticeAttempt,
} from '../../../core/services/playerProfile';
import type {
  AchYakarProfile,
  MedalUnlockEvent,
  Pharm1UnitId,
} from '../../../core/types/platform';
import { PHARM_EXAM_QUESTIONS } from '../data/examQuestions';
import { PHARM_UNITS, PHARM_UNIT_BY_ID } from '../data/units';
import type { PharmExamOption, PharmExamQuestion } from '../types';

interface PharmPracticeScreenProps {
  profile: AchYakarProfile;
  initialUnitFilter?: Pharm1UnitId;
  onProfileUpdated: (profile: AchYakarProfile) => void;
  onExit: () => void;
}

type PracticeFilter = 'all' | 'weak' | Pharm1UnitId;
type SessionMode = 'setup' | 'practice' | 'exam_sim' | 'practice_done' | 'exam_report';

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Draws exactly 50 weighted questions matching every unit's `examWeight` (sums to 50) */
function buildWeighted50Exam(): PharmExamQuestion[] {
  const selected: PharmExamQuestion[] = [];
  const usedIds = new Set<string>();

  for (const unit of PHARM_UNITS) {
    const unitPool = shuffleArray(PHARM_EXAM_QUESTIONS.filter((q) => q.unitId === unit.id));
    const take = unitPool.slice(0, unit.examWeight);
    for (const q of take) {
      selected.push(q);
      usedIds.add(q.id);
    }
  }

  // Fallback fill if any pool ever had fewer than target weight
  if (selected.length < 50) {
    const extras = shuffleArray(PHARM_EXAM_QUESTIONS.filter((q) => !usedIds.has(q.id)));
    for (const q of extras) {
      if (selected.length >= 50) break;
      selected.push(q);
    }
  }

  return shuffleArray(selected);
}

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function buildOptionsOrderMap(qs: PharmExamQuestion[]): Record<string, PharmExamOption[]> {
  const map: Record<string, PharmExamOption[]> = {};
  for (const q of qs) {
    map[q.id] = shuffleArray([...q.options]);
  }
  return map;
}

export const PharmPracticeScreen: React.FC<PharmPracticeScreenProps> = ({
  profile,
  initialUnitFilter,
  onProfileUpdated,
  onExit,
}) => {
  const [mode, setMode] = useState<SessionMode>('setup');
  const [filter, setFilter] = useState<PracticeFilter>(() => initialUnitFilter ?? 'all');
  const [practiceLength, setPracticeLength] = useState<'set10' | 'endless'>('set10');
  const [examTimed, setExamTimed] = useState(true);

  // Active session state
  const [questions, setQuestions] = useState<PharmExamQuestion[]>([]);
  const [optionsOrderMap, setOptionsOrderMap] = useState<Record<string, PharmExamOption[]>>({});
  const [qIndex, setQIndex] = useState(0);
  const [practiceSelectedId, setPracticeSelectedId] = useState<'a' | 'b' | 'c' | 'd' | null>(null);
  const [practiceStreak, setPracticeStreak] = useState(0);
  const [practiceCorrect, setPracticeCorrect] = useState(0);
  const [practiceTotal, setPracticeTotal] = useState(0);

  // Exam Simulator state
  const [examAnswers, setExamAnswers] = useState<Record<string, 'a' | 'b' | 'c' | 'd'>>({});
  const [examSecondsLeft, setExamSecondsLeft] = useState(60 * 60);
  const [jumpGridOpen, setJumpGridOpen] = useState(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [examBankBonus, setExamBankBonus] = useState(0);
  const [showOnlyMistakes, setShowOnlyMistakes] = useState(true);
  const [expandedReviewId, setExpandedReviewId] = useState<string | null>(null);
  const examSubmittedRef = useRef(false);

  // Medal unlock toast
  const [medalToast, setMedalToast] = useState<MedalUnlockEvent | null>(null);
  const medalTimerRef = useRef<number | null>(null);

  const weakIds = useMemo(
    () => getWeakPharm1QuestionIds(profile.pharmacology1),
    [profile.pharmacology1]
  );

  const weakExamQuestions = useMemo(() => {
    const idSet = new Set(weakIds);
    return PHARM_EXAM_QUESTIONS.filter((q) => idSet.has(q.id));
  }, [weakIds]);

  const filteredPool = useMemo(() => {
    if (filter === 'all') return PHARM_EXAM_QUESTIONS;
    if (filter === 'weak') return weakExamQuestions;
    return PHARM_EXAM_QUESTIONS.filter((q) => q.unitId === filter);
  }, [filter, weakExamQuestions]);

  const currentQuestion = questions[qIndex];

  // Stable shuffled answer order per question for the duration of the session
  const shuffledOptions = useMemo<PharmExamOption[]>(() => {
    if (!currentQuestion) return [];
    return optionsOrderMap[currentQuestion.id] ?? [...currentQuestion.options];
  }, [currentQuestion, optionsOrderMap]);

  const triggerMedalToast = useCallback((unlocked: MedalUnlockEvent[]) => {
    if (unlocked.length === 0) return;
    const first = unlocked[0];
    setMedalToast(first);
    soundEngine.playMedalJingle(first.tier);
    hapticsEngine.vibratePositiveEvent();
    if (medalTimerRef.current !== null) window.clearTimeout(medalTimerRef.current);
    medalTimerRef.current = window.setTimeout(() => setMedalToast(null), 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (medalTimerRef.current !== null) window.clearTimeout(medalTimerRef.current);
    };
  }, []);

  // Atomic Exam Simulator submit with double-submit guard & combined medal detection
  const submitExamSim = useCallback(
    (finalQuestions: PharmExamQuestion[], answersMap: Record<string, 'a' | 'b' | 'c' | 'd'>) => {
      if (examSubmittedRef.current) return;
      examSubmittedRef.current = true;

      let correct = 0;
      const attempts = finalQuestions.map((q) => {
        const chosen = answersMap[q.id];
        const isRight = chosen === q.correctId;
        if (isRight) correct += 1;
        return {
          questionId: q.id,
          unitId: q.unitId,
          isCorrect: isRight,
          isPkCalc: q.isPkCalc,
        };
      });

      const answered = Object.keys(answersMap).length;
      const gradePct = Math.round((correct / Math.max(1, finalQuestions.length)) * 100);
      const res = recordPharm1ExamSimulationBatch({
        attempts,
        gradePct,
        answeredCount: answered,
      });
      onProfileUpdated(res.profile);
      setExamBankBonus(res.bankBonus);
      triggerMedalToast(res.newlyUnlockedMedals);
      if (gradePct >= 60) {
        soundEngine.playCleanWaveFanfare();
        hapticsEngine.vibratePositiveEvent();
      } else {
        soundEngine.playError(false);
      }
      setJumpGridOpen(false);
      setConfirmSubmitOpen(false);
      setMode('exam_report');
    },
    [onProfileUpdated, triggerMedalToast]
  );

  useEffect(() => {
    if (mode !== 'exam_sim' || !examTimed) return;
    const id = window.setInterval(() => {
      setExamSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [mode, examTimed]);

  useEffect(() => {
    if (mode === 'exam_sim' && examTimed && examSecondsLeft === 0 && questions.length > 0) {
      submitExamSim(questions, examAnswers);
    }
  }, [mode, examTimed, examSecondsLeft, questions, examAnswers, submitExamSim]);

  const handleStartPractice = () => {
    const pool = filteredPool.length > 0 ? filteredPool : PHARM_EXAM_QUESTIONS;
    const shuffled = shuffleArray(pool);
    const chosen = practiceLength === 'set10' ? shuffled.slice(0, Math.min(10, shuffled.length)) : shuffled;
    setQuestions(chosen);
    setOptionsOrderMap(buildOptionsOrderMap(chosen));
    setQIndex(0);
    setPracticeSelectedId(null);
    setPracticeStreak(0);
    setPracticeCorrect(0);
    setPracticeTotal(0);
    setMode('practice');
  };

  const handleStartExamSim = () => {
    examSubmittedRef.current = false;
    const exam50 = buildWeighted50Exam();
    setQuestions(exam50);
    setOptionsOrderMap(buildOptionsOrderMap(exam50));
    setQIndex(0);
    setExamAnswers({});
    setExamSecondsLeft(60 * 60);
    setJumpGridOpen(false);
    setConfirmSubmitOpen(false);
    setExpandedReviewId(null);
    setShowOnlyMistakes(true);
    setMode('exam_sim');
  };

  const handlePracticeSelect = (optId: 'a' | 'b' | 'c' | 'd') => {
    if (practiceSelectedId || !currentQuestion) return;
    setPracticeSelectedId(optId);
    const isCorrect = optId === currentQuestion.correctId;
    const nextStreak = isCorrect ? practiceStreak + 1 : 0;
    setPracticeStreak(nextStreak);
    setPracticeTotal((t) => t + 1);
    if (isCorrect) {
      setPracticeCorrect((c) => c + 1);
      soundEngine.playSuccess(nextStreak, false);
      hapticsEngine.vibrateSuccess();
    } else {
      soundEngine.playError(false);
      hapticsEngine.vibrateError(false);
    }

    const res = recordPharm1PracticeAttempt({
      questionId: currentQuestion.id,
      unitId: currentQuestion.unitId,
      isCorrect,
      currentStreak: nextStreak,
      isPkCalc: currentQuestion.isPkCalc,
    });
    onProfileUpdated(res.profile);
    triggerMedalToast(res.newlyUnlockedMedals);
  };

  const handlePracticeNext = () => {
    if (qIndex + 1 >= questions.length) {
      if (practiceLength === 'endless') {
        const pool = filteredPool.length > 0 ? filteredPool : PHARM_EXAM_QUESTIONS;
        const reshuffled = shuffleArray(pool);
        setQuestions(reshuffled);
        setOptionsOrderMap(buildOptionsOrderMap(reshuffled));
        setQIndex(0);
        setPracticeSelectedId(null);
      } else {
        setMode('practice_done');
      }
      return;
    }
    setQIndex((i) => i + 1);
    setPracticeSelectedId(null);
  };

  // =========================================================================
  // VIEW 1: SETUP SCREEN (UNIT SELECTOR + 50Q EXAM SIMULATOR HERO)
  // =========================================================================
  if (mode === 'setup') {
    return (
      <main className="flex-1 min-h-0 flex flex-col bg-gradient-to-b from-[#1a1333] via-[#121129] to-[#0b0d1f] text-slate-100 overflow-hidden">
        <header className="shrink-0 px-4 pt-3 pb-2 flex items-center justify-between border-b border-white/[0.08]">
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1.5 px-3 h-8 rounded-full bg-white/[0.08] border border-white/15 text-[11.5px] font-extrabold active:scale-95"
          >
            <ArrowRight className="w-3.5 h-3.5 text-violet-300" />
            <span>חזרה ללובי</span>
          </button>
          <span className="text-[12px] font-black text-sky-200">תרגול וסימולטור מבחן</span>
          <span className="text-[10.5px] font-mono-num font-bold text-slate-400">
            {PHARM_EXAM_QUESTIONS.length} שאלות
          </span>
        </header>

        <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 py-3 space-y-3.5">
          {/* 50-Question Official Weighted Exam Simulator Card */}
          <section className="rounded-[22px] border border-amber-400/45 bg-gradient-to-br from-[#2f204e] via-[#211840] to-[#161331] p-3.5 shadow-xl space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/45 text-[9.5px] font-black text-amber-200">
                  <GraduationCap className="w-3 h-3" />
                  <span>מתכונת מבחן מלאה</span>
                </span>
                <h2 className="text-[16.5px] font-black text-white mt-1 leading-tight">
                  סימולטור מבחן סופי · 50 שאלות
                </h2>
                <p className="text-[11px] font-semibold text-violet-100/85 mt-0.5 leading-snug">
                  שליפה משוקללת מכל 8 היחידות · ציון עובר 60 · דו״ח שליטה מלא לפי נושא!
                </p>
              </div>
              {profile.pharmacology1.bestExamSimScore > 0 && (
                <div className="shrink-0 rounded-xl bg-emerald-500/20 border border-emerald-400/45 px-2.5 py-1.5 text-center">
                  <div className="font-mono-num text-[14px] font-black text-emerald-200 leading-none">
                    {profile.pharmacology1.bestExamSimScore}
                  </div>
                  <div className="text-[9px] font-bold text-emerald-100/80 mt-0.5">שיא</div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => setExamTimed((t) => !t)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-extrabold transition-all ${
                  examTimed
                    ? 'bg-sky-500/20 border-sky-400/50 text-sky-100'
                    : 'bg-white/[0.05] border-white/15 text-slate-300'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>{examTimed ? 'טיימר 60 דק׳ פעיל' : 'ללא מגבלת זמן'}</span>
              </button>

              <button
                type="button"
                onClick={handleStartExamSim}
                className="px-4 py-2 rounded-xl bg-gradient-to-l from-amber-400 via-yellow-300 to-amber-300 text-slate-950 font-black text-[12.5px] flex items-center gap-1.5 shadow-md active:scale-95 transition-all"
              >
                <Play className="w-3.5 h-3.5 fill-slate-950" />
                <span>התחל מבחן 50</span>
              </button>
            </div>
          </section>

          {/* Unit-by-Unit Practice Section */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between px-0.5">
              <h3 className="text-[13px] font-black text-white">תרגול חופשי לפי יחידה</h3>
              <div className="inline-flex rounded-xl bg-white/[0.06] border border-white/10 p-0.5 text-[10.5px] font-black">
                <button
                  type="button"
                  onClick={() => setPracticeLength('set10')}
                  className={`px-2.5 py-1 rounded-lg transition-all ${
                    practiceLength === 'set10'
                      ? 'bg-violet-500 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  סט 10
                </button>
                <button
                  type="button"
                  onClick={() => setPracticeLength('endless')}
                  className={`px-2.5 py-1 rounded-lg transition-all ${
                    practiceLength === 'endless'
                      ? 'bg-violet-500 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  אינסופי
                </button>
              </div>
            </div>

            {/* Quick All + My Weaknesses Row */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setFilter('all')}
                className={`rounded-2xl border p-3 text-right transition-all ${
                  filter === 'all'
                    ? 'bg-violet-500/25 border-violet-300 text-white shadow-md'
                    : 'bg-white/[0.05] border-white/12 text-slate-200'
                }`}
              >
                <div className="text-[12.5px] font-black">✨ כל היחידות</div>
                <div className="text-[10.5px] font-semibold opacity-80 mt-0.5">
                  {PHARM_EXAM_QUESTIONS.length} שאלות מאומתות
                </div>
              </button>

              <button
                type="button"
                disabled={weakExamQuestions.length === 0}
                onClick={() => setFilter('weak')}
                className={`rounded-2xl border p-3 text-right transition-all ${
                  weakExamQuestions.length === 0
                    ? 'bg-white/[0.03] border-white/[0.08] text-slate-500 opacity-65'
                    : filter === 'weak'
                      ? 'bg-rose-500/25 border-rose-300 text-white shadow-md'
                      : 'bg-rose-500/10 border-rose-400/35 text-rose-100'
                }`}
              >
                <div className="text-[12.5px] font-black flex items-center gap-1">
                  <Target className="w-3.5 h-3.5" />
                  <span>החולשות שלי</span>
                </div>
                <div className="text-[10.5px] font-semibold opacity-85 mt-0.5">
                  {weakExamQuestions.length > 0
                    ? `${weakExamQuestions.length} שאלות לחיזוק`
                    : 'אין טעויות פתוחות עדיין'}
                </div>
              </button>
            </div>

            {/* 8 Individual Unit Cards */}
            <div className="grid grid-cols-2 gap-2">
              {PHARM_UNITS.map((unit) => {
                const count = PHARM_EXAM_QUESTIONS.filter((q) => q.unitId === unit.id).length;
                const uStat = profile.pharmacology1.unitStats[unit.id];
                const totalAtt = (uStat?.correct ?? 0) + (uStat?.wrong ?? 0);
                const acc =
                  totalAtt > 0 ? Math.round(((uStat?.correct ?? 0) / totalAtt) * 100) : null;
                const selected = filter === unit.id;

                return (
                  <button
                    key={unit.id}
                    type="button"
                    onClick={() => setFilter(unit.id)}
                    className={`rounded-2xl border p-2.5 text-right transition-all active:scale-[0.98] ${
                      selected
                        ? 'bg-sky-500/25 border-sky-300 text-white shadow-md'
                        : 'bg-white/[0.05] hover:bg-white/[0.09] border-white/12 text-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-base">{unit.emoji}</span>
                      {acc !== null ? (
                        <span
                          className={`text-[9.5px] font-mono-num font-black px-1.5 py-0.5 rounded-full ${
                            acc >= 75
                              ? 'bg-emerald-400/20 text-emerald-200'
                              : acc >= 55
                                ? 'bg-amber-400/20 text-amber-200'
                                : 'bg-rose-400/25 text-rose-200'
                          }`}
                        >
                          {acc}%
                        </span>
                      ) : (
                        <span className="text-[9.5px] font-bold text-slate-400">{count} שא׳</span>
                      )}
                    </div>
                    <div className="text-[12px] font-black leading-tight mt-1.5 truncate">
                      {unit.shortTitle}
                    </div>
                    <div className="text-[9.5px] font-semibold opacity-75 truncate mt-0.5">
                      {unit.lecturesLabel}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Sticky Start Practice CTA */}
        <footer className="shrink-0 px-4 py-3 border-t border-white/10 bg-[#121029]/95">
          <button
            type="button"
            onClick={handleStartPractice}
            className="w-full py-3 rounded-2xl bg-gradient-to-l from-sky-500 via-indigo-500 to-violet-500 text-white font-black text-[14px] flex items-center justify-center gap-2 shadow-lg active:scale-[0.98] transition-all"
          >
            <Play className="w-4 h-4 fill-white" />
            <span>
              התחל תרגול ({practiceLength === 'set10' ? Math.min(10, filteredPool.length) : filteredPool.length} שאלות)
            </span>
          </button>
        </footer>
      </main>
    );
  }

  // =========================================================================
  // VIEW 2: PRACTICE DONE SUMMARY
  // =========================================================================
  if (mode === 'practice_done') {
    const pct = Math.round((practiceCorrect / Math.max(1, practiceTotal)) * 100);
    return (
      <main className="relative flex-1 min-h-0 flex flex-col bg-gradient-to-b from-[#1a1333] via-[#121129] to-[#0b0d1f] text-slate-100 p-4 overflow-y-auto no-scrollbar">
        {medalToast && (
          <div className="absolute top-4 inset-x-4 z-40 rounded-2xl bg-gradient-to-l from-amber-500/95 via-yellow-400/95 to-amber-300/95 text-slate-950 p-2.5 shadow-2xl border border-white/60 flex items-center gap-2.5">
            <MetallicMedal tier={medalToast.tier} emoji={medalToast.emoji} size={32} />
            <div className="min-w-0">
              <div className="text-[10px] font-black opacity-80">מדליה חדשה נפתחה!</div>
              <div className="text-[12.5px] font-black truncate">{medalToast.title}</div>
            </div>
          </div>
        )}
        <div className="my-auto space-y-4">
          <section className="rounded-[26px] border border-sky-400/40 bg-gradient-to-br from-[#221c4a] to-[#13122b] p-5 text-center space-y-3 shadow-2xl">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-sky-400 to-indigo-500 flex items-center justify-center shadow-lg">
              <CheckCircle2 className="w-8 h-8 text-white" />
            </div>
            <h2 className="text-[20px] font-black text-white">סט התרגול הושלם!</h2>
            <div className="font-mono-num text-[34px] font-black text-emerald-300 leading-none">
              {pct}%
            </div>
            <p className="text-[12px] font-bold text-slate-300">
              ענית נכון על {practiceCorrect} מתוך {practiceTotal} שאלות
            </p>
          </section>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleStartPractice}
              className="py-3 rounded-2xl bg-gradient-to-l from-violet-500 to-sky-500 text-white font-black text-[13px] flex items-center justify-center gap-1.5 shadow-lg active:scale-95"
            >
              <RotateCcw className="w-4 h-4" />
              <span>סט נוסף</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('setup')}
              className="py-3 rounded-2xl bg-white/10 border border-white/15 text-white font-black text-[13px] active:scale-95"
            >
              בחירת יחידה
            </button>
          </div>
        </div>
      </main>
    );
  }

  // =========================================================================
  // VIEW 3: 50-QUESTION EXAM REPORT (GRADE + ALL 8 UNITS BREAKDOWN + REVIEW)
  // =========================================================================
  if (mode === 'exam_report') {
    const total = questions.length;
    const correct = questions.filter((q) => examAnswers[q.id] === q.correctId).length;
    const gradePct = Math.round((correct / Math.max(1, total)) * 100);
    const passed = gradePct >= 60;

    const unitBreakdown = PHARM_UNITS.map((unit) => {
      const unitQs = questions.filter((q) => q.unitId === unit.id);
      const unitRight = unitQs.filter((q) => examAnswers[q.id] === q.correctId).length;
      const pct = unitQs.length > 0 ? Math.round((unitRight / unitQs.length) * 100) : 0;
      return { unit, total: unitQs.length, right: unitRight, pct };
    }).filter((x) => x.total > 0);

    const reviewList = showOnlyMistakes
      ? questions.filter((q) => examAnswers[q.id] !== q.correctId)
      : questions;

    return (
      <main className="relative flex-1 min-h-0 flex flex-col bg-gradient-to-b from-[#1a1333] via-[#121129] to-[#0b0d1f] text-slate-100 overflow-y-auto no-scrollbar p-4 space-y-3.5">
        {medalToast && (
          <div className="sticky top-0 z-40 rounded-2xl bg-gradient-to-l from-amber-500/95 via-yellow-400/95 to-amber-300/95 text-slate-950 p-2.5 shadow-2xl border border-white/60 flex items-center gap-2.5">
            <MetallicMedal tier={medalToast.tier} emoji={medalToast.emoji} size={32} />
            <div className="min-w-0">
              <div className="text-[10px] font-black opacity-80">מדליה חדשה נפתחה!</div>
              <div className="text-[12.5px] font-black truncate">{medalToast.title}</div>
            </div>
          </div>
        )}
        {/* Grade Hero Card */}
        <section
          className={`rounded-[26px] border p-4 text-center space-y-2.5 shadow-2xl ${
            passed
              ? 'border-emerald-400/50 bg-gradient-to-br from-[#143330] via-[#152536] to-[#111528]'
              : 'border-rose-400/50 bg-gradient-to-br from-[#35172b] via-[#21152e] to-[#131226]'
          }`}
        >
          <span
            className={`inline-flex items-center gap-1 px-3 py-0.5 rounded-full text-[11px] font-black border ${
              passed
                ? 'bg-emerald-400/20 border-emerald-300/50 text-emerald-100'
                : 'bg-rose-500/25 border-rose-400/50 text-rose-100'
            }`}
          >
            <FileCheck2 className="w-3.5 h-3.5" />
            <span>{passed ? 'עברת את המבחן! (עובר: 60)' : 'מתחת לסף העובר (60) — זמן לתחקיר!'}</span>
          </span>

          <div className="font-mono-num text-[44px] font-black text-white leading-none pt-1">
            {gradePct}
          </div>
          <p className="text-[12px] font-bold text-slate-200">
            {correct} תשובות נכונות מתוך {total} שאלות
          </p>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-300/35 text-[11.5px] font-black text-amber-200">
            <Coins className="w-3.5 h-3.5" />
            <span>+{examBankBonus} מטבעות לקופת הדמות</span>
          </div>
        </section>

        {/* Per-Unit Mastery Breakdown (All 8 Units) */}
        <section className="rounded-2xl border border-white/12 bg-white/[0.04] p-3.5 space-y-2.5">
          <h3 className="text-[13px] font-black text-white flex items-center gap-1.5">
            <Award className="w-4 h-4 text-amber-300" />
            <span>פילוח שליטה לפי 8 יחידות הלימוד</span>
          </h3>

          <div className="space-y-2">
            {unitBreakdown.map(({ unit, right, total: uTotal, pct }) => (
              <div key={unit.id} className="space-y-1">
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className="text-slate-100 truncate">
                    {unit.emoji} {unit.shortTitle}
                  </span>
                  <span className="font-mono-num text-slate-200 shrink-0">
                    {right}/{uTotal} ({pct}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      pct >= 75
                        ? 'bg-emerald-400'
                        : pct >= 55
                          ? 'bg-amber-400'
                          : 'bg-rose-400'
                    }`}
                    style={{ width: `${Math.max(4, pct)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Detailed Question Review */}
        <section className="rounded-2xl border border-white/12 bg-white/[0.04] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[13px] font-black text-white">
              תחקיר שאלות ({reviewList.length})
            </h3>
            <button
              type="button"
              onClick={() => setShowOnlyMistakes((v) => !v)}
              className="px-2.5 py-1 rounded-lg bg-white/10 text-[10.5px] font-extrabold text-sky-200"
            >
              {showOnlyMistakes ? 'הצג את כל 50 השאלות' : 'הצג רק טעויות'}
            </button>
          </div>

          {reviewList.length === 0 ? (
            <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/30 p-3 text-center text-[12px] font-black text-emerald-200">
              🎉 אפס טעויות! שלטת ב-100% מהמבחן!
            </div>
          ) : (
            <div className="space-y-2">
              {reviewList.map((q) => {
                const chosenId = examAnswers[q.id];
                const isRight = chosenId === q.correctId;
                const isOpen = expandedReviewId === q.id;
                const rightOpt = q.options.find((o) => o.id === q.correctId);
                const chosenOpt = q.options.find((o) => o.id === chosenId);

                return (
                  <div
                    key={q.id}
                    className={`rounded-xl border overflow-hidden ${
                      isRight
                        ? 'border-emerald-400/30 bg-emerald-500/10'
                        : 'border-rose-400/35 bg-rose-500/10'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedReviewId(isOpen ? null : q.id)}
                      className="w-full p-2.5 text-right flex items-start justify-between gap-2"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-[11.5px] font-black text-white leading-snug">
                          {isRight ? '✅ ' : '❌ '}
                          {q.stem}
                        </div>
                        <div className="text-[10px] font-bold text-emerald-200">
                          תשובה נכונה: {rightOpt?.text}
                        </div>
                        {!isRight && (
                          <div className="text-[10px] font-bold text-rose-200">
                            בחרת: {chosenOpt ? chosenOpt.text : 'לא נענתה'}
                          </div>
                        )}
                      </div>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-slate-300 shrink-0 mt-0.5" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-300 shrink-0 mt-0.5" />
                      )}
                    </button>

                    {isOpen && (
                      <div className="px-2.5 pb-2.5 pt-1.5 border-t border-white/10 space-y-1.5 text-[10.5px] leading-relaxed">
                        <p className="text-slate-100">
                          <span className="font-black text-violet-300">מנגנון: </span>
                          {q.mechanism}
                        </p>
                        <p className="text-slate-100">
                          <span className="font-black text-sky-300">היגיון קליני: </span>
                          {q.clinicalLogic}
                        </p>
                        <p className="text-slate-100">
                          <span className="font-black text-emerald-300">דגש סיעודי: </span>
                          {q.nursingFocus}
                        </p>
                        {q.lecturerNote && (
                          <p className="rounded-lg bg-amber-400/15 border border-amber-300/35 px-2 py-1 text-amber-100 font-bold">
                            🎓 {q.lecturerNote}
                          </p>
                        )}
                        <div className="pt-1 flex justify-end">
                          <ReportIssueButton
                            courseId="pharmacology_1"
                            itemId={q.id}
                            itemTitle={q.stem.slice(0, 90)}
                            screen="exam_sim"
                            compact
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <div className="grid grid-cols-2 gap-2 pb-2">
          <button
            type="button"
            onClick={handleStartExamSim}
            className="py-3 rounded-2xl bg-gradient-to-l from-amber-400 to-orange-400 text-slate-950 font-black text-[13px] flex items-center justify-center gap-1.5 active:scale-95"
          >
            <RotateCcw className="w-4 h-4" />
            <span>סימולציה חדשה</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('setup')}
            className="py-3 rounded-2xl bg-white/10 border border-white/15 text-white font-black text-[13px] active:scale-95"
          >
            חזרה לתרגול
          </button>
        </div>
      </main>
    );
  }

  // =========================================================================
  // VIEW 4: ACTIVE QUESTION RUNNER (PRACTICE OR 50Q EXAM SIMULATOR)
  // =========================================================================
  if (!currentQuestion) return null;
  const unit = PHARM_UNIT_BY_ID[currentQuestion.unitId];
  const isExam = mode === 'exam_sim';
  const selectedId = isExam ? examAnswers[currentQuestion.id] ?? null : practiceSelectedId;
  const answeredCount = Object.keys(examAnswers).length;

  return (
    <main className="relative flex-1 min-h-0 flex flex-col bg-gradient-to-b from-[#1a1333] via-[#121129] to-[#0b0d1f] text-slate-100 overflow-hidden">
      {/* Live Medal Toast */}
      {medalToast && (
        <div className="absolute top-14 inset-x-4 z-40 rounded-2xl bg-gradient-to-l from-amber-500/95 via-yellow-400/95 to-amber-300/95 text-slate-950 p-2.5 shadow-2xl border border-white/60 flex items-center gap-2.5">
          <MetallicMedal tier={medalToast.tier} emoji={medalToast.emoji} size={32} />
          <div className="min-w-0">
            <div className="text-[10px] font-black opacity-80">מדליה חדשה נפתחה!</div>
            <div className="text-[12.5px] font-black truncate">{medalToast.title}</div>
          </div>
        </div>
      )}

      {/* Top Runner Bar */}
      <header className="shrink-0 px-3.5 pt-2.5 pb-2 space-y-2 border-b border-white/[0.08] bg-[#131029]/90">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setMode('setup')}
            className="inline-flex items-center gap-1 px-2.5 h-8 rounded-full bg-white/[0.08] border border-white/15 text-[11px] font-extrabold active:scale-95"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>סיום</span>
          </button>

          <span className="font-mono-num text-[12px] font-black text-violet-100">
            שאלה {qIndex + 1} / {questions.length}
          </span>

          {isExam ? (
            <div className="flex items-center gap-1.5">
              {examTimed && (
                <span
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-full border font-mono-num text-[11px] font-black ${
                    examSecondsLeft <= 300
                      ? 'bg-rose-500/25 border-rose-400 text-rose-200 animate-pulse'
                      : 'bg-amber-400/15 border-amber-300/40 text-amber-200'
                  }`}
                >
                  <Clock className="w-3 h-3" />
                  {formatClock(examSecondsLeft)}
                </span>
              )}
              <button
                type="button"
                onClick={() => setJumpGridOpen(true)}
                aria-label="מפת שאלות"
                className="w-8 h-8 rounded-full bg-white/10 border border-white/15 flex items-center justify-center text-sky-200"
              >
                <Grid className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              {practiceStreak >= 2 && (
                <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-orange-500/25 border border-orange-400/50 text-[10.5px] font-black text-orange-200">
                  <Flame className="w-3 h-3" />
                  {practiceStreak}
                </span>
              )}
              <span className="text-[11px] font-mono-num font-black text-emerald-300">
                {practiceCorrect}/{practiceTotal}
              </span>
            </div>
          )}
        </div>

        <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full bg-gradient-to-l from-violet-400 via-sky-400 to-emerald-400 transition-all duration-300"
            style={{ width: `${((qIndex + 1) / Math.max(1, questions.length)) * 100}%` }}
          />
        </div>
      </header>

      {/* Scrollable Question + Options + Debrief */}
      <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 py-3 space-y-3">
        {/* Unit & Source Badges */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="text-[10.5px] font-extrabold px-2.5 py-0.5 rounded-full bg-violet-500/20 border border-violet-300/35 text-violet-100">
            {unit.emoji} {unit.shortTitle}
          </span>
          {currentQuestion.sourceTag === 'official_review' && (
            <span className="text-[9.5px] font-black px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/45 text-amber-200">
              🎓 שאלת חזרה מהמרצה
            </span>
          )}
          {currentQuestion.sourceTag === 'lecture_quiz' && (
            <span className="text-[9.5px] font-black px-2 py-0.5 rounded-full bg-sky-400/20 border border-sky-300/45 text-sky-200">
              📝 מתוך בוחן הרצאה
            </span>
          )}
        </div>

        {/* Question Stem Card */}
        <section className="rounded-[22px] border border-white/15 bg-[#1b1639]/90 p-3.5 space-y-2.5 shadow-lg">
          <h2 className="text-[14px] font-black text-white leading-relaxed">
            {currentQuestion.stem}
          </h2>

          {currentQuestion.vitals && currentQuestion.vitals.length > 0 && (
            <div className="grid grid-cols-3 gap-1.5">
              {currentQuestion.vitals.map((v, i) => (
                <div
                  key={i}
                  className={`rounded-xl border px-2 py-1.5 text-center ${
                    v.alert
                      ? 'bg-rose-500/20 border-rose-400/55 text-rose-100'
                      : 'bg-white/[0.06] border-white/12 text-slate-100'
                  }`}
                >
                  <div className="text-[9.5px] font-bold opacity-80">{v.label}</div>
                  <div className="text-[11.5px] font-black font-mono-num">{v.value}</div>
                </div>
              ))}
            </div>
          )}

          {currentQuestion.tableRows && currentQuestion.tableRows.length > 0 && (
            <div className="rounded-xl overflow-hidden border border-amber-300/30 bg-slate-950/60 text-[11px]">
              {currentQuestion.tableHeaders && (
                <div className="grid grid-cols-2 bg-amber-400/15 px-3 py-1.5 font-black text-amber-200">
                  <span>{currentQuestion.tableHeaders[0]}</span>
                  <span className="text-left">{currentQuestion.tableHeaders[1]}</span>
                </div>
              )}
              {currentQuestion.tableRows.map((row, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-2 px-3 py-1.5 border-t border-white/[0.06] font-bold text-slate-100"
                >
                  <span>{row.col1}</span>
                  <span className="text-left font-mono-num text-amber-100">{row.col2}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 4 Answer Options */}
        <div className="space-y-2">
          {shuffledOptions.map((opt, idx) => {
            const letter = ['א', 'ב', 'ג', 'ד'][idx] ?? '';
            const isSel = selectedId === opt.id;
            const isCorrect = opt.id === currentQuestion.correctId;

            let cls =
              'bg-white/[0.06] hover:bg-white/[0.11] border-white/[0.14] text-slate-100';
            if (isExam) {
              if (isSel) cls = 'bg-sky-500/25 border-sky-300 text-white shadow-md';
            } else if (practiceSelectedId) {
              if (isCorrect) cls = 'bg-emerald-500/25 border-emerald-400 text-emerald-100';
              else if (isSel) cls = 'bg-rose-500/25 border-rose-400 text-rose-100';
              else cls = 'bg-white/[0.03] border-white/[0.06] text-slate-400 opacity-65';
            }

            return (
              <button
                key={opt.id}
                type="button"
                disabled={!isExam && Boolean(practiceSelectedId)}
                onClick={() => {
                  if (isExam) {
                    setExamAnswers((prev) => ({ ...prev, [currentQuestion.id]: opt.id }));
                    hapticsEngine.vibrateCarouselSnap();
                  } else {
                    handlePracticeSelect(opt.id);
                  }
                }}
                className={`w-full rounded-2xl border p-3 text-right flex items-start gap-2.5 active:scale-[0.98] transition-all ${cls}`}
              >
                <span className="w-6 h-6 rounded-lg bg-white/10 flex items-center justify-center text-[11px] font-black shrink-0 mt-0.5">
                  {letter}
                </span>
                <span className="text-[12.5px] font-bold leading-snug flex-1">{opt.text}</span>
                {!isExam && practiceSelectedId && isCorrect && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
                )}
                {!isExam && practiceSelectedId && isSel && !isCorrect && (
                  <XCircle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
                )}
              </button>
            );
          })}
        </div>

        {/* Immediate 3-Part Clinical Debrief in Practice Mode */}
        {!isExam && practiceSelectedId && (
          <section className="rounded-[20px] border border-violet-300/35 bg-[#1c163a]/95 p-3.5 space-y-2 text-[11.5px] leading-relaxed shadow-xl">
            <div className="flex items-center justify-between gap-2">
              <div className="font-black text-[12.5px] text-white">
                {practiceSelectedId === currentQuestion.correctId
                  ? '✅ תשובה מדויקת!'
                  : '❌ הנה ההסבר המלא לשאלה:'}
              </div>
              <ReportIssueButton
                courseId="pharmacology_1"
                itemId={currentQuestion.id}
                itemTitle={currentQuestion.stem.slice(0, 90)}
                screen="pharm_practice"
                compact
              />
            </div>
            <div className="rounded-xl bg-white/[0.05] p-2.5">
              <span className="font-black text-violet-300">⚙️ מנגנון: </span>
              <span className="text-slate-100">{currentQuestion.mechanism}</span>
            </div>
            <div className="rounded-xl bg-white/[0.05] p-2.5">
              <span className="font-black text-sky-300">🧠 היגיון קליני: </span>
              <span className="text-slate-100">{currentQuestion.clinicalLogic}</span>
            </div>
            <div className="rounded-xl bg-white/[0.05] p-2.5">
              <span className="font-black text-emerald-300">🩺 דגש סיעודי: </span>
              <span className="text-slate-100">{currentQuestion.nursingFocus}</span>
            </div>
            {currentQuestion.lecturerNote && (
              <div className="rounded-xl bg-amber-400/15 border border-amber-300/45 p-2.5 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                <span className="text-amber-100 font-bold">
                  🎓 דגש מרצה למבחן: {currentQuestion.lecturerNote}
                </span>
              </div>
            )}
          </section>
        )}
      </div>

      {/* Bottom Action Bar */}
      <footer className="shrink-0 px-4 py-2.5 border-t border-white/10 bg-[#121029]/95">
        {isExam ? (
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={qIndex === 0}
              onClick={() => setQIndex((i) => Math.max(0, i - 1))}
              className="px-3 py-2.5 rounded-xl bg-white/10 disabled:opacity-35 text-[12px] font-black flex items-center gap-1"
            >
              <ChevronRight className="w-4 h-4" />
              <span>הקודם</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (answeredCount < questions.length) {
                  setConfirmSubmitOpen(true);
                } else {
                  submitExamSim(questions, examAnswers);
                }
              }}
              className="flex-1 py-2.5 rounded-xl bg-gradient-to-l from-amber-400 to-orange-400 text-slate-950 font-black text-[12.5px] shadow-md active:scale-95"
            >
              הגש מבחן ({answeredCount}/{questions.length})
            </button>

            <button
              type="button"
              disabled={qIndex + 1 >= questions.length}
              onClick={() => setQIndex((i) => Math.min(questions.length - 1, i + 1))}
              className="px-3 py-2.5 rounded-xl bg-violet-500/80 disabled:opacity-35 text-white text-[12px] font-black flex items-center gap-1"
            >
              <span>הבא</span>
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={!practiceSelectedId}
            onClick={handlePracticeNext}
            className="w-full py-3 rounded-2xl bg-gradient-to-l from-violet-500 to-sky-500 disabled:opacity-35 text-white font-black text-[13.5px] shadow-lg active:scale-[0.98] transition-all"
          >
            {qIndex + 1 >= questions.length && practiceLength === 'set10'
              ? 'לסיכום הסט'
              : 'לשאלה הבאה'}
          </button>
        )}
      </footer>

      {/* Partial-Exam Confirmation Dialog */}
      {isExam && confirmSubmitOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setConfirmSubmitOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-[24px] bg-[#1b153a] border border-amber-300/45 p-4 space-y-3 shadow-2xl text-right"
          >
            <div className="text-[15px] font-black text-white">להגיש מבחן חלקי?</div>
            <p className="text-[12px] font-semibold text-slate-300 leading-relaxed">
              ענית על <span className="font-mono-num font-black text-amber-200">{answeredCount}</span>{' '}
              מתוך <span className="font-mono-num font-black text-white">{questions.length}</span>{' '}
              שאלות. שאלות שלא נענו ייספרו כשגויות
              {answeredCount < 20 ? ' (מטבעות בונוס מוענקים החל מ-20 שאלות שנענו)' : ''}.
            </p>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setConfirmSubmitOpen(false)}
                className="py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-[12.5px] font-black text-white"
              >
                המשך לפתור
              </button>
              <button
                type="button"
                onClick={() => submitExamSim(questions, examAnswers)}
                className="py-2.5 rounded-xl bg-gradient-to-l from-amber-400 to-orange-400 text-slate-950 text-[12.5px] font-black"
              >
                הגש בכל זאת
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 50-Question Exam Navigator Drawer */}
      {isExam && jumpGridOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-end justify-center p-3"
          onClick={() => setJumpGridOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-[24px] bg-[#1a1538] border border-violet-300/35 p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="text-[13.5px] font-black text-white">
                מפת 50 השאלות ({answeredCount}/50 נענו)
              </div>
              <button
                type="button"
                onClick={() => setJumpGridOpen(false)}
                className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-10 gap-1.5">
              {questions.map((q, idx) => {
                const answered = Boolean(examAnswers[q.id]);
                const active = idx === qIndex;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      setQIndex(idx);
                      setJumpGridOpen(false);
                    }}
                    className={`h-8 rounded-lg font-mono-num text-[11px] font-black border transition-all ${
                      active
                        ? 'bg-amber-400 text-slate-950 border-white'
                        : answered
                          ? 'bg-emerald-500/30 border-emerald-400/50 text-emerald-100'
                          : 'bg-white/[0.06] border-white/12 text-slate-300'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
