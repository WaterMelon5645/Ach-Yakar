import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Coins,
  Crown,
  Flame,
  Heart,
  Pill,
  RotateCcw,
  Share2,
  ShieldAlert,
  Sparkles,
  Stethoscope,
  Timer,
  Trophy,
  XCircle,
} from 'lucide-react';
import { MetallicMedal } from '../../../core/components/MetallicMedal';
import { ReportIssueButton } from '../../../core/components/ReportIssueButton';
import { hapticsEngine } from '../../../core/engine/haptics';
import { soundEngine } from '../../../core/engine/sound';
import { submitCourseScore } from '../../../core/services/leaderboard';
import {
  encodeAvatarCode,
  recordPharm1MedRoomStep,
  recordPharm1ShiftComplete,
} from '../../../core/services/playerProfile';
import type {
  AchYakarProfile,
  MedalUnlockEvent,
  Pharm1DifficultyId,
} from '../../../core/types/platform';
import {
  MED_ROOM_BOSS_CASES,
  MED_ROOM_CASES,
} from '../data/medRoomCases';
import { PHARM_UNIT_BY_ID } from '../data/units';
import {
  MedRoomCase,
  MedRoomChoice,
  PHARM_DIFFICULTIES,
} from '../types';

interface MedRoomShiftScreenProps {
  profile: AchYakarProfile;
  difficulty: Pharm1DifficultyId;
  onProfileUpdated: (profile: AchYakarProfile) => void;
  onOpenLeaderboard: () => void;
  onExit: () => void;
}

interface MistakeRecord {
  caseData: MedRoomCase;
  reasonTag: string;
}

type RoundPhase = 'playing' | 'correct_flash' | 'debrief' | 'summary';

const ROUNDS_PER_WAVE = 5; // 5 regular rounds + 1 Boss (slot 6) per wave
const MAX_HEARTS = 3;

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const CAUSE_EFFECT_POOL = MED_ROOM_CASES.filter((c) => c.kind === 'cause_effect');
const ORDER_SAFETY_POOL = MED_ROOM_CASES.filter((c) => c.kind === 'order_safety');
const DRAWER_PICK_POOL = MED_ROOM_CASES.filter((c) => c.kind === 'drawer_pick');
const PK_BOSS_POOL = MED_ROOM_BOSS_CASES.filter((c) => c.kind === 'pk_calc');
const ANTIDOTE_BOSS_POOL = MED_ROOM_BOSS_CASES.filter((c) => c.kind === 'antidote_sos');

function buildInitialDeck(): {
  ce: MedRoomCase[];
  os: MedRoomCase[];
  dp: MedRoomCase[];
  pkBoss: MedRoomCase[];
  adBoss: MedRoomCase[];
} {
  return {
    ce: shuffleArray(CAUSE_EFFECT_POOL),
    os: shuffleArray(ORDER_SAFETY_POOL),
    dp: shuffleArray(DRAWER_PICK_POOL),
    pkBoss: shuffleArray(PK_BOSS_POOL),
    adBoss: shuffleArray(ANTIDOTE_BOSS_POOL),
  };
}

/** Pulls the next case for `(wave, slotInWave)` where slots 0..4 are varied regular rounds and slot 5 is Boss */
function drawNextCase(
  decks: ReturnType<typeof buildInitialDeck>,
  wave: number,
  slotInWave: number
): MedRoomCase {
  if (slotInWave === ROUNDS_PER_WAVE) {
    // Alternate PK Calc Boss and Antidote SOS Boss across waves!
    const useAntidote = wave % 2 === 0;
    if (useAntidote) {
      if (decks.adBoss.length === 0) decks.adBoss = shuffleArray(ANTIDOTE_BOSS_POOL);
      return decks.adBoss.pop()!;
    }
    if (decks.pkBoss.length === 0) decks.pkBoss = shuffleArray(PK_BOSS_POOL);
    return decks.pkBoss.pop()!;
  }

  // Pattern inside each wave guarantees all 3 regular round kinds appear cleanly
  const pattern: ('order_safety' | 'cause_effect' | 'drawer_pick')[] = [
    'order_safety',
    'cause_effect',
    'drawer_pick',
    'order_safety',
    'cause_effect',
  ];
  const pickKind = pattern[(slotInWave + (wave - 1)) % pattern.length];

  if (pickKind === 'order_safety') {
    if (decks.os.length === 0) decks.os = shuffleArray(ORDER_SAFETY_POOL);
    return decks.os.pop()!;
  }
  if (pickKind === 'drawer_pick') {
    if (decks.dp.length === 0) decks.dp = shuffleArray(DRAWER_PICK_POOL);
    return decks.dp.pop()!;
  }
  if (decks.ce.length === 0) decks.ce = shuffleArray(CAUSE_EFFECT_POOL);
  return decks.ce.pop()!;
}

const VIAL_CAP_COLORS = [
  'from-violet-400 to-purple-600',
  'from-sky-400 to-blue-600',
  'from-emerald-400 to-teal-600',
  'from-amber-400 to-orange-500',
];

