import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Flame,
  Home,
  MessageCircle,
  RotateCcw,
  Stethoscope,
  Timer,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { getDetailedMistakeExplanation, RHYTHMS } from '../data/rhythms';
import { PatientEcgStream } from '../engine/ecgGenerator';
import { hapticsEngine } from '../engine/haptics';
import { getComboTier } from '../engine/scoring';
import { RhythmShuffleBag } from '../engine/shuffleBag';
import { soundEngine } from '../engine/sound';
import { recordBlitzResult, recordRhythmAttempt } from '../services/playerProfile';
import {
  AvatarExpression,
  FloatingPopup,
  MistakeRecord,
  MonitorTheme,
  PatientInstance,
  PatientVisualProfile,
  PlayerProfile,
  RhythmId,
} from '../types/game';
import { AnnotatedDebriefEcg } from './AnnotatedDebriefEcg';
import { AnswerPad } from './AnswerPad';
import { MainEcgMonitor } from './MainEcgMonitor';
import { SymptomStrip } from './SymptomStrip';
import { UserAvatar } from './UserAvatar';

interface BlitzModeScreenProps {
  monitorTheme: MonitorTheme;
  muted: boolean;
  playerProfile: PlayerProfile;
  onToggleMonitorTheme: () => void;
  onToggleMute: () => void;
  onProfileUpdated: (profile: PlayerProfile) => void;
  onExit: () => void;
}

const BLITZ_DURATION_SEC = 60.0;
const WRONG_PENALTY_SEC = 3.0;

const SKIN_TONES = ['#f5cba7', '#e5b18a', '#d49a6a', '#b87d52', '#f0c4a8'];
const HAIR_COLORS = ['#1e293b', '#3f2305', '#713f12', '#52525b', '#0f172a', '#7c2d12'];
const SHIRT_COLORS = ['#1d4ed8', '#0f766e', '#4338ca', '#475569', '#0369a1', '#6d28d9'];

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function randomVisualProfile(): PatientVisualProfile {
  return {
    skinTone: SKIN_TONES[Math.floor(Math.random() * SKIN_TONES.length)],
    hairColor: HAIR_COLORS[Math.floor(Math.random() * HAIR_COLORS.length)],
    shirtColor: SHIRT_COLORS[Math.floor(Math.random() * SHIRT_COLORS.length)],
    hairStyle: Math.floor(Math.random() * 4) as 0 | 1 | 2 | 3,
    hasGlasses: Math.random() < 0.25,
  };
}

interface BlitzSummary {
  score: number;
  cleared: number;
  wrongCount: number;
  maxStreak: number;
  isNewBest: boolean;
  bankBonus: number;
  mistakes: MistakeRecord[];
}

