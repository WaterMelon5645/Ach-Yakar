import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ReportIssueButton } from '../../../../../core/components/ReportIssueButton';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  Heart,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import { PRACTICE_CATEGORIES, PRACTICE_CATEGORIES_BY_ID } from '../data/practiceTopics';
import { getDetailedMistakeExplanation, RHYTHMS } from '../data/rhythms';
import { PatientEcgStream } from '../engine/ecgGenerator';
import { hapticsEngine } from '../engine/haptics';
import { soundEngine } from '../engine/sound';
import { getWeakRhythms, loadPlayerProfile } from '../services/playerProfile';
import {
  MonitorTheme,
  PatientInstance,
  PatientVisualProfile,
  PracticeCategoryId,
  RhythmId,
} from '../types/game';
import { AnnotatedDebriefEcg } from './AnnotatedDebriefEcg';
import { AnswerPad } from './AnswerPad';
import { MainEcgMonitor } from './MainEcgMonitor';
import { SymptomStrip } from './SymptomStrip';

interface PracticeModeScreenProps {
  monitorTheme: MonitorTheme;
  muted: boolean;
  onToggleMonitorTheme: () => void;
  onToggleMute: () => void;
  onExit: () => void;
}

const SKIN_TONES = ['#f5cba7', '#e5b18a', '#d49a6a', '#b87d52', '#f0c4a8'];
const HAIR_COLORS = ['#1e293b', '#3f2305', '#713f12', '#52525b', '#0f172a', '#7c2d12'];
const SHIRT_COLORS = ['#1d4ed8', '#0f766e', '#4338ca', '#475569', '#0369a1', '#6d28d9'];

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function randomProfile(): PatientVisualProfile {
  return {
    skinTone: SKIN_TONES[Math.floor(Math.random() * SKIN_TONES.length)],
    hairColor: HAIR_COLORS[Math.floor(Math.random() * HAIR_COLORS.length)],
    shirtColor: SHIRT_COLORS[Math.floor(Math.random() * SHIRT_COLORS.length)],
    hairStyle: Math.floor(Math.random() * 4) as 0 | 1 | 2 | 3,
    hasGlasses: Math.random() < 0.28,
  };
}