export const MedRoomShiftScreen: React.FC<MedRoomShiftScreenProps> = ({
  profile,
  difficulty,
  onProfileUpdated,
  onOpenLeaderboard,
  onExit,
}) => {
  const diffCfg = PHARM_DIFFICULTIES[difficulty];
  const decksRef = useRef(buildInitialDeck());

  const [wave, setWave] = useState(1);
  const [slotInWave, setSlotInWave] = useState(0); // 0..4 regular, 5 = Boss
  const [currentCase, setCurrentCase] = useState<MedRoomCase>(() =>
    drawNextCase(decksRef.current, 1, 0)
  );
  const [roundNonce, setRoundNonce] = useState(0);

  const [hearts, setHearts] = useState(MAX_HEARTS);
  const [waveMistakes, setWaveMistakes] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [bossesWon, setBossesWon] = useState(0);

  const maxTimeForCase = currentCase.isBoss ? diffCfg.bossSeconds : diffCfg.secondsPerRound;
  const [timeLeft, setTimeLeft] = useState<number>(maxTimeForCase);

  const [phase, setPhase] = useState<RoundPhase>('playing');
  const [holdStep, setHoldStep] = useState<'decide' | 'pick_reason'>('decide');
  const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(null);
  const [flashBanner, setFlashBanner] = useState<{
    points: number;
    takeaway: string;
    waveBonusText?: string;
  } | null>(null);
  const [debriefHeadline, setDebriefHeadline] = useState('');
  const [mistakesLog, setMistakesLog] = useState<MistakeRecord[]>([]);
  const [medalToast, setMedalToast] = useState<MedalUnlockEvent | null>(null);
  const [sessionMedals, setSessionMedals] = useState<MedalUnlockEvent[]>([]);
  const [expandedMistakeIdx, setExpandedMistakeIdx] = useState<number | null>(null);

  const [summaryMeta, setSummaryMeta] = useState<{
    isNewPB: boolean;
    bankBonus: number;
    cloudStatus: 'saving' | 'saved' | 'local' | 'skipped';
  } | null>(null);

  const savedShiftRef = useRef(false);
  const autoAdvanceRef = useRef<number | null>(null);
  const medalToastRef = useRef<number | null>(null);

  // Shuffled choices / holdReasons per round
  const shuffledChoices = useMemo<MedRoomChoice[]>(() => {
    if (!currentCase.choices) return [];
    return shuffleArray([...currentCase.choices]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentCase, roundNonce]);

  const shuffledHoldReasons = useMemo<MedRoomChoice[]>(() => {
    if (!currentCase.holdReasons) return [];
    return shuffleArray([...currentCase.holdReasons]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentCase, roundNonce]);

  const showUnlockedMedals = useCallback((unlocked: MedalUnlockEvent[]) => {
    if (unlocked.length === 0) return;
    const first = unlocked[0];
    setSessionMedals((prev) => [...prev, ...unlocked]);
    setMedalToast(first);
    soundEngine.playMedalJingle(first.tier);
    hapticsEngine.vibratePositiveEvent();
    if (medalToastRef.current !== null) window.clearTimeout(medalToastRef.current);
    medalToastRef.current = window.setTimeout(() => {
      setMedalToast(null);
    }, 3200);
  }, []);

  const finalizeShift = useCallback(
    (finalScore: number, finalMaxStreak: number, finalCorrect: number, finalBosses: number, finalWave: number) => {
      if (savedShiftRef.current) return;
      savedShiftRef.current = true;
      setPhase('summary');

      const coinsEarned = Math.min(150, Math.round(finalCorrect * 4 + finalBosses * 12));
      const res = recordPharm1ShiftComplete({
        difficulty,
        score: finalScore,
        maxStreak: finalMaxStreak,
        coinsEarned,
      });
      onProfileUpdated(res.profile);
      if (res.newlyUnlockedMedals.length > 0) {
        showUnlockedMedals(res.newlyUnlockedMedals);
      }

      const nickname = res.profile.displayName.trim();
      if (finalScore > 0 && nickname.length > 0) {
        setSummaryMeta({
          isNewPB: res.isNewPB,
          bankBonus: res.bankBonus,
          cloudStatus: 'saving',
        });
        submitCourseScore({
          courseId: 'pharmacology_1',
          modeId: `medroom_${difficulty}`,
          nickname,
          playerId: res.profile.playerId,
          rawScore: finalScore,
          metaSummary: `גל ${Math.max(1, finalWave)} · רצף ${finalMaxStreak} · ${diffCfg.label}`,
          avatarCode: encodeAvatarCode(res.profile.avatar),
        })
          .then((sub) => {
            setSummaryMeta((prev) =>
              prev ? { ...prev, cloudStatus: sub.source === 'firebase' ? 'saved' : 'local' } : prev
            );
          })
          .catch(() => {
            setSummaryMeta((prev) => (prev ? { ...prev, cloudStatus: 'local' } : prev));
          });
      } else {
        setSummaryMeta({
          isNewPB: res.isNewPB,
          bankBonus: res.bankBonus,
          cloudStatus: 'skipped',
        });
      }
    },
    [difficulty, diffCfg.label, onProfileUpdated, showUnlockedMedals]
  );

  const advanceToNextRound = useCallback(
    (justClearedWave: boolean) => {
      if (autoAdvanceRef.current !== null) {
        window.clearTimeout(autoAdvanceRef.current);
        autoAdvanceRef.current = null;
      }

      const nextWave = justClearedWave ? wave + 1 : wave;
      const nextSlot = justClearedWave ? 0 : slotInWave + 1;
      const nextCase = drawNextCase(decksRef.current, nextWave, nextSlot);

      if (justClearedWave) {
        setWave(nextWave);
        setWaveMistakes(0);
      }
      setSlotInWave(nextSlot);
      setCurrentCase(nextCase);
      setRoundNonce((n) => n + 1);
      setHoldStep('decide');
      setSelectedChoiceId(null);
      setFlashBanner(null);
      setTimeLeft(nextCase.isBoss ? diffCfg.bossSeconds : diffCfg.secondsPerRound);
      setPhase('playing');

      // Dramatic entrance audio for Boss rounds!
      if (nextCase.isBoss) {
        if (nextCase.kind === 'antidote_sos') {
          soundEngine.playBossSiren();
          hapticsEngine.vibrateSosAlert();
        } else {
          soundEngine.playHospitalDingDong();
        }
      }
    },
    [wave, slotInWave, diffCfg.bossSeconds, diffCfg.secondsPerRound]
  );

  const handleCorrectAnswer = useCallback(
    (wasHoldOrder = false) => {
      const nextStreak = streak + 1;
      const nextMaxStreak = Math.max(maxStreak, nextStreak);
      const nextCorrect = correctCount + 1;
      const isBossRound = Boolean(currentCase.isBoss);
      const nextBosses = isBossRound ? bossesWon + 1 : bossesWon;
      const justClearedWave = slotInWave === ROUNDS_PER_WAVE;

      const basePts = isBossRound ? 260 : currentCase.kind === 'order_safety' ? 150 : 120;
      const speedBonus = Math.round((Math.max(0, timeLeft) / maxTimeForCase) * 60);
      const streakMult = 1 + Math.min(nextStreak, 10) * 0.1;
      let gained = Math.round((basePts + speedBonus) * streakMult * diffCfg.scoreMultiplier);

      let waveBonusText: string | undefined;
      if (justClearedWave) {
        const cleanBonus = waveMistakes === 0 ? 150 : 0;
        const wavePts = Math.round((250 + cleanBonus) * diffCfg.scoreMultiplier);
        gained += wavePts;
        waveBonusText =
          waveMistakes === 0
            ? `גל ${wave} הושלם נקי! +${wavePts} בונוס`
            : `גל ${wave} הושלם! +${wavePts} בונוס`;
        soundEngine.playCleanWaveFanfare();
        hapticsEngine.vibratePositiveEvent();
      } else {
        soundEngine.playSuccess(nextStreak, isBossRound);
        hapticsEngine.vibrateSuccess();
      }

      setScore((s) => s + gained);
      setStreak(nextStreak);
      setMaxStreak(nextMaxStreak);
      setCorrectCount(nextCorrect);
      setBossesWon(nextBosses);
      setFlashBanner({
        points: gained,
        takeaway: currentCase.shortTakeaway,
        waveBonusText,
      });
      setPhase('correct_flash');

      const stepRes = recordPharm1MedRoomStep({
        caseId: currentCase.id,
        unitId: currentCase.unitId,
        roundKind: currentCase.kind,
        wasHoldOrder,
        isCorrect: true,
        currentStreak: nextStreak,
      });
      onProfileUpdated(stepRes.profile);
      showUnlockedMedals(stepRes.newlyUnlockedMedals);

      autoAdvanceRef.current = window.setTimeout(() => {
        advanceToNextRound(justClearedWave);
      }, justClearedWave ? 1750 : 1250);
    },
    [
      streak,
      maxStreak,
      correctCount,
      bossesWon,
      currentCase,
      slotInWave,
      timeLeft,
      maxTimeForCase,
      diffCfg.scoreMultiplier,
      waveMistakes,
      wave,
      onProfileUpdated,
      showUnlockedMedals,
      advanceToNextRound,
    ]
  );

  const handleWrongAnswer = useCallback(
    (headlineReason: string) => {
      const nextHearts = Math.max(0, hearts - 1);
      setHearts(nextHearts);
      setWaveMistakes((m) => m + 1);
      setStreak(0);
      setDebriefHeadline(headlineReason);
      setMistakesLog((prev) => [...prev, { caseData: currentCase, reasonTag: headlineReason }]);
      setPhase('debrief');

      soundEngine.playError(true);
      hapticsEngine.vibrateError(true);

      const stepRes = recordPharm1MedRoomStep({
        caseId: currentCase.id,
        unitId: currentCase.unitId,
        roundKind: currentCase.kind,
        isCorrect: false,
        currentStreak: 0,
      });
      onProfileUpdated(stepRes.profile);
    },
    [hearts, currentCase, onProfileUpdated]
  );

  // Smooth 100ms timer while playing
  useEffect(() => {
    if (phase !== 'playing') return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 0.1) {
          window.clearInterval(id);
          return 0;
        }
        return Math.max(0, Number((prev - 0.1).toFixed(1)));
      });
    }, 100);
    return () => window.clearInterval(id);
  }, [phase]);

  // Trigger timeout mistake when clock hits 0
  useEffect(() => {
    if (phase === 'playing' && timeLeft <= 0) {
      handleWrongAnswer('נגמר הזמן בסבב!');
    }
  }, [phase, timeLeft, handleWrongAnswer]);

  useEffect(() => {
    return () => {
      if (autoAdvanceRef.current !== null) window.clearTimeout(autoAdvanceRef.current);
      if (medalToastRef.current !== null) window.clearTimeout(medalToastRef.current);
    };
  }, []);

  // Interaction handlers
  const handleSelectFourChoice = (choiceId: string) => {
    if (phase !== 'playing') return;
    setSelectedChoiceId(choiceId);
    if (choiceId === currentCase.correctChoiceId) {
      handleCorrectAnswer(false);
    } else {
      handleWrongAnswer('בחירה שגויה — בדקו את ההיגיון הקליני');
    }
  };

  const handleOrderDecision = (decision: 'approve' | 'hold') => {
    if (phase !== 'playing' || holdStep !== 'decide') return;
    if (currentCase.isSafeOrder) {
      if (decision === 'approve') {
        handleCorrectAnswer(false);
      } else {
        handleWrongAnswer('עצרתם פקודה שהייתה למעשה תקינה ובטוחה!');
      }
    } else {
      if (decision === 'approve') {
        handleWrongAnswer('אישרתם פקודה עם דגל אדום קליני!');
      } else {
        // Correct first step! Grant full +5s bonus and ask for the exact clinical red flag
        soundEngine.playItemCatch(true);
        hapticsEngine.vibrateSuccess();
        setTimeLeft((t) => Number((t + 5).toFixed(1)));
        setHoldStep('pick_reason');
      }
    }
  };

  const handlePickHoldReason = (reasonId: string) => {
    if (phase !== 'playing' || holdStep !== 'pick_reason') return;
    setSelectedChoiceId(reasonId);
    if (reasonId === currentCase.correctHoldReasonId) {
      handleCorrectAnswer(true);
    } else {
      handleWrongAnswer('עצרתם בזמן, אך סיבת העצירה המדויקת שונה!');
    }
  };

  const handleContinueAfterDebrief = () => {
    if (hearts <= 0) {
      finalizeShift(score, maxStreak, correctCount, bossesWon, wave);
    } else {
      const justEndedWave = slotInWave === ROUNDS_PER_WAVE;
      advanceToNextRound(justEndedWave);
    }
  };

  const handleRestartShift = () => {
    if (autoAdvanceRef.current !== null) window.clearTimeout(autoAdvanceRef.current);
    decksRef.current = buildInitialDeck();
    savedShiftRef.current = false;
    const firstCase = drawNextCase(decksRef.current, 1, 0);
    setWave(1);
    setSlotInWave(0);
    setCurrentCase(firstCase);
    setRoundNonce((n) => n + 1);
    setHearts(MAX_HEARTS);
    setWaveMistakes(0);
    setScore(0);
    setStreak(0);
    setMaxStreak(0);
    setCorrectCount(0);
    setBossesWon(0);
    setTimeLeft(diffCfg.secondsPerRound);
    setHoldStep('decide');
    setSelectedChoiceId(null);
    setFlashBanner(null);
    setMistakesLog([]);
    setSessionMedals([]);
    setSummaryMeta(null);
    setExpandedMistakeIdx(null);
    setPhase('playing');
  };

  const handleShareChallenge = () => {
    const cleanName = encodeURIComponent(profile.displayName.trim() || 'אח יקר');
    const url = `${window.location.origin}/?challenger=${cleanName}&target=${score}&course=pharmacology_1`;
    const text = `💊 הצלחתי להגיע ל-${score.toLocaleString('en-US')} נק׳ במשמרת חדר התרופות של "אח יקר" (רמת ${diffCfg.label}, רצף ${maxStreak})! נראה אותך עוקף אותי:\n${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  // =========================================================================
  // END-OF-RUN SUMMARY SCREEN
  // =========================================================================
  if (phase === 'summary') {
    const rank =
      score >= 4500 ? 'S' : score >= 2600 ? 'A' : score >= 1200 ? 'B' : 'C';
    const rankLabel =
      rank === 'S'
        ? 'אלוף/ת חדר התרופות!'
        : rank === 'A'
          ? 'שליטה קלינית מרשימה!'
          : rank === 'B'
            ? 'משמרת טובה — מתקרבים לשיא!'
            : 'חימום מצוין — עברו על התחקיר למטה!';

    return (
      <main className="flex-1 min-h-0 flex flex-col bg-gradient-to-b from-[#1c1336] via-[#131029] to-[#0b0c1e] text-slate-100 overflow-y-auto no-scrollbar p-4 space-y-3.5">
        {/* Hero Result Card */}
        <section className="rounded-[26px] border border-violet-300/40 bg-gradient-to-br from-[#2a1d54] via-[#1d163c] to-[#13112b] p-4 text-center space-y-3 shadow-2xl">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-violet-400/20 border border-violet-300/40 text-violet-100">
              {diffCfg.label} · {diffCfg.multiplierLabel}
            </span>
            {summaryMeta?.isNewPB && (
              <span className="inline-flex items-center gap-1 text-[10px] font-black px-2.5 py-0.5 rounded-full bg-amber-400/25 border border-amber-300/60 text-amber-200 animate-pulse">
                <Sparkles className="w-3 h-3" />
                שיא אישי חדש!
              </span>
            )}
          </div>

          <div className="flex items-center justify-center gap-3">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-300 via-yellow-400 to-orange-500 flex items-center justify-center shadow-[0_8px_24px_-4px_rgba(251,191,36,0.6)]">
              <span className="text-[32px] font-black text-slate-950 leading-none">{rank}</span>
            </div>
            <div className="text-right">
              <div className="text-[11px] font-bold text-violet-200/85">ניקוד משמרת סופי</div>
              <div className="font-mono-num text-[30px] font-black text-white leading-tight">
                {score.toLocaleString('en-US')}
              </div>
              <div className="text-[11px] font-extrabold text-amber-200">{rankLabel}</div>
            </div>
          </div>

          {/* 4 Run KPIs */}
          <div className="grid grid-cols-4 gap-1.5 pt-2 border-t border-white/10">
            <div className="rounded-xl bg-white/[0.06] p-2">
              <div className="font-mono-num text-[14px] font-black text-emerald-300">
                {correctCount}
              </div>
              <div className="text-[9.5px] font-bold text-slate-300">נכונות</div>
            </div>
            <div className="rounded-xl bg-white/[0.06] p-2">
              <div className="font-mono-num text-[14px] font-black text-violet-200">
                {bossesWon}
              </div>
              <div className="text-[9.5px] font-bold text-slate-300">בוסים</div>
            </div>
            <div className="rounded-xl bg-white/[0.06] p-2">
              <div className="font-mono-num text-[14px] font-black text-orange-300">
                {maxStreak}
              </div>
              <div className="text-[9.5px] font-bold text-slate-300">רצף שיא</div>
            </div>
            <div className="rounded-xl bg-amber-400/15 border border-amber-300/35 p-2">
              <div className="font-mono-num text-[14px] font-black text-amber-200 flex items-center justify-center gap-0.5">
                <Coins className="w-3 h-3" />+{summaryMeta?.bankBonus ?? 0}
              </div>
              <div className="text-[9.5px] font-bold text-amber-100/80">לקופה</div>
            </div>
          </div>

          {summaryMeta && summaryMeta.cloudStatus !== 'skipped' && (
            <div className="text-[10.5px] font-bold text-emerald-200/90">
              {summaryMeta.cloudStatus === 'saving'
                ? 'שומר שיא בפודיום פרמקולוגיה...'
                : summaryMeta.cloudStatus === 'saved'
                  ? '🏆 השיא נשמר בפודיום פרמקולוגיה העולמי!'
                  : '🏆 השיא נשמר במכשיר המקומי!'}
            </div>
          )}
        </section>

        {/* Newly Unlocked Medals in this shift */}
        {sessionMedals.length > 0 && (
          <section className="rounded-2xl border border-amber-400/40 bg-amber-500/10 p-3 space-y-2">
            <div className="text-[12px] font-black text-amber-200 flex items-center gap-1.5">
              <Award className="w-4 h-4" />
              <span>מדליות חדשות שנפתחו במשמרת!</span>
            </div>
            <div className="space-y-1.5">
              {sessionMedals.map((m, idx) => (
                <div
                  key={`${m.medalId}-${m.tier}-${idx}`}
                  className="flex items-center gap-2.5 rounded-xl bg-slate-950/40 p-2 border border-amber-300/25"
                >
                  <MetallicMedal tier={m.tier} emoji={m.emoji} size={34} />
                  <div className="min-w-0">
                    <div className="text-[12px] font-black text-white">{m.title}</div>
                    <div className="text-[10px] font-semibold text-amber-200/85">
                      {m.description}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Mistakes Clinical Review Accordion */}
        {mistakesLog.length > 0 && (
          <section className="rounded-2xl border border-rose-400/35 bg-[#1b142d]/90 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-[12.5px] font-black text-rose-200 flex items-center gap-1.5">
                <Stethoscope className="w-4 h-4" />
                <span>תחקיר טעויות מהמשמרת ({mistakesLog.length})</span>
              </h3>
              <span className="text-[10px] font-bold text-slate-400">לחצו לפירוט</span>
            </div>

            <div className="space-y-1.5">
              {mistakesLog.map((item, idx) => {
                const isOpen = expandedMistakeIdx === idx;
                return (
                  <div
                    key={`${item.caseData.id}-${idx}`}
                    className="rounded-xl border border-white/10 bg-white/[0.04] overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedMistakeIdx(isOpen ? null : idx)}
                      className="w-full p-2.5 text-right flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-[11.5px] font-black text-white truncate">
                          {item.caseData.headline}
                        </div>
                        <div className="text-[10px] font-bold text-emerald-300 mt-0.5">
                          ✅ {item.caseData.shortTakeaway}
                        </div>
                      </div>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                    </button>
                    {isOpen && (
                      <div className="px-2.5 pb-2.5 pt-1 border-t border-white/10 space-y-1.5 text-[10.5px] leading-relaxed">
                        <p className="text-slate-200">
                          <span className="font-black text-violet-300">מנגנון: </span>
                          {item.caseData.mechanism}
                        </p>
                        <p className="text-slate-200">
                          <span className="font-black text-sky-300">היגיון קליני: </span>
                          {item.caseData.clinicalLogic}
                        </p>
                        <p className="text-slate-200">
                          <span className="font-black text-emerald-300">דגש סיעודי: </span>
                          {item.caseData.nursingFocus}
                        </p>
                        {item.caseData.lecturerNote && (
                          <p className="rounded-lg bg-amber-400/15 border border-amber-300/35 px-2 py-1 text-amber-100 font-bold">
                            🎓 {item.caseData.lecturerNote}
                          </p>
                        )}
                        <div className="pt-1 flex justify-end">
                          <ReportIssueButton
                            courseId="pharmacology_1"
                            itemId={item.caseData.id}
                            itemTitle={item.caseData.headline}
                            screen="medroom_summary"
                            compact
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Action Buttons */}
        <div className="space-y-2 pb-2">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleRestartShift}
              className="py-3 rounded-2xl bg-gradient-to-l from-violet-500 to-fuchsia-500 text-white font-black text-[13px] flex items-center justify-center gap-1.5 shadow-lg active:scale-95 transition-all"
            >
              <RotateCcw className="w-4 h-4" />
              <span>משמרת נוספת</span>
            </button>
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="py-3 rounded-2xl bg-amber-400/20 hover:bg-amber-400/30 border border-amber-300/45 text-amber-100 font-black text-[13px] flex items-center justify-center gap-1.5 active:scale-95 transition-all"
            >
              <Trophy className="w-4 h-4" />
              <span>פודיום 3D</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleShareChallenge}
              className="py-2.5 rounded-2xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-100 font-extrabold text-[12px] flex items-center justify-center gap-1.5 active:scale-95 transition-all"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>אתגר בוואטסאפ</span>
            </button>
            <button
              type="button"
              onClick={onExit}
              className="py-2.5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-slate-100 font-extrabold text-[12px] active:scale-95 transition-all"
            >
              חזרה ללובי
            </button>
          </div>
        </div>
      </main>
    );
  }

  // =========================================================================
  // LIVE GAMEPLAY HUD + CASE ARENA
  // =========================================================================
  const unit = PHARM_UNIT_BY_ID[currentCase.unitId];
  const timerPct = Math.max(0, Math.min(100, (timeLeft / maxTimeForCase) * 100));
  const isBoss = Boolean(currentCase.isBoss);
  const roundNumberInWave = slotInWave + 1;

  return (
    <main className="relative flex-1 min-h-0 flex flex-col bg-gradient-to-b from-[#1a1234] via-[#121028] to-[#0a0c1d] text-slate-100 overflow-hidden">
      {/* Live Medal Unlocked Toast */}
      {medalToast && (
        <div className="absolute top-14 inset-x-4 z-40 rounded-2xl bg-gradient-to-l from-amber-500/95 via-yellow-400/95 to-amber-300/95 text-slate-950 p-2.5 shadow-2xl border border-white/60 flex items-center gap-2.5 animate-bounce">
          <MetallicMedal tier={medalToast.tier} emoji={medalToast.emoji} size={34} />
          <div className="min-w-0">
            <div className="text-[10px] font-black uppercase tracking-wide opacity-80">
              מדליה חדשה נפתחה!
            </div>
            <div className="text-[12.5px] font-black truncate">{medalToast.title}</div>
          </div>
        </div>
      )}

      {/* TOP SHIFT HUD */}
      <header className="shrink-0 px-3.5 pt-2.5 pb-2 space-y-2 border-b border-white/[0.08] bg-[#130f29]/90 backdrop-blur-md">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onExit}
            aria-label="יציאה מהמשמרת"
            className="w-8 h-8 rounded-full bg-white/[0.08] border border-white/15 flex items-center justify-center text-slate-200 active:scale-95"
          >
            <ArrowRight className="w-4 h-4" />
          </button>

          {/* 3 Equal Fair Hearts */}
          <div className="flex items-center gap-1" aria-label={`${hearts} לבבות`}>
            {Array.from({ length: MAX_HEARTS }).map((_, idx) => {
              const alive = idx < hearts;
              return (
                <Heart
                  key={idx}
                  className={`w-4.5 h-4.5 transition-all duration-300 ${
                    alive
                      ? 'fill-rose-500 text-rose-400 drop-shadow-[0_0_6px_rgba(244,63,94,0.6)]'
                      : 'text-slate-600 scale-90 opacity-45'
                  }`}
                />
              );
            })}
          </div>

          {/* Wave & Slot Pill */}
          <div
            className={`px-2.5 py-0.5 rounded-full border text-[10.5px] font-black ${
              isBoss
                ? 'bg-amber-400/25 border-amber-300/60 text-amber-200'
                : 'bg-violet-400/20 border-violet-300/40 text-violet-100'
            }`}
          >
            {isBoss ? `👑 בוס גל ${wave}` : `גל ${wave} · ${roundNumberInWave}/${ROUNDS_PER_WAVE}`}
          </div>

          {/* Score + Streak */}
          <div className="flex items-center gap-1.5">
            {streak >= 2 && (
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-orange-500/25 border border-orange-400/50 text-[10px] font-black text-orange-200">
                <Flame className="w-3 h-3" />
                {streak}
              </span>
            )}
            <span className="font-mono-num text-[14px] font-black text-white">
              {score.toLocaleString('en-US')}
            </span>
          </div>
        </div>

        {/* Countdown Bar + Seconds */}
        <div className="flex items-center gap-2">
          <div className="flex-1 h-2 rounded-full bg-white/10 overflow-hidden">
            <div
              className={`h-full transition-all duration-100 ${
                timeLeft <= 4
                  ? 'bg-gradient-to-l from-rose-500 to-red-400'
                  : isBoss
                    ? 'bg-gradient-to-l from-amber-400 via-orange-400 to-rose-400'
                    : 'bg-gradient-to-l from-emerald-400 via-sky-400 to-violet-400'
              }`}
              style={{ width: `${timerPct}%` }}
            />
          </div>
          <span
            className={`font-mono-num text-[11px] font-black w-9 text-left flex items-center gap-0.5 ${
              timeLeft <= 4 ? 'text-rose-300 animate-pulse' : 'text-slate-300'
            }`}
          >
            <Timer className="w-3 h-3" />
            {Math.ceil(timeLeft)}
          </span>
        </div>
      </header>

      {/* MAIN CASE STAGE */}
      <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 py-3 space-y-3">
        {/* Round Type Header + Optional Unit Tag (hidden in Clinical Expert for extra challenge!) */}
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10.5px] font-black ${
              isBoss
                ? currentCase.kind === 'antidote_sos'
                  ? 'bg-rose-500/25 border-rose-400/60 text-rose-100'
                  : 'bg-amber-400/20 border-amber-300/60 text-amber-100'
                : currentCase.kind === 'order_safety'
                  ? 'bg-sky-500/20 border-sky-400/50 text-sky-100'
                  : currentCase.kind === 'drawer_pick'
                    ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-100'
                    : 'bg-violet-500/20 border-violet-300/50 text-violet-100'
            }`}
          >
            {isBoss && <Crown className="w-3.5 h-3.5" />}
            <span>{currentCase.badgeText}</span>
          </span>

          {diffCfg.showUnitHint && (
            <span className="text-[10.5px] font-bold text-slate-300 truncate">
              {unit.emoji} {unit.shortTitle}
            </span>
          )}
        </div>

        {/* ================= ROUND TYPE A: ORDER SAFETY (DIGITAL MAR CARD) ================= */}
        {currentCase.kind === 'order_safety' && currentCase.orderCard && (
          <div className="space-y-3">
            <section className="rounded-[22px] border border-sky-300/35 bg-gradient-to-br from-[#192646] via-[#15203b] to-[#111930] p-3.5 shadow-xl space-y-2.5">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
                <span className="text-[11px] font-extrabold text-sky-200">
                  📋 {currentCase.orderCard.patientAgeSex}
                </span>
                <span className="text-[9.5px] font-black px-2 py-0.5 rounded-md bg-white/10 text-slate-200">
                  פקודת MAR
                </span>
              </div>

              <div className="rounded-xl bg-slate-950/55 border border-sky-400/30 p-3 space-y-1">
                <div className="flex items-center gap-2">
                  <Pill className="w-4 h-4 text-amber-300 shrink-0" />
                  <span className="text-[16px] font-black text-white leading-tight" dir="ltr">
                    {currentCase.orderCard.drugName}
                  </span>
                </div>
                <div className="text-[12px] font-extrabold text-amber-200">
                  {currentCase.orderCard.doseAndRoute}
                </div>
                {currentCase.orderCard.backgroundMeds && (
                  <div className="text-[11px] font-semibold text-slate-300 pt-1 border-t border-white/10">
                    רקע / תרופות נוספות: {currentCase.orderCard.backgroundMeds}
                  </div>
                )}
              </div>

              {currentCase.orderCard.vitals && currentCase.orderCard.vitals.length > 0 && (
                <div
                  className={`grid gap-1.5 ${
                    currentCase.orderCard.vitals.length === 2 ? 'grid-cols-2' : 'grid-cols-3'
                  }`}
                >
                  {currentCase.orderCard.vitals.map((v, idx) => {
                    const revealAlert =
                      v.alert && (phase !== 'playing' || holdStep === 'pick_reason');
                    return (
                      <div
                        key={idx}
                        className={`rounded-xl border px-2 py-1.5 text-center ${
                          revealAlert
                            ? 'bg-rose-500/20 border-rose-400/60 text-rose-100'
                            : 'bg-white/[0.05] border-white/10 text-slate-100'
                        }`}
                      >
                        <div className="text-[9.5px] font-bold opacity-80 truncate">{v.label}</div>
                        <div className="text-[11.5px] font-black font-mono-num leading-tight mt-0.5">
                          {v.value}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Step 1: Approve vs Hold */}
            {holdStep === 'decide' ? (
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={phase !== 'playing'}
                  onClick={() => handleOrderDecision('approve')}
                  className="py-4 px-3 rounded-[20px] bg-gradient-to-b from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 border border-emerald-300/60 text-slate-950 font-black text-[15px] flex flex-col items-center justify-center gap-1 shadow-[0_10px_24px_-6px_rgba(16,185,129,0.55)] active:scale-95 transition-all"
                >
                  <CheckCircle2 className="w-6 h-6" />
                  <span>אשר מתן</span>
                  <span className="text-[10px] font-extrabold opacity-80">הפקודה בטוחה</span>
                </button>

                <button
                  type="button"
                  disabled={phase !== 'playing'}
                  onClick={() => handleOrderDecision('hold')}
                  className="py-4 px-3 rounded-[20px] bg-gradient-to-b from-rose-500 to-red-600 hover:from-rose-400 hover:to-red-500 border border-rose-300/60 text-white font-black text-[15px] flex flex-col items-center justify-center gap-1 shadow-[0_10px_24px_-6px_rgba(244,63,94,0.55)] active:scale-95 transition-all"
                >
                  <ShieldAlert className="w-6 h-6" />
                  <span>עצור פקודה!</span>
                  <span className="text-[10px] font-extrabold opacity-90">יש דגל אדום</span>
                </button>
              </div>
            ) : (
              /* Step 2: Pick Exact Red Flag Reason (+5s bonus!) */
              <div className="space-y-2">
                <div className="rounded-xl bg-amber-400/20 border border-amber-300/50 px-3 py-2 text-[11.5px] font-black text-amber-100 flex items-center justify-between">
                  <span>🛑 יופי שעצרת! מה הסיבה המדויקת לעצירה?</span>
                  <span className="font-mono-num text-[10.5px] text-emerald-300">+5 שנ׳</span>
                </div>
                {shuffledHoldReasons.map((r) => {
                  const isSel = selectedChoiceId === r.id;
                  const isRight = r.id === currentCase.correctHoldReasonId;
                  let cls =
                    'bg-white/[0.07] hover:bg-white/[0.13] border-white/[0.16] text-white';
                  if (phase !== 'playing') {
                    if (isRight) cls = 'bg-emerald-500/25 border-emerald-400 text-emerald-100';
                    else if (isSel) cls = 'bg-rose-500/25 border-rose-400 text-rose-100';
                    else cls = 'bg-white/[0.03] border-white/[0.08] text-slate-400 opacity-60';
                  }
                  return (
                    <button
                      key={r.id}
                      type="button"
                      disabled={phase !== 'playing'}
                      onClick={() => handlePickHoldReason(r.id)}
                      className={`w-full rounded-2xl border p-3 text-right active:scale-[0.98] transition-all ${cls}`}
                    >
                      <div className="text-[13px] font-black leading-snug">{r.title}</div>
                      {phase !== 'playing' && r.subtitle && (
                        <div className="text-[10.5px] font-semibold opacity-80 mt-0.5">
                          {r.subtitle}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ================= ROUND TYPE B/C/BOSS: PROMPT + 4 CHOICES OR 4 VIALS ================= */}
        {currentCase.kind !== 'order_safety' && (
          <div className="space-y-3">
            <section
              className={`rounded-[22px] border p-3.5 shadow-xl space-y-2.5 ${
                isBoss
                  ? currentCase.kind === 'antidote_sos'
                    ? 'border-rose-400/50 bg-gradient-to-br from-[#341427] via-[#241229] to-[#171026]'
                    : 'border-amber-400/50 bg-gradient-to-br from-[#302147] via-[#21173b] to-[#16122c]'
                  : 'border-violet-300/30 bg-gradient-to-br from-[#231a45] via-[#1a1536] to-[#131129]'
              }`}
            >
              <h2 className="text-[14.5px] font-black text-white leading-snug">
                {currentCase.headline}
              </h2>
              {currentCase.subline && (
                <p className="text-[11.5px] font-semibold text-violet-100/85 leading-snug">
                  {currentCase.subline}
                </p>
              )}

              {/* Optional Vitals for SOS Antidote / Drawer Pick */}
              {currentCase.vitals && currentCase.vitals.length > 0 && (
                <div
                  className={`grid gap-1.5 pt-1 ${
                    currentCase.vitals.length === 2 ? 'grid-cols-2' : 'grid-cols-3'
                  }`}
                >
                  {currentCase.vitals.map((v, idx) => (
                    <div
                      key={idx}
                      className={`rounded-xl border px-2 py-1.5 text-center ${
                        v.alert
                          ? 'bg-rose-500/25 border-rose-400/65 text-rose-100'
                          : 'bg-white/[0.06] border-white/15 text-slate-100'
                      }`}
                    >
                      <div className="text-[9.5px] font-bold opacity-85 truncate">{v.label}</div>
                      <div className="text-[11.5px] font-black font-mono-num leading-tight mt-0.5">
                        {v.value}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Optional PK Mini-Table for PK Bosses */}
              {currentCase.tableRows && currentCase.tableRows.length > 0 && (
                <div className="rounded-xl overflow-hidden border border-amber-300/30 bg-slate-950/60 text-[11px]">
                  {currentCase.tableHeaders && (
                    <div className="grid grid-cols-2 bg-amber-400/15 px-3 py-1.5 font-black text-amber-200 border-b border-amber-300/20">
                      <span>{currentCase.tableHeaders[0]}</span>
                      <span className="text-left">{currentCase.tableHeaders[1]}</span>
                    </div>
                  )}
                  {currentCase.tableRows.map((row, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-2 px-3 py-1.5 border-b border-white/[0.06] last:border-b-0 font-bold text-slate-100"
                    >
                      <span>{row.col1}</span>
                      <span className="text-left font-mono-num text-amber-100">{row.col2}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Drawer Pick renders as 2x2 Tactile Pharmacy Vials; others as crisp stacked buttons */}
            {currentCase.kind === 'drawer_pick' ? (
              <div className="grid grid-cols-2 gap-2.5">
                {shuffledChoices.map((ch, idx) => {
                  const isSel = selectedChoiceId === ch.id;
                  const isRight = ch.id === currentCase.correctChoiceId;
                  let cardCls =
                    'bg-white/[0.06] hover:bg-white/[0.11] border-white/[0.16] text-white';
                  if (phase !== 'playing') {
                    if (isRight) cardCls = 'bg-emerald-500/25 border-emerald-400 text-emerald-100';
                    else if (isSel) cardCls = 'bg-rose-500/25 border-rose-400 text-rose-100';
                    else cardCls = 'bg-white/[0.03] border-white/[0.06] text-slate-400 opacity-60';
                  }
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      disabled={phase !== 'playing'}
                      onClick={() => handleSelectFourChoice(ch.id)}
                      className={`relative rounded-[20px] border p-3 text-right flex flex-col justify-between min-h-[104px] overflow-hidden active:scale-[0.97] transition-all ${cardCls}`}
                    >
                      {/* Colored Pharmacy Vial Cap Bar */}
                      <div
                        className={`h-1.5 w-12 rounded-full bg-gradient-to-l mb-2 ${VIAL_CAP_COLORS[idx % VIAL_CAP_COLORS.length]}`}
                      />
                      <div>
                        <div className="text-[13px] font-black leading-tight">{ch.title}</div>
                        {phase !== 'playing' && ch.subtitle && (
                          <div className="text-[10px] font-semibold opacity-80 mt-1 leading-snug">
                            {ch.subtitle}
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-2">
                {shuffledChoices.map((ch) => {
                  const isSel = selectedChoiceId === ch.id;
                  const isRight = ch.id === currentCase.correctChoiceId;
                  let btnCls =
                    'bg-white/[0.06] hover:bg-white/[0.12] border-white/[0.15] text-white';
                  if (phase !== 'playing') {
                    if (isRight) btnCls = 'bg-emerald-500/25 border-emerald-400 text-emerald-100';
                    else if (isSel) btnCls = 'bg-rose-500/25 border-rose-400 text-rose-100';
                    else btnCls = 'bg-white/[0.03] border-white/[0.06] text-slate-400 opacity-60';
                  }
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      disabled={phase !== 'playing'}
                      onClick={() => handleSelectFourChoice(ch.id)}
                      className={`w-full rounded-2xl border p-3 text-right active:scale-[0.98] transition-all ${btnCls}`}
                    >
                      <div className="text-[13px] font-black leading-snug">{ch.title}</div>
                      {phase !== 'playing' && ch.subtitle && (
                        <div className="text-[10.5px] font-semibold opacity-80 mt-0.5 leading-snug">
                          {ch.subtitle}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Instant Green Success Banner */}
        {phase === 'correct_flash' && flashBanner && (
          <button
            type="button"
            onClick={() => advanceToNextRound(slotInWave === ROUNDS_PER_WAVE)}
            className="w-full rounded-2xl border border-emerald-400/60 bg-emerald-500/20 p-3 text-right space-y-1 shadow-lg"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12.5px] font-black text-emerald-200 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>מדויק! +{flashBanner.points} נק׳</span>
              </span>
              <span className="text-[10px] font-bold text-emerald-100/80">המשך ›</span>
            </div>
            {flashBanner.waveBonusText && (
              <div className="text-[11.5px] font-black text-amber-200">
                🎉 {flashBanner.waveBonusText}
              </div>
            )}
            <p className="text-[11px] font-bold text-emerald-50/95 leading-snug">
              {flashBanner.takeaway}
            </p>
          </button>
        )}
      </div>

      {/* INSTANT 3-PART CLINICAL DEBRIEF MODAL ON MISTAKE */}
      {phase === 'debrief' && (
        <div className="absolute inset-0 z-30 bg-slate-950/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-3">
          <div className="w-full max-w-md max-h-[86dvh] overflow-y-auto no-scrollbar rounded-[26px] border border-rose-400/50 bg-gradient-to-b from-[#26142f] via-[#19122b] to-[#110f22] p-4 shadow-2xl space-y-3">
            <div className="flex items-start gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-rose-500/25 border border-rose-400/50 flex items-center justify-center shrink-0">
                <XCircle className="w-5 h-5 text-rose-300" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[13.5px] font-black text-rose-200 leading-tight">
                  {debriefHeadline}
                </div>
                <div className="text-[11px] font-bold text-slate-300 mt-0.5">
                  {hearts > 0
                    ? `נותרו ${hearts} לבבות — קחו שנייה להפנים והמשיכו!`
                    : 'אזלו כל 3 הלבבות — התחקיר יישמר בסיכום המשמרת'}
                </div>
              </div>
            </div>

            {/* Golden Takeaway */}
            <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/40 px-3 py-2 text-[12px] font-black text-emerald-100 leading-snug">
              ✅ {currentCase.shortTakeaway}
            </div>

            {/* 3-Part Nursing Clinical Debrief */}
            <div className="space-y-2 text-[11.5px] leading-relaxed">
              <div className="rounded-xl bg-white/[0.05] border border-white/10 p-2.5">
                <div className="text-[10.5px] font-black text-violet-300 mb-0.5">⚙️ מנגנון</div>
                <p className="text-slate-100">{currentCase.mechanism}</p>
              </div>
              <div className="rounded-xl bg-white/[0.05] border border-white/10 p-2.5">
                <div className="text-[10.5px] font-black text-sky-300 mb-0.5">🧠 היגיון קליני</div>
                <p className="text-slate-100">{currentCase.clinicalLogic}</p>
              </div>
              <div className="rounded-xl bg-white/[0.05] border border-white/10 p-2.5">
                <div className="text-[10.5px] font-black text-emerald-300 mb-0.5">🩺 דגש סיעודי</div>
                <p className="text-slate-100">{currentCase.nursingFocus}</p>
              </div>
              {currentCase.lecturerNote && (
                <div className="rounded-xl bg-amber-400/15 border border-amber-300/45 p-2.5 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                  <p className="text-amber-100 font-bold">
                    🎓 דגש מרצה למבחן: {currentCase.lecturerNote}
                  </p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 pt-0.5">
              <ReportIssueButton
                courseId="pharmacology_1"
                itemId={currentCase.id}
                itemTitle={currentCase.headline}
                screen="medroom_debrief"
              />
            </div>

            <button
              type="button"
              onClick={handleContinueAfterDebrief}
              className="w-full py-3 rounded-2xl bg-gradient-to-l from-violet-500 to-fuchsia-500 text-white font-black text-[14px] shadow-lg active:scale-95 transition-all"
            >
              {hearts > 0 ? 'הבנתי · המשך במשמרת' : 'לסיכום המשמרת והפודיום'}
            </button>
          </div>
        </div>
      )}
    </main>
  );
};