export const BlitzModeScreen: React.FC<BlitzModeScreenProps> = ({
  monitorTheme,
  muted,
  playerProfile,
  onToggleMonitorTheme,
  onToggleMute,
  onProfileUpdated,
  onExit,
}) => {
  const [phase, setPhase] = useState<'playing' | 'summary'>('playing');
  const [timeLeft, setTimeLeft] = useState<number>(BLITZ_DURATION_SEC);
  const [score, setScore] = useState(0);
  const [cleared, setCleared] = useState(0);
  const [streak, setStreak] = useState(0);
  const [patient, setPatient] = useState<PatientInstance | null>(null);
  const [highlightedCorrectId, setHighlightedCorrectId] = useState<RhythmId | null>(null);
  const [locked, setLocked] = useState(false);
  const [shockingSinus, setShockingSinus] = useState(false);
  const [clearFlashTick, setClearFlashTick] = useState(0);
  const [shakeTick, setShakeTick] = useState(0);
  const [heartPulseTick, setHeartPulseTick] = useState(0);
  const [freezeSignal, setFreezeSignal] = useState(0);
  const [popups, setPopups] = useState<FloatingPopup[]>([]);
  const [cueToast, setCueToast] = useState<string | null>(null);
  const [flashMood, setFlashMood] = useState<AvatarExpression | null>(null);
  const [summary, setSummary] = useState<BlitzSummary | null>(null);
  const [debriefOpen, setDebriefOpen] = useState(false);

  const bagRef = useRef(new RhythmShuffleBag());
  const streamRef = useRef<PatientEcgStream | null>(null);
  const ecgTimesRef = useRef<Map<string, number>>(new Map());
  const timeLeftRef = useRef(BLITZ_DURATION_SEC);
  const scoreRef = useRef(0);
  const clearedRef = useRef(0);
  const wrongRef = useRef(0);
  const streakRef = useRef(0);
  const maxStreakRef = useRef(0);
  const mistakesRef = useRef<MistakeRecord[]>([]);
  const lockedRef = useRef(false);
  const finishedRef = useRef(false);
  const pendingTimerRef = useRef<number | null>(null);
  const moodTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const hrSyncRef = useRef(0);

  const spawnPopup = useCallback((text: string, tone: FloatingPopup['tone']) => {
    const id = `${Date.now()}-${Math.random()}`;
    setPopups((prev) => [...prev.slice(-3), { id, text, tone }]);
    window.setTimeout(() => {
      setPopups((prev) => prev.filter((p) => p.id !== id));
    }, 1100);
  }, []);

  const flashAvatarMood = useCallback((mood: AvatarExpression, ms: number) => {
    setFlashMood(mood);
    if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
    moodTimerRef.current = window.setTimeout(() => {
      moodTimerRef.current = null;
      setFlashMood(null);
    }, ms);
  }, []);

  const dealNextPatient = useCallback(() => {
    const rhythmId = bagRef.current.next(1);
    const def = RHYTHMS[rhythmId];
    const seed = Math.floor(Math.random() * 100000);
    const hr = def.isCardiacArrest ? 0 : randomInt(def.hrMin, def.hrMax);
    const spo2 = def.isCardiacArrest ? 0 : randomInt(def.spo2Min, def.spo2Max);
    const dialogue = def.dialogues[Math.floor(Math.random() * def.dialogues.length)];
    const uid = `blitz-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const stream = new PatientEcgStream(rhythmId, hr, seed);
    const initialDisplayHr = stream.getInitialDisplayHr();

    streamRef.current = stream;
    ecgTimesRef.current.clear();
    ecgTimesRef.current.set(uid, 5.2);

    const nextPt: PatientInstance = {
      uid,
      bedIndex: 0,
      rhythmId,
      hr: initialDisplayHr,
      displayHr: initialDisplayHr,
      spo2,
      dialogue,
      stability: 100,
      options: shuffleArray<RhythmId>([rhythmId, ...def.distractors]),
      eliminatedOptions: [],
      wrongTappedOptions: [],
      wrongAttempts: 0,
      usedFiftyFifty: false,
      deteriorationMult: 1,
      visualProfile: randomVisualProfile(),
      ecgSeed: seed,
      ecgTime: 5.2,
      arrivedAt: Date.now(),
    };
    setPatient(nextPt);
  }, []);

  const finishBlitz = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    soundEngine.setFlatlineActive(false);
    if (pendingTimerRef.current) {
      window.clearTimeout(pendingTimerRef.current);
      pendingTimerRef.current = null;
    }

    const res = recordBlitzResult(scoreRef.current, clearedRef.current);
    onProfileUpdated(res.profile);
    soundEngine.playCleanWaveFanfare();
    hapticsEngine.vibratePositiveEvent();

    setSummary({
      score: scoreRef.current,
      cleared: clearedRef.current,
      wrongCount: wrongRef.current,
      maxStreak: maxStreakRef.current,
      isNewBest: res.isNewBest,
      bankBonus: res.bankBonus,
      mistakes: [...mistakesRef.current],
    });
    setDebriefOpen(mistakesRef.current.length > 0);
    setPhase('summary');
  }, [onProfileUpdated]);

  const startFreshBlitz = useCallback(() => {
    soundEngine.unlock();
    soundEngine.setFlatlineActive(false);
    if (pendingTimerRef.current) {
      window.clearTimeout(pendingTimerRef.current);
      pendingTimerRef.current = null;
    }
    bagRef.current.reset();
    timeLeftRef.current = BLITZ_DURATION_SEC;
    scoreRef.current = 0;
    clearedRef.current = 0;
    wrongRef.current = 0;
    streakRef.current = 0;
    maxStreakRef.current = 0;
    mistakesRef.current = [];
    lockedRef.current = false;
    finishedRef.current = false;
    hrSyncRef.current = 0;

    setTimeLeft(BLITZ_DURATION_SEC);
    setScore(0);
    setCleared(0);
    setStreak(0);
    setLocked(false);
    setShockingSinus(false);
    setHighlightedCorrectId(null);
    setCueToast(null);
    setFlashMood(null);
    setPopups([]);
    setSummary(null);
    setPhase('playing');
    dealNextPatient();
  }, [dealNextPatient]);

  // Launch immediately on mount
  useEffect(() => {
    startFreshBlitz();
    return () => {
      soundEngine.setFlatlineActive(false);
      if (pendingTimerRef.current) window.clearTimeout(pendingTimerRef.current);
      if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, [startFreshBlitz]);

  // Asystole flatline sync
  useEffect(() => {
    const shouldFlatline =
      phase === 'playing' && !shockingSinus && patient?.rhythmId === 'ASYSTOLE';
    soundEngine.setFlatlineActive(shouldFlatline);
  }, [phase, shockingSinus, patient?.rhythmId]);

  // Keep latest patient in a ref so HR updates never tear down the 60fps loop
  const patientRef = useRef(patient);
  patientRef.current = patient;

  // Main 60fps Blitz countdown + ECG scroll loop
  useEffect(() => {
    if (phase !== 'playing') return;
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (ts: number) => {
      const dt = Math.min(0.08, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;

      if (finishedRef.current) return;

      // Advance ECG trace time continuously
      const activePt = patientRef.current;
      if (activePt) {
        const prevT = ecgTimesRef.current.get(activePt.uid) ?? 5.2;
        const nextT = prevT + dt;
        ecgTimesRef.current.set(activePt.uid, nextT);

        hrSyncRef.current += dt;
        if (hrSyncRef.current >= 1.5 && streamRef.current) {
          hrSyncRef.current = 0;
          const liveHr = streamRef.current.getInstantHr(nextT);
          setPatient((curr) =>
            curr && curr.uid === activePt.uid && curr.displayHr !== liveHr
              ? { ...curr, displayHr: liveHr }
              : curr
          );
        }
      }

      // Countdown timer (pauses cleanly during VF/VT shock & brief reveal lockouts)
      if (!shockingSinus && !lockedRef.current) {
        const nextTime = Math.max(0, timeLeftRef.current - dt);
        timeLeftRef.current = nextTime;
        setTimeLeft(nextTime);
        if (nextTime <= 0) {
          finishBlitz();
          return;
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [phase, patient?.uid, shockingSinus, finishBlitz]);

  const handleRWaveTrigger = useCallback(() => {
    if (!patient || phase !== 'playing') return;
    setHeartPulseTick((t) => t + 1);
    soundEngine.playQrsBeep(patient.spo2);
  }, [patient, phase]);

  const handleSelectAnswer = useCallback(
    (selectedRhythm: RhythmId) => {
      if (phase !== 'playing' || lockedRef.current || finishedRef.current || !patient) return;

      const def = RHYTHMS[patient.rhythmId];

      // CORRECT ANSWER
      if (selectedRhythm === patient.rhythmId) {
        const nextStreak = streakRef.current + 1;
        streakRef.current = nextStreak;
        if (nextStreak > maxStreakRef.current) maxStreakRef.current = nextStreak;
        setStreak(nextStreak);

        const tier = getComboTier(nextStreak);
        const basePts = def.isCriticalReward ? 150 : 100;
        const gained = Math.round(basePts * tier.multiplier);
        scoreRef.current += gained;
        setScore(scoreRef.current);

        clearedRef.current += 1;
        setCleared(clearedRef.current);

        const statRes = recordRhythmAttempt(patient.rhythmId, true);
        onProfileUpdated(statRes.profile);

        setClearFlashTick((t) => t + 1);
        setCueToast(null);
        spawnPopup(`+${gained}${tier.multiplier >= 2 ? ` ${tier.label}🔥` : ''}`, 'emerald');

        lockedRef.current = true;
        setLocked(true);
        setHighlightedCorrectId(patient.rhythmId);

        if (patient.rhythmId === 'VF' || patient.rhythmId === 'VT') {
          setShockingSinus(true);
          soundEngine.playDefibShock();
          hapticsEngine.vibrateDefibShock();
          flashAvatarMood('hyped', 900);
          pendingTimerRef.current = window.setTimeout(() => {
            pendingTimerRef.current = null;
            setShockingSinus(false);
            lockedRef.current = false;
            setLocked(false);
            setHighlightedCorrectId(null);
            if (!finishedRef.current) dealNextPatient();
          }, 340);
          return;
        }

        soundEngine.playSuccess(nextStreak, def.isCriticalReward);
        hapticsEngine.vibrateSuccess();
        if (nextStreak >= 4) flashAvatarMood('hyped', 850);

        pendingTimerRef.current = window.setTimeout(() => {
          pendingTimerRef.current = null;
          lockedRef.current = false;
          setLocked(false);
          setHighlightedCorrectId(null);
          if (!finishedRef.current) dealNextPatient();
        }, 170);
        return;
      }

      // WRONG ANSWER (-3.0s penalty + show correct for 550ms + advance)
      wrongRef.current += 1;
      streakRef.current = 0;
      setStreak(0);

      mistakesRef.current.push({
        id: `blitz-err-${Date.now()}-${Math.random()}`,
        wave: 1,
        correctRhythm: patient.rhythmId,
        tappedRhythm: selectedRhythm,
        reason: 'wrong_answer',
      });
      const errRes = recordRhythmAttempt(patient.rhythmId, false);
      onProfileUpdated(errRes.profile);

      const penalized = Math.max(0, timeLeftRef.current - WRONG_PENALTY_SEC);
      timeLeftRef.current = penalized;
      setTimeLeft(penalized);

      soundEngine.playError(false);
      hapticsEngine.vibrateError(false);
      flashAvatarMood('oops', 850);
      setShakeTick((t) => t + 1);
      spawnPopup(`⏱️ -${WRONG_PENALTY_SEC.toFixed(0)} שנ׳`, 'red');

      setCueToast(def.cueOnMistake);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => setCueToast(null), 1600);

      setPatient((curr) =>
        curr
          ? { ...curr, wrongTappedOptions: [...curr.wrongTappedOptions, selectedRhythm] }
          : curr
      );
      lockedRef.current = true;
      setLocked(true);
      setHighlightedCorrectId(patient.rhythmId);

      pendingTimerRef.current = window.setTimeout(() => {
        pendingTimerRef.current = null;
        lockedRef.current = false;
        setLocked(false);
        setHighlightedCorrectId(null);
        if (timeLeftRef.current <= 0) {
          finishBlitz();
        } else if (!finishedRef.current) {
          dealNextPatient();
        }
      }, 550);
    },
    [phase, patient, dealNextPatient, finishBlitz, flashAvatarMood, onProfileUpdated, spawnPopup]
  );

  // Desktop keyboard shortcuts (1-4, Space to freeze)
  useEffect(() => {
    if (phase !== 'playing') return;
    const onKey = (e: KeyboardEvent) => {
      if (lockedRef.current || !patient) return;
      if (e.key >= '1' && e.key <= '4') {
        const idx = Number(e.key) - 1;
        if (patient.options[idx]) {
          e.preventDefault();
          handleSelectAnswer(patient.options[idx]);
        }
      } else if (e.code === 'Space') {
        e.preventDefault();
        setFreezeSignal((s) => s + 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, patient, handleSelectAnswer]);

  // ================= SUMMARY SCREEN =================
  if (phase === 'summary' && summary) {
    const totalAttempts = summary.cleared + summary.wrongCount;
    const accPct = totalAttempts > 0 ? Math.round((summary.cleared / totalAttempts) * 100) : 0;

    const handleShareBlitz = () => {
      const shareUrl = `${window.location.origin}${window.location.pathname}`;
      const text = [
        `⚡ בזק 60 שניות | אח יקר · פנימית`,
        `🏆 ${summary.score.toLocaleString('en-US')} נק׳ | ${summary.cleared} מקצבים בדקה | דיוק ${accPct}% | רצף שיא: ${summary.maxStreak} 🔥`,
        `חושבים שתספיקו יותר מקצבים ממני ב-60 שניות?`,
        shareUrl,
      ].join('\n');
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
    };

    return (
      <main className="flex-1 min-h-0 flex flex-col bg-[#070b10] overflow-hidden">
        <div className="shrink-0 px-4 pt-4 pb-3 bg-gradient-to-b from-[#112138] to-[#090f18] border-b border-slate-800">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <UserAvatar config={playerProfile.avatar} size={48} expression="happy" animated />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-black text-cyan-300">
                    ⚡ נגמר הזמן! בזק 60 שניות
                  </span>
                  {summary.isNewBest && (
                    <span className="px-1.5 py-[1px] rounded-full bg-amber-400/20 border border-amber-400 text-amber-200 text-[9.5px] font-black">
                      שיא חדש!
                    </span>
                  )}
                </div>
                <h1 className="font-mono-num text-[26px] font-black text-white leading-tight">
                  {summary.score.toLocaleString('en-US')}{' '}
                  <span className="text-[13px] font-sans font-bold text-slate-400">נק׳</span>
                </h1>
              </div>
            </div>

            <div className="shrink-0 px-2.5 py-1.5 rounded-2xl bg-slate-900 border border-amber-400/50 text-center">
              <div className="text-[9px] text-amber-300 font-bold">שיא אישי</div>
              <div className="font-mono-num text-[14px] font-black text-white">
                {playerProfile.cardiology.blitzBestScore.toLocaleString('en-US')}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 mt-3">
            <div className="rounded-xl bg-slate-900/90 border border-slate-800 py-1.5 px-2 text-center">
              <div className="font-mono-num text-[17px] font-black text-emerald-400">
                {summary.cleared}
              </div>
              <div className="text-[10px] text-slate-400 font-medium">מקצבים בדקה</div>
            </div>
            <div className="rounded-xl bg-slate-900/90 border border-slate-800 py-1.5 px-2 text-center">
              <div className="font-mono-num text-[17px] font-black text-sky-400">{accPct}%</div>
              <div className="text-[10px] text-slate-400 font-medium">דיוק</div>
            </div>
            <div className="rounded-xl bg-slate-900/90 border border-slate-800 py-1.5 px-2 text-center">
              <div className="font-mono-num text-[17px] font-black text-amber-400 flex items-center justify-center gap-0.5">
                <span>{summary.maxStreak}</span>
                <Flame className="w-3.5 h-3.5" />
              </div>
              <div className="text-[10px] text-slate-400 font-medium">רצף שיא</div>
            </div>
          </div>

          {summary.bankBonus > 0 && (
            <div className="mt-2.5 rounded-xl bg-amber-950/45 border border-amber-400/45 px-3 py-1.5 text-center text-[11px] font-extrabold text-amber-200">
              🏦 בונוס בזק:{' '}
              <span className="font-mono-num text-amber-300 font-black">+{summary.bankBonus} 🪙</span>{' '}
              הועברו לקופה האישית!
            </div>
          )}

          <button
            type="button"
            onClick={handleShareBlitz}
            className="mt-2.5 w-full py-2.5 rounded-xl bg-[#25D366]/18 hover:bg-[#25D366]/28 border border-[#25D366]/60 text-[#4ade80] font-extrabold text-[13px] flex items-center justify-center gap-2 active:scale-[0.98]"
          >
            <MessageCircle className="w-4 h-4" />
            <span>אתגר חבר בבזק בוואטסאפ</span>
          </button>
        </div>

        {/* Expandable Mistake Debrief */}
        <div className="flex-1 min-h-0 overflow-y-auto custom-scroll px-3.5 py-3">
          <section className="rounded-2xl bg-[#0e1624] border border-slate-800 overflow-hidden">
            <button
              type="button"
              onClick={() => setDebriefOpen((v) => !v)}
              className="w-full px-3.5 py-2.5 flex items-center justify-between text-right"
            >
              <div className="flex items-center gap-2">
                <Stethoscope className="w-4 h-4 text-emerald-400" />
                <span className="text-[13px] font-extrabold text-white">
                  תחקיר טעויות הסבב ({summary.mistakes.length})
                </span>
              </div>
              {debriefOpen ? (
                <ChevronUp className="w-4 h-4 text-slate-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-400" />
              )}
            </button>

            {debriefOpen && (
              <div className="px-3 pb-3 space-y-2.5 border-t border-slate-800/80 pt-2.5">
                {summary.mistakes.length === 0 ? (
                  <div className="text-center py-3 text-xs font-bold text-emerald-300 flex items-center justify-center gap-1.5">
                    <Trophy className="w-4 h-4 text-amber-400" />
                    <span>סבב בזק מושלם בלי אף טעות!</span>
                  </div>
                ) : (
                  summary.mistakes.map((m) => {
                    const correctDef = RHYTHMS[m.correctRhythm];
                    const tappedDef = m.tappedRhythm ? RHYTHMS[m.tappedRhythm] : null;
                    return (
                      <div
                        key={m.id}
                        className="rounded-xl bg-slate-950/80 border border-slate-800 p-2.5 text-right"
                      >
                        <div className="text-[11.5px] font-extrabold text-emerald-400">
                          ✓ {correctDef.hebrewName} ({correctDef.englishName})
                        </div>
                        {tappedDef && (
                          <div className="text-[10.5px] text-rose-400 font-semibold mt-0.5">
                            ✗ לחצת: {tappedDef.hebrewName}
                          </div>
                        )}
                        <AnnotatedDebriefEcg
                          rhythmId={m.correctRhythm}
                          monitorTheme={monitorTheme}
                        />
                        <p className="text-[11px] leading-relaxed text-amber-100 bg-amber-950/35 rounded-lg px-2 py-1.5 border border-amber-500/30">
                          {getDetailedMistakeExplanation(m.correctRhythm, m.tappedRhythm)}
                        </p>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </section>
        </div>

        <div className="shrink-0 px-3.5 py-2.5 bg-[#090e16] border-t border-slate-800 flex gap-2">
          <button
            type="button"
            onClick={startFreshBlitz}
            className="flex-1 py-3 rounded-2xl bg-gradient-to-l from-cyan-400 to-sky-400 text-slate-950 font-black text-[15px] flex items-center justify-center gap-2 shadow-lg active:scale-[0.98]"
          >
            <RotateCcw className="w-4 h-4" />
            <span>עוד סבב (60 שנ׳)</span>
          </button>
          <button
            type="button"
            onClick={onExit}
            className="px-4 py-3 rounded-2xl bg-slate-800/90 border border-slate-700 text-slate-200 font-bold text-[14px] flex items-center justify-center gap-1.5 active:scale-[0.98]"
          >
            <Home className="w-4 h-4" />
            <span>בית</span>
          </button>
        </div>
      </main>
    );
  }

  // ================= LIVE BLITZ 60s GAMEPLAY =================
  const tier = getComboTier(streak);
  const isUrgentTime = timeLeft <= 10;
  const isWarnTime = timeLeft <= 20 && timeLeft > 10;
  const avatarMood: AvatarExpression =
    flashMood ?? (timeLeft <= 12 ? 'stressed' : streak >= 4 ? 'hyped' : 'calm');

  return (
    <main
      key={shakeTick > 0 ? `b-shake-${shakeTick}` : 'b-steady'}
      className={`relative flex-1 min-h-0 flex flex-col bg-[#070b10] overflow-hidden ${
        shakeTick > 0 ? 'animate-er-shake' : ''
      }`}
    >
      {/* Top Blitz HUD */}
      <header className="shrink-0 h-[54px] px-2 bg-[#0b111a]/95 border-b border-slate-800/90 flex items-center justify-between gap-1.5 z-30">
        <div className="flex items-center gap-1.5 min-w-0">
          <UserAvatar
            config={playerProfile.avatar}
            size={38}
            shape="rounded"
            expression={avatarMood}
            animated
          />
          <div className="flex flex-col leading-tight min-w-0">
            <div className="flex items-center gap-1">
              <span className="inline-flex items-center gap-0.5 px-1.5 py-[1px] rounded bg-cyan-500/20 border border-cyan-400/50 text-cyan-200 text-[9.5px] font-black">
                <Zap className="w-2.5 h-2.5" />
                <span>בזק</span>
              </span>
              <span className="font-mono-num text-[10px] font-black text-emerald-300">
                ✓ {cleared}
              </span>
              {tier.multiplier > 1 && (
                <span className="font-mono-num text-[9.5px] font-black px-1 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-300">
                  {tier.label}
                </span>
              )}
            </div>
            <div className="font-mono-num text-[13px] font-black text-white mt-0.5">
              {score.toLocaleString('en-US')}{' '}
              <span className="text-[9px] font-sans text-slate-400 font-semibold">נק׳</span>
            </div>
          </div>
        </div>

        {/* Center Countdown Pill */}
        <div
          dir="ltr"
          className={`px-2.5 py-1 rounded-xl border-2 font-mono-num text-[16px] font-black flex items-center gap-1 transition-colors ${
            isUrgentTime
              ? 'bg-rose-950/90 border-rose-500 text-rose-200 animate-pulse shadow-[0_0_16px_rgba(244,63,94,0.55)]'
              : isWarnTime
                ? 'bg-amber-950/80 border-amber-400/80 text-amber-200'
                : 'bg-cyan-950/75 border-cyan-400/65 text-cyan-200'
          }`}
        >
          <Timer className="w-4 h-4 shrink-0" />
          <span>{timeLeft.toFixed(1)}s</span>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'הפעל שמע' : 'השתק שמע'}
            className={`w-7 h-7 rounded-lg border flex items-center justify-center ${
              muted
                ? 'bg-slate-900 border-slate-700 text-slate-500'
                : 'bg-slate-800/90 border-slate-700 text-emerald-400'
            }`}
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.setFlatlineActive(false);
              onExit();
            }}
            aria-label="יציאה לבית"
            className="w-7 h-7 rounded-lg bg-slate-800/90 border border-slate-700 text-slate-200 flex items-center justify-center"
          >
            <Home className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Thin 60s Countdown Bar */}
      <div className="shrink-0 h-1.5 w-full bg-slate-900 overflow-hidden">
        <div
          className={`h-full transition-[width] duration-75 ${
            isUrgentTime
              ? 'bg-rose-500'
              : isWarnTime
                ? 'bg-amber-400'
                : 'bg-gradient-to-l from-cyan-400 to-emerald-400'
          }`}
          style={{ width: `${Math.max(0, Math.min(100, (timeLeft / BLITZ_DURATION_SEC) * 100))}%` }}
        />
      </div>

      {/* Floating Popups */}
      {popups.map((p) => (
        <div
          key={p.id}
          className={`pointer-events-none absolute top-[44%] left-1/2 z-50 px-3 py-1 rounded-full font-extrabold text-[13px] whitespace-nowrap border shadow-xl animate-float-up ${
            p.tone === 'emerald'
              ? 'bg-emerald-950/95 border-emerald-400 text-emerald-200'
              : 'bg-rose-950/95 border-rose-500 text-rose-200'
          }`}
        >
          {p.text}
        </div>
      ))}

      {/* Quick Clinical Cue on Mistake */}
      {cueToast && (
        <div className="pointer-events-none absolute bottom-[152px] inset-x-3 z-50 px-3 py-1.5 rounded-xl bg-rose-950/95 border border-rose-500/80 text-rose-100 text-[11px] font-bold text-center shadow-2xl">
          {cueToast}
        </div>
      )}

      {/* Symptom Strip + Main ECG Monitor + 2x2 Answer Pad */}
      <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden">
        <SymptomStrip patient={patient} heartPulseTick={heartPulseTick} />

        <MainEcgMonitor
          patient={patient}
          stream={streamRef.current}
          ecgTimesRef={ecgTimesRef}
          paused={false}
          monitorTheme={monitorTheme}
          onToggleMonitorTheme={onToggleMonitorTheme}
          onRWaveTrigger={handleRWaveTrigger}
          clearFlashTick={clearFlashTick}
          freezeSignal={freezeSignal}
          switchedBedNotice={null}
          shockingSinus={shockingSinus}
        />

        <AnswerPad
          patient={patient}
          highlightedCorrectId={highlightedCorrectId}
          locked={locked || shockingSinus}
          onSelectAnswer={handleSelectAnswer}
        />
      </div>
    </main>
  );
};
