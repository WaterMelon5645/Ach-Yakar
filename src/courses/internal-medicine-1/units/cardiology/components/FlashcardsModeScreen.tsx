import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ReportIssueButton } from '../../../../../core/components/ReportIssueButton';
import {
  Activity,
  ArrowRight,
  Check,
  Palette,
  Pill,
  RotateCcw,
  RotateCw,
  Shuffle,
  Sparkles,
  Zap,
} from 'lucide-react';
import { MEDICATION_QUESTIONS } from '../data/medicationsData';
import { ALL_RHYTHM_IDS, RHYTHMS } from '../data/rhythms';
import { PatientEcgStream } from '../engine/ecgGenerator';
import { hapticsEngine } from '../engine/haptics';
import { soundEngine } from '../engine/sound';
import { MonitorTheme, PharmQuestion, RhythmId } from '../types/game';
import { AnnotatedDebriefEcg } from './AnnotatedDebriefEcg';

interface FlashcardsModeScreenProps {
  monitorTheme: MonitorTheme;
  muted: boolean;
  onToggleMonitorTheme: () => void;
  onExit: () => void;
}

type DeckTab = 'ecg' | 'pharm';

function shuffleList<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Crisp 60fps Lead II live-scrolling ECG preview rendered on the front of ECG Flashcards */
const FlashcardLiveEcg: React.FC<{
  rhythmId: RhythmId;
  monitorTheme: MonitorTheme;
  active: boolean;
}> = ({ rhythmId, monitorTheme, active }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const def = RHYTHMS[rhythmId];

  const stream = useMemo(() => {
    const hr = def.isCardiacArrest ? 0 : Math.round((def.hrMin + def.hrMax) / 2);
    return new PatientEcgStream(rhythmId, hr, rhythmId.length * 913 + 77);
  }, [rhythmId, def.isCardiacArrest, def.hrMin, def.hrMax]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isPink = monitorTheme === 'pink';
    let simT = 5.0;
    let lastTs = performance.now();
    let rafId = 0;

    const render = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;
      if (active) simT += dt;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || 320;
      const h = canvas.clientHeight || 150;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.fillStyle = isPink ? '#fff5f7' : '#050a11';
      ctx.fillRect(0, 0, w, h);

      // Authentic 0.04s small box / 0.20s large box ECG grid (~4.0s window)
      const windowSec = 4.0;
      const pxPerSec = w / windowSec;
      const smallBox = pxPerSec * 0.04;
      const largeBox = smallBox * 5;

      ctx.strokeStyle = isPink ? 'rgba(244, 63, 94, 0.14)' : 'rgba(34, 197, 94, 0.08)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      for (let x = 0; x <= w; x += smallBox) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      for (let y = 0; y <= h; y += smallBox) {
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();

      ctx.strokeStyle = isPink ? 'rgba(225, 29, 72, 0.28)' : 'rgba(34, 197, 94, 0.2)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x <= w; x += largeBox) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      for (let y = 0; y <= h; y += largeBox) {
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();

      const midY = h * 0.58;
      const mvScale = largeBox * 1.9;
      const traceW = w - 10;
      const samples = Math.max(220, Math.round(traceW * 1.4));

      ctx.strokeStyle = isPink ? '#111827' : '#22c55e';
      ctx.lineWidth = isPink ? 1.85 : 2.1;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      if (!isPink) {
        ctx.shadowColor = '#22c55e';
        ctx.shadowBlur = 8;
      }
      ctx.beginPath();
      let headX = traceW;
      let headY = midY;
      for (let i = 0; i <= samples; i++) {
        const frac = i / samples;
        const t = simT - (1 - frac) * windowSec;
        const mv = stream.sample(t);
        const x = frac * traceW;
        const y = midY - mv * mvScale;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
        if (i === samples) {
          headX = x;
          headY = y;
        }
      }
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.fillStyle = isPink ? '#e11d48' : '#bbf7d0';
      ctx.beginPath();
      ctx.arc(headX, headY, 2.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
      if (active) {
        rafId = requestAnimationFrame(render);
      }
    };

    render(performance.now());
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [stream, monitorTheme, active]);

  return (
    <div
      className={`w-full rounded-2xl overflow-hidden border ${
        monitorTheme === 'pink' ? 'border-rose-300' : 'border-emerald-500/35'
      }`}
    >
      <canvas ref={canvasRef} className="w-full h-[152px] block" />
    </div>
  );
};