export const PracticeModeScreen: React.FC<PracticeModeScreenProps> = ({
  monitorTheme,
  muted,
  onToggleMonitorTheme,
  onToggleMute,
  onExit,
}) => {
  const [category, setCategory] = useState<PracticeCategoryId>('all');
  const [hideSymptoms, setHideSymptoms] = useState(false);
  const [patient, setPatient] = useState<PatientInstance | null>(null);
  const [weakList, setWeakList] = useState<{ id: RhythmId; errorRatePct: number; wrong: number }[]>(
    () => getWeakRhythms(loadPlayerProfile().cardiology)
  );
  const [answeredRhythm, setAnsweredRhythm] = useState<RhythmId | null>(null);
  const [heartPulseTick, setHeartPulseTick] = useState(0);
  const [freezeSignal, setFreezeSignal] = useState(0);

  const streamRef = useRef<PatientEcgStream | null>(null);
  const ecgTimesRef = useRef<Map<string, number>>(new Map());
  const bagRef = useRef<RhythmId[]>([]);
  const lastRhythmRef = useRef<RhythmId | null>(null);

  const dealNextCase = useCallback((catId: PracticeCategoryId) => {
    let pool: RhythmId[];
    if (catId === 'weaknesses') {
      const freshWeak = getWeakRhythms(loadPlayerProfile().cardiology);
      setWeakList(freshWeak);
      if (freshWeak.length === 0) {
        streamRef.current = null;
        setPatient(null);
        setAnsweredRhythm(null);
        return;
      }
      // Prioritize highest error-rate rhythms by including top 2 twice in the pool
      pool = [...freshWeak.map((w) => w.id), ...freshWeak.slice(0, 2).map((w) => w.id)];
    } else {
      pool = PRACTICE_CATEGORIES_BY_ID[catId].rhythms;
    }
    if (bagRef.current.length === 0) {
      const refilled = shuffle(pool);
      if (refilled.length > 1 && lastRhythmRef.current === refilled[refilled.length - 1]) {
        const swapIdx = refilled.findIndex((r) => r !== lastRhythmRef.current);
        if (swapIdx >= 0) {
          [refilled[swapIdx], refilled[refilled.length - 1]] = [
            refilled[refilled.length - 1],
            refilled[swapIdx],
          ];
        }
      }
      bagRef.current = refilled;
    }

    const rhythmId = bagRef.current.pop()!;
    lastRhythmRef.current = rhythmId;
    const def = RHYTHMS[rhythmId];
    const seed = Math.floor(Math.random() * 1_000_000) + 1;
    const hr = def.isCardiacArrest ? 0 : randomInt(def.hrMin, def.hrMax);
    const spo2 = def.spo2Max === 0 ? 0 : randomInt(def.spo2Min, def.spo2Max);
    const dialogue = def.dialogues[Math.floor(Math.random() * def.dialogues.length)];
    const options = shuffle<RhythmId>([rhythmId, ...def.distractors]);

    const uid = `prac-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const stream = new PatientEcgStream(rhythmId, hr, seed);
    streamRef.current = stream;
    ecgTimesRef.current.clear();
    ecgTimesRef.current.set(uid, 0);

    setAnsweredRhythm(null);
    setPatient({
      uid,
      bedIndex: 0,
      rhythmId,
      hr,
      displayHr: stream.getInitialDisplayHr(),
      spo2,
      dialogue,
      stability: 100,
      options,
      eliminatedOptions: [],
      wrongTappedOptions: [],
      wrongAttempts: 0,
      usedFiftyFifty: false,
      deteriorationMult: 1,
      visualProfile: randomProfile(),
      ecgSeed: seed,
      ecgTime: 0,
      arrivedAt: performance.now(),
    });
  }, []);

  // Reset shuffle bag & deal immediately when category changes
  useEffect(() => {
    bagRef.current = [];
    dealNextCase(category);
  }, [category, dealNextCase]);

  // Asystole flatline sync (stops as soon as answered or leaving Practice Mode)
  useEffect(() => {
    const activeAsystole = patient?.rhythmId === 'ASYSTOLE' && answeredRhythm === null;
    soundEngine.setFlatlineActive(activeAsystole);
    return () => soundEngine.setFlatlineActive(false);
  }, [patient?.rhythmId, answeredRhythm]);

  // Smooth real-time 25mm/s ECG loop (no timers, no stability drain!)
  useEffect(() => {
    if (!patient || answeredRhythm !== null) return;
    let rafId = 0;
    let lastTs = performance.now();
    let hrSync = 0;

    const tick = (ts: number) => {
      const dt = Math.min(0.08, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;

      const prev = ecgTimesRef.current.get(patient.uid) ?? 0;
      const next = prev + dt;
      ecgTimesRef.current.set(patient.uid, next);

      hrSync += dt;
      if (hrSync >= 1.5 && streamRef.current) {
        hrSync = 0;
        const instant = streamRef.current.getInstantHr(next);
        setPatient((curr) => (curr && curr.uid === patient.uid ? { ...curr, displayHr: instant } : curr));
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [patient?.uid, answeredRhythm]);

  const handleRWave = useCallback((spo2: number) => {
    setHeartPulseTick((t) => t + 1);
    soundEngine.playQrsBeep(spo2);
  }, []);

  const handleAnswer = useCallback(
    (selected: RhythmId) => {
      if (!patient || answeredRhythm !== null) return;
      soundEngine.unlock();
      setAnsweredRhythm(selected);
      if (selected === patient.rhythmId) {
        soundEngine.playSuccess(2, RHYTHMS[patient.rhythmId].isCriticalReward);
        hapticsEngine.vibrateSuccess();
      } else {
        soundEngine.playError(false);
        hapticsEngine.vibrateError(false);
      }
    },
    [patient, answeredRhythm]
  );

  // Desktop keyboard shortcuts (1-4 answer, Space freeze or Enter/Space for next case)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (answeredRhythm !== null) {
        if (e.key === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          dealNextCase(category);
        }
        return;
      }
      if (e.key >= '1' && e.key <= '4' && patient) {
        const opt = patient.options[Number(e.key) - 1];
        if (opt) {
          e.preventDefault();
          handleAnswer(opt);
        }
      } else if (e.code === 'Space') {
        e.preventDefault();
        setFreezeSignal((s) => s + 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [answeredRhythm, category, dealNextCase, handleAnswer, patient]);

  const isCorrect = patient && answeredRhythm === patient.rhythmId;
  const correctDef = patient ? RHYTHMS[patient.rhythmId] : null;

  return (
    <main className="flex-1 min-h-0 flex flex-col bg-[#070b10] overflow-hidden">
      {/* Top Practice Header */}
      <header className="shrink-0 h-11 px-2.5 bg-[#0b111a]/95 border-b border-slate-800/90 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onExit}
            className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-700/80 text-slate-200 text-[11px] font-bold flex items-center gap-1 active:scale-95"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>בית</span>
          </button>

          <div className="flex items-center gap-1 text-[12.5px] font-black text-sky-300">
            <BookOpen className="w-3.5 h-3.5" />
            <span>מצב אימון</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Practice-Only "Hide Symptoms" Toggle */}
          <button
            type="button"
            onClick={() => setHideSymptoms((v) => !v)}
            className={`px-2 py-1 rounded-lg border text-[10.5px] font-bold flex items-center gap-1 transition-all active:scale-95 ${
              hideSymptoms
                ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                : 'bg-slate-900 border-slate-700/80 text-slate-300'
            }`}
          >
            {hideSymptoms ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
            <span>{hideSymptoms ? 'סימפטומים מוסתרים' : 'הסתר סימפטומים'}</span>
          </button>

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
        </div>
      </header>

      {/* Topic Filter Chip Strip */}
      <div className="shrink-0 px-2 py-1.5 bg-[#090e16] border-b border-slate-800/80 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {PRACTICE_CATEGORIES.map((cat) => {
          const active = category === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all ${
                active
                  ? 'bg-sky-500/25 border-sky-400 text-sky-100 shadow-[0_0_10px_rgba(56,189,248,0.2)]'
                  : 'bg-slate-900/90 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Main Content: Empty Weaknesses State, Live Practice Monitor, OR Immediate Annotated Feedback */}
      {category === 'weaknesses' && weakList.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <div className="w-16 h-16 rounded-2xl bg-sky-950/60 border border-sky-500/45 flex items-center justify-center text-3xl mb-3 shadow-lg">
            🎯
          </div>
          <h2 className="text-[17px] font-black text-white">עדיין אין לך היסטוריית טעויות!</h2>
          <p className="text-[13px] text-slate-300 leading-relaxed max-w-[290px] mt-2">
            שחק משמרת אחת במצב התחרותי כדי שאזהה אוטומטית אילו מקצבים הכי מכשילים אותך — ואכין לך כאן אימון ממוקד בדיוק עליהם.
          </p>
          <button
            type="button"
            onClick={() => setCategory('all')}
            className="mt-5 px-5 py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-[13.5px] active:scale-95 transition-all"
          >
            תרגל את כל 17 המקצבים בינתיים
          </button>
        </div>
      ) : answeredRhythm === null ? (
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          {category === 'weaknesses' && weakList.length > 0 && (
            <div className="shrink-0 mx-2 mt-1 px-2.5 py-0.5 rounded-lg bg-rose-950/45 border border-rose-500/35 text-[10px] font-bold text-rose-200 text-center">
              🎯 מתרגל את {weakList.length} המקצבים שהכי הכשילו אותך במשמרות
            </div>
          )}
          {hideSymptoms && patient ? (
            <section className="shrink-0 mx-2 mt-1.5 rounded-xl bg-slate-900/90 border border-slate-800 px-3 py-2 flex items-center justify-between">
              <span className="text-[11px] font-bold text-sky-300">
                🎯 קריאת רצועה נטו (סימפטומים מוסתרים)
              </span>
              <div dir="ltr" className="flex items-center gap-2.5 font-mono-num text-[12px] font-extrabold">
                <span className="flex items-center gap-1 text-emerald-400">
                  <Heart
                    key={heartPulseTick}
                    className={`w-3 h-3 ${
                      RHYTHMS[patient.rhythmId].isCardiacArrest
                        ? 'text-rose-500/50'
                        : 'fill-emerald-400 text-emerald-400 animate-heart-thump'
                    }`}
                  />
                  {patient.rhythmId === 'VF'
                    ? '---'
                    : patient.rhythmId === 'ASYSTOLE'
                      ? '0'
                      : patient.displayHr}
                </span>
                <span className="text-sky-400">
                  SpO₂ {RHYTHMS[patient.rhythmId].isCardiacArrest ? '--' : `${patient.spo2}%`}
                </span>
              </div>
            </section>
          ) : (
            <SymptomStrip patient={patient} heartPulseTick={heartPulseTick} />
          )}

          <MainEcgMonitor
            patient={patient}
            stream={streamRef.current}
            ecgTimesRef={ecgTimesRef}
            paused={false}
            monitorTheme={monitorTheme}
            onToggleMonitorTheme={onToggleMonitorTheme}
            onRWaveTrigger={handleRWave}
            clearFlashTick={0}
            freezeSignal={freezeSignal}
            switchedBedNotice={null}
            freeFreezeMode
          />

          <AnswerPad
            patient={patient}
            highlightedCorrectId={null}
            locked={false}
            onSelectAnswer={handleAnswer}
          />
        </div>
      ) : (
        /* Immediate Post-Answer Annotated ECG Learning Screen */
        patient &&
        correctDef && (
          <div className="flex-1 min-h-0 flex flex-col justify-between p-3 overflow-y-auto custom-scroll">
            <div className="space-y-2.5">
              {/* Verdict Banner */}
              <div
                className={`rounded-2xl border p-3 flex items-center gap-2.5 ${
                  isCorrect
                    ? 'bg-emerald-950/55 border-emerald-400/75 text-emerald-100'
                    : 'bg-rose-950/55 border-rose-500/75 text-rose-100'
                }`}
              >
                {isCorrect ? (
                  <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
                ) : (
                  <XCircle className="w-6 h-6 text-rose-400 shrink-0" />
                )}
                <div className="min-w-0">
                  <div className="text-[14px] font-black leading-tight">
                    {isCorrect ? 'אבחון מדויק! כל הכבוד 🎯' : 'לא בדיוק — שים לב לסימונים על הגל'}
                  </div>
                  <div className="text-[12px] font-bold mt-0.5 text-emerald-300">
                    המקצב הנכון: {correctDef.hebrewName} ({correctDef.englishName})
                  </div>
                  {!isCorrect && (
                    <div className="text-[11px] text-rose-300 mt-0.5">
                      בחרת: {RHYTHMS[answeredRhythm].hebrewName} ({RHYTHMS[answeredRhythm].englishName})
                    </div>
                  )}
                </div>
              </div>

              {/* Generous Annotated ECG Strip with Graphic Highlights */}
              <div>
                <div className="text-[11px] font-bold text-slate-400 mb-1 px-0.5">
                  ניתוח חזותי על גבי הרצועה (0.04 / 0.20 שנ׳):
                </div>
                <AnnotatedDebriefEcg
                  rhythmId={patient.rhythmId}
                  monitorTheme={monitorTheme}
                  height={146}
                />
              </div>

              {/* Contrast Explanation (if wrong) */}
              {!isCorrect && (
                <div className="rounded-xl bg-amber-950/35 border border-amber-500/35 px-3 py-2 text-[12px] leading-relaxed text-amber-100">
                  <span className="text-amber-400 font-extrabold">מה ההבדל? </span>
                  {getDetailedMistakeExplanation(patient.rhythmId, answeredRhythm)}
                </div>
              )}

              {/* Crisp Clinical Visual Recognition Rule (zero medications!) */}
              <div className="rounded-xl bg-slate-900/90 border border-slate-800 px-3 py-2 text-[12px] leading-relaxed text-slate-200">
                <span className="text-sky-400 font-extrabold">כלל זיהוי קליני: </span>
                {correctDef.visualRule}
              </div>

              <div className="flex justify-end">
                <ReportIssueButton
                  courseId="internal_med_1"
                  itemId={`ecg_${patient.rhythmId}`}
                  itemTitle={`${correctDef.hebrewName} (${correctDef.englishName})`}
                  screen="ecg_practice"
                  compact
                />
              </div>
            </div>

            {/* Next Case CTA */}
            <div className="pt-3 shrink-0">
              <button
                type="button"
                onClick={() => dealNextCase(category)}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-l from-sky-500 to-emerald-500 text-slate-950 font-black text-[15px] flex items-center justify-center gap-2 shadow-[0_4px_20px_rgba(56,189,248,0.35)] active:scale-[0.98] transition-all"
              >
                <span>למקרה הבא</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>
          </div>
        )
      )}
    </main>
  );
};