export const FlashcardsModeScreen: React.FC<FlashcardsModeScreenProps> = ({
  monitorTheme,
  muted,
  onToggleMonitorTheme,
  onExit,
}) => {
  const [deckTab, setDeckTab] = useState<DeckTab>('ecg');
  const [ecgDeck, setEcgDeck] = useState<RhythmId[]>(() => [...ALL_RHYTHM_IDS]);
  const [pharmDeck, setPharmDeck] = useState<PharmQuestion[]>(() => [...MEDICATION_QUESTIONS]);
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [knownIds, setKnownIds] = useState<string[]>([]);
  const [reviewIds, setReviewIds] = useState<string[]>([]);
  const [deckDone, setDeckDone] = useState(false);

  // Horizontal drag/swipe gesture state
  const [dragX, setDragX] = useState(0);
  const pointerStartRef = useRef<{ x: number; y: number; active: boolean; moved: boolean }>({
    x: 0,
    y: 0,
    active: false,
    moved: false,
  });

  const activeDeckLength = deckTab === 'ecg' ? ecgDeck.length : pharmDeck.length;
  const currentEcgId = deckTab === 'ecg' ? ecgDeck[cardIndex] ?? null : null;
  const currentPharm = deckTab === 'pharm' ? pharmDeck[cardIndex] ?? null : null;
  const currentCardId = deckTab === 'ecg' ? currentEcgId : currentPharm?.id ?? null;

  const resetProgress = (newTab: DeckTab, shuffled: boolean) => {
    setDeckTab(newTab);
    if (newTab === 'ecg') {
      setEcgDeck(shuffled ? shuffleList(ALL_RHYTHM_IDS) : [...ALL_RHYTHM_IDS]);
    } else {
      setPharmDeck(shuffled ? shuffleList(MEDICATION_QUESTIONS) : [...MEDICATION_QUESTIONS]);
    }
    setCardIndex(0);
    setIsFlipped(false);
    setKnownIds([]);
    setReviewIds([]);
    setDeckDone(false);
    setDragX(0);
  };

  const handleGrade = (known: boolean) => {
    if (!currentCardId || deckDone) return;
    if (known) {
      setKnownIds((prev) => (prev.includes(currentCardId) ? prev : [...prev, currentCardId]));
      if (!muted) soundEngine.playSuccess(2, false);
      hapticsEngine.vibrateSuccess();
    } else {
      setReviewIds((prev) => (prev.includes(currentCardId) ? prev : [...prev, currentCardId]));
      hapticsEngine.vibrateCarouselSnap();
    }

    setDragX(0);
    setIsFlipped(false);
    if (cardIndex + 1 >= activeDeckLength) {
      setDeckDone(true);
    } else {
      setCardIndex((i) => i + 1);
    }
  };

  const handleReviewMissedOnly = () => {
    if (reviewIds.length === 0) return;
    if (deckTab === 'ecg') {
      const subset = ALL_RHYTHM_IDS.filter((id) => reviewIds.includes(id));
      setEcgDeck(shuffleList(subset));
    } else {
      const subset = MEDICATION_QUESTIONS.filter((q) => reviewIds.includes(q.id));
      setPharmDeck(shuffleList(subset));
    }
    setCardIndex(0);
    setIsFlipped(false);
    setKnownIds([]);
    setReviewIds([]);
    setDeckDone(false);
    setDragX(0);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Do not hijack scroll taps inside the scrollable pharmacology card back if user drags vertically
    pointerStartRef.current = { x: e.clientX, y: e.clientY, active: true, moved: false };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = pointerStartRef.current;
    if (!st.active) return;
    const dx = e.clientX - st.x;
    const dy = e.clientY - st.y;
    if (!st.moved && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      st.moved = true;
    }
    if (st.moved) {
      setDragX(Math.max(-130, Math.min(130, dx)));
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = pointerStartRef.current;
    if (!st.active) return;
    st.active = false;
    if (st.moved) {
      if (dragX > 68) {
        handleGrade(true);
      } else if (dragX < -68) {
        handleGrade(false);
      } else {
        setDragX(0);
      }
    } else if (Math.abs(e.clientX - st.x) < 10 && Math.abs(e.clientY - st.y) < 10) {
      setIsFlipped((v) => !v);
      hapticsEngine.vibrateCarouselSnap();
    }
  };

  const isPink = monitorTheme === 'pink';
  const progressPct =
    activeDeckLength > 0
      ? Math.round(((deckDone ? activeDeckLength : cardIndex) / activeDeckLength) * 100)
      : 0;

  return (
    <main className="flex-1 min-h-0 flex flex-col bg-[#070b10] overflow-hidden">
      {/* Header */}
      <header className="shrink-0 px-3 py-2.5 bg-[#0b121e]/95 border-b border-slate-800/90 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onExit}
          className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/90 text-slate-200 text-xs font-extrabold flex items-center gap-1 active:scale-95"
        >
          <ArrowRight className="w-3.5 h-3.5" />
          <span>בית</span>
        </button>

        <div className="flex items-center gap-1.5 min-w-0">
          <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
          <h1 className="text-[15px] font-black text-white truncate">כרטיסיות בזק</h1>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {deckTab === 'ecg' && (
            <button
              type="button"
              onClick={onToggleMonitorTheme}
              aria-label="החלף סקין מוניטור"
              className={`px-2 py-1.5 rounded-xl border text-[10px] font-bold flex items-center gap-1 ${
                isPink
                  ? 'bg-rose-100 border-rose-400 text-rose-950'
                  : 'bg-slate-900 border-slate-700 text-emerald-300'
              }`}
            >
              <Palette className="w-3 h-3" />
              <span>{isPink ? 'ורוד' : 'כהה'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => resetProgress(deckTab, true)}
            aria-label="ערבב חפיסה"
            title="ערבב כרטיסיות מחדש"
            className="w-8 h-8 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-sky-300 flex items-center justify-center active:scale-95"
          >
            <Shuffle className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Deck Switcher Tabs: ECG (17) vs Pharmacology (38/39) */}
      <div className="shrink-0 px-3 pt-2 pb-1.5 bg-[#090f1a] border-b border-slate-800/80 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => resetProgress('ecg', false)}
          className={`py-2 rounded-xl border text-[12px] font-black flex items-center justify-center gap-1.5 transition-all ${
            deckTab === 'ecg'
              ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 shadow-[0_0_12px_rgba(34,197,94,0.2)]'
              : 'bg-slate-900/90 border-slate-800 text-slate-400'
          }`}
        >
          <Zap className="w-3.5 h-3.5" />
          <span>אק״ג ({ALL_RHYTHM_IDS.length})</span>
        </button>

        <button
          type="button"
          onClick={() => resetProgress('pharm', false)}
          className={`py-2 rounded-xl border text-[12px] font-black flex items-center justify-center gap-1.5 transition-all ${
            deckTab === 'pharm'
              ? 'bg-violet-500/20 border-violet-400 text-violet-200 shadow-[0_0_12px_rgba(139,92,246,0.22)]'
              : 'bg-slate-900/90 border-slate-800 text-slate-400'
          }`}
        >
          <Pill className="w-3.5 h-3.5" />
          <span>תרופות ({MEDICATION_QUESTIONS.length})</span>
        </button>
      </div>

      {/* Progress & Mastery Strip */}
      <div className="shrink-0 px-3 pt-2 pb-1 flex items-center justify-between gap-2 text-[10.5px]">
        <span className="font-mono-num font-bold text-slate-300">
          {deckDone
            ? `הושלמו ${activeDeckLength}/${activeDeckLength}`
            : `כרטיס ${cardIndex + 1} / ${activeDeckLength}`}
        </span>
        <div className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden mx-1">
          <div
            className={`h-full rounded-full transition-[width] duration-300 ${
              deckTab === 'ecg'
                ? 'bg-gradient-to-l from-emerald-400 to-sky-400'
                : 'bg-gradient-to-l from-violet-400 to-fuchsia-400'
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <div className="flex items-center gap-1.5 font-mono-num font-black shrink-0">
          <span className="text-emerald-400">✓ {knownIds.length}</span>
          <span className="text-amber-400">🔁 {reviewIds.length}</span>
        </div>
      </div>

      {/* ================= DECK COMPLETE SUMMARY ================= */}
      {deckDone ? (
        <div className="flex-1 min-h-0 flex flex-col items-center justify-center px-5 text-center gap-4">
          <div className="w-16 h-16 rounded-3xl bg-emerald-500/20 border-2 border-emerald-400/70 flex items-center justify-center shadow-[0_0_28px_rgba(34,197,94,0.3)]">
            <Check className="w-8 h-8 text-emerald-300" />
          </div>
          <div>
            <h2 className="text-xl font-black text-white">סיימת את החפיסה! 🎉</h2>
            <p className="text-xs text-slate-300 mt-1">
              שולט ב-<span className="font-mono-num font-black text-emerald-300">{knownIds.length}</span>{' '}
              מתוך{' '}
              <span className="font-mono-num font-black text-white">{activeDeckLength}</span> כרטיסיות (
              <span className="font-mono-num font-black text-amber-300">
                {activeDeckLength > 0 ? Math.round((knownIds.length / activeDeckLength) * 100) : 0}%
              </span>
              )
            </p>
          </div>

          <div className="w-full max-w-[320px] space-y-2.5">
            {reviewIds.length > 0 && (
              <button
                type="button"
                onClick={handleReviewMissedOnly}
                className="w-full py-3 rounded-2xl bg-gradient-to-l from-amber-400 to-orange-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg active:scale-[0.98]"
              >
                <RotateCcw className="w-4 h-4" />
                <span>תרגל רק את מה שסימנת לחזרה ({reviewIds.length})</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => resetProgress(deckTab, true)}
              className="w-full py-3 rounded-2xl bg-gradient-to-l from-emerald-500 to-green-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg active:scale-[0.98]"
            >
              <Shuffle className="w-4 h-4" />
              <span>ערבב והתחל חפיסה מחדש</span>
            </button>

            <button
              type="button"
              onClick={onExit}
              className="w-full py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 font-bold text-xs"
            >
              חזור למסך הבית
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* ================= 3D FLIP + SWIPE FLASHCARD STAGE ================= */}
          <div className="relative flex-1 min-h-0 px-3 py-2 flex items-center justify-center overflow-hidden">
            {/* Live Swipe Hint Pills */}
            {dragX > 28 && (
              <div className="pointer-events-none absolute top-4 right-5 z-30 px-3 py-1 rounded-full bg-emerald-500 text-slate-950 text-xs font-black shadow-lg">
                ✅ שולט בזה!
              </div>
            )}
            {dragX < -28 && (
              <div className="pointer-events-none absolute top-4 left-5 z-30 px-3 py-1 rounded-full bg-amber-400 text-slate-950 text-xs font-black shadow-lg">
                🔁 צריך חזרה
              </div>
            )}

            <div
              className="flashcard-scene w-full h-full max-h-[500px] select-none touch-pan-y cursor-pointer"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={() => {
                pointerStartRef.current.active = false;
                setDragX(0);
              }}
              style={{
                transform: `translateX(${dragX}px) rotate(${dragX * 0.045}deg)`,
                transition: dragX === 0 ? 'transform 0.22s ease-out' : 'none',
              }}
            >
              <div className={`flashcard-inner ${isFlipped ? 'is-flipped' : ''}`}>
                {/* ---------------- CARD FRONT ---------------- */}
                <div className="flashcard-face rounded-3xl bg-gradient-to-b from-[#121e31] via-[#0d1626] to-[#0a101c] border-2 border-slate-700/90 shadow-2xl p-4 flex flex-col justify-between overflow-hidden">
                  {deckTab === 'ecg' && currentEcgId ? (
                    (() => {
                      const def = RHYTHMS[currentEcgId];
                      const midHr = def.isCardiacArrest ? 0 : Math.round((def.hrMin + def.hrMax) / 2);
                      const exactHr = new PatientEcgStream(
                        currentEcgId,
                        midHr,
                        currentEcgId.length * 913 + 77
                      ).getInitialDisplayHr();
                      const sampleHr = def.isCardiacArrest
                        ? def.id === 'ASYSTOLE'
                          ? '0'
                          : '---'
                        : String(exactHr);
                      const sampleSpo2 = def.isCardiacArrest ? '--' : `${def.spo2Max}%`;
                      return (
                        <>
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-[10.5px] font-black">
                              <Activity className="w-3 h-3" />
                              <span>זיהוי מקצב אק״ג</span>
                            </span>
                            <div dir="ltr" className="flex items-center gap-1.5 font-mono-num text-[11px] font-bold">
                              <span className="px-2 py-0.5 rounded-lg bg-slate-900 border border-slate-800 text-emerald-300">
                                HR {sampleHr}
                              </span>
                              <span className="px-2 py-0.5 rounded-lg bg-slate-900 border border-slate-800 text-sky-300">
                                SpO₂ {sampleSpo2}
                              </span>
                            </div>
                          </div>

                          <div className="my-auto space-y-3">
                            <FlashcardLiveEcg
                              rhythmId={currentEcgId}
                              monitorTheme={monitorTheme}
                              active={!isFlipped}
                            />

                            <div className="rounded-2xl bg-slate-950/75 border border-slate-800 px-3 py-2.5 text-center">
                              <p className="text-[12.5px] text-slate-200 font-semibold leading-relaxed">
                                ״{def.dialogues[0]}״
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center justify-center gap-1.5 text-[11.5px] font-extrabold text-sky-300 pt-1">
                            <RotateCw className="w-3.5 h-3.5" />
                            <span>הקש על הכרטיס להיפוך ולחשוף אבחנה</span>
                          </div>
                        </>
                      );
                    })()
                  ) : currentPharm ? (
                    <>
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-violet-500/20 border border-violet-400/50 text-violet-200 text-[10.5px] font-black">
                          💊 {currentPharm.categoryLabel}
                        </span>
                        <span className="text-[10px] font-bold text-slate-400">תרחיש קליני</span>
                      </div>

                      <div className="my-auto space-y-3">
                        <div className="flex flex-wrap gap-1.5 justify-center">
                          {currentPharm.vitals.map((v, idx) => (
                            <span
                              key={idx}
                              className={`px-2 py-1 rounded-xl border text-[11px] font-bold ${
                                v.alert
                                  ? 'bg-rose-950/60 border-rose-500/55 text-rose-200'
                                  : 'bg-slate-900/90 border-slate-700/80 text-sky-200'
                              }`}
                            >
                              {v.label}: <span className="font-mono-num font-black">{v.value}</span>
                            </span>
                          ))}
                        </div>

                        <div className="rounded-2xl bg-slate-950/75 border border-slate-800 p-3.5 text-right">
                          <p className="text-[13.5px] text-white font-bold leading-relaxed">
                            {currentPharm.vignette}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-center gap-1.5 text-[11.5px] font-extrabold text-violet-300 pt-1">
                        <RotateCw className="w-3.5 h-3.5" />
                        <span>הקש להיפוך ולחשוף תרופה והיגיון קליני</span>
                      </div>
                    </>
                  ) : null}
                </div>

                {/* ---------------- CARD BACK ---------------- */}
                <div className="flashcard-face flashcard-back rounded-3xl bg-gradient-to-b from-[#102430] via-[#0c1826] to-[#08101a] border-2 border-emerald-400/70 shadow-2xl p-3.5 flex flex-col overflow-hidden text-right">
                  {deckTab === 'ecg' && currentEcgId ? (
                    (() => {
                      const def = RHYTHMS[currentEcgId];
                      return (
                        <div className="flex-1 min-h-0 flex flex-col justify-between gap-2 overflow-y-auto custom-scroll">
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/60 text-emerald-200 text-[10px] font-black">
                                ✓ האבחנה הנכונה
                              </span>
                              <div className="flex items-center gap-1.5">
                                <span dir="ltr" className="font-mono-num text-[11px] font-bold text-emerald-300">
                                  {def.englishName}
                                </span>
                                <ReportIssueButton
                                  courseId="internal_med_1"
                                  itemId={`ecg_${currentEcgId}`}
                                  itemTitle={`${def.hebrewName} (${def.englishName})`}
                                  screen="cardio_flashcards"
                                  compact
                                />
                              </div>
                            </div>
                            <h2 className="text-[18px] font-black text-white leading-tight mt-1">
                              {def.hebrewName}
                            </h2>
                          </div>

                          {isFlipped && (
                            <AnnotatedDebriefEcg
                              key={`fc-debrief-${currentEcgId}`}
                              rhythmId={currentEcgId}
                              monitorTheme={monitorTheme}
                            />
                          )}

                          <div className="space-y-2">
                            <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-2.5">
                              <div className="text-[10.5px] font-black text-sky-300 mb-0.5">
                                כלל זיהוי קליני:
                              </div>
                              <p className="text-[11.5px] text-slate-100 leading-relaxed font-medium">
                                {def.visualRule}
                              </p>
                            </div>

                            <div className="rounded-xl bg-amber-950/35 border border-amber-500/35 p-2.5">
                              <div className="text-[10.5px] font-black text-amber-300 mb-0.5">
                                על מה מסתכלים מיד:
                              </div>
                              <p className="text-[11.5px] text-amber-100 leading-relaxed font-medium">
                                {def.keyVisualFocus}
                              </p>
                            </div>
                          </div>
                        </div>
                      );
                    })()
                  ) : currentPharm ? (
                    (() => {
                      const correctOpt = currentPharm.options.find(
                        (o) => o.id === currentPharm.correctOptionId
                      );
                      return (
                        <div className="flex-1 min-h-0 overflow-y-auto custom-scroll space-y-2 pr-0.5">
                          <div className="rounded-2xl bg-emerald-950/60 border border-emerald-400/60 p-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <div className="text-[10px] font-black text-emerald-300">
                                ✓ תרופת הבחירה / תשובה נכונה
                              </div>
                              <ReportIssueButton
                                courseId="internal_med_1"
                                itemId={currentPharm.id}
                                itemTitle={correctOpt?.title ?? currentPharm.id}
                                screen="cardio_flashcards"
                                compact
                              />
                            </div>
                            <div className="text-[15px] font-black text-white leading-tight mt-0.5">
                              {correctOpt?.title}
                            </div>
                            {correctOpt?.subtitle && (
                              <div className="text-[11px] font-bold text-emerald-200/90 mt-0.5">
                                {correctOpt.subtitle}
                              </div>
                            )}
                          </div>

                          <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-2.5">
                            <div className="text-[10.5px] font-black text-sky-300 mb-0.5">
                              🧬 מנגנון פעולה
                            </div>
                            <p className="text-[11.5px] text-slate-200 leading-relaxed">
                              {currentPharm.mechanism}
                            </p>
                          </div>

                          <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-2.5">
                            <div className="text-[10.5px] font-black text-violet-300 mb-0.5">
                              🧠 היגיון קליני
                            </div>
                            <p className="text-[11.5px] text-slate-200 leading-relaxed">
                              {currentPharm.clinicalLogic}
                            </p>
                          </div>

                          <div className="rounded-xl bg-amber-950/40 border border-amber-500/45 p-2.5">
                            <div className="text-[10.5px] font-black text-amber-300 mb-0.5">
                              ⚠️ דגש קליני וסיעודי
                            </div>
                            <p className="text-[11.5px] text-amber-100 leading-relaxed">
                              {currentPharm.nursingFocus}
                            </p>
                          </div>
                        </div>
                      );
                    })()
                  ) : null}
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Grade & Flip Controls */}
          <div className="shrink-0 px-3 pt-1.5 pb-3 bg-[#090e16] border-t border-slate-800/90 flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleGrade(true)}
              className="flex-1 py-2.5 rounded-2xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/70 text-emerald-200 font-black text-[13px] flex items-center justify-center gap-1.5 active:scale-95 transition-all"
            >
              <Check className="w-4 h-4" />
              <span>שולט בזה</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setIsFlipped((v) => !v);
                hapticsEngine.vibrateCarouselSnap();
              }}
              aria-label="הפוך כרטיס"
              className="px-3.5 py-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold text-[12px] flex items-center gap-1 active:scale-95"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>הפוך</span>
            </button>

            <button
              type="button"
              onClick={() => handleGrade(false)}
              className="flex-1 py-2.5 rounded-2xl bg-amber-500/18 hover:bg-amber-500/28 border border-amber-400/65 text-amber-200 font-black text-[13px] flex items-center justify-center gap-1.5 active:scale-95 transition-all"
            >
              <RotateCcw className="w-4 h-4" />
              <span>צריך חזרה</span>
            </button>
          </div>
        </>
      )}
    </main>
  );
};
