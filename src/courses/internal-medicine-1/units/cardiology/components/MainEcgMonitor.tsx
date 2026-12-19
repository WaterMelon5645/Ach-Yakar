import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MoveHorizontal, Palette, Pause, Play, Ruler, Snowflake, Zap } from 'lucide-react';
import { RHYTHMS } from '../data/rhythms';
import { PatientEcgStream } from '../engine/ecgGenerator';
import { MonitorTheme, PatientInstance } from '../types/game';

interface MainEcgMonitorProps {
  patient: PatientInstance | null;
  stream: PatientEcgStream | null;
  ecgTimesRef: React.MutableRefObject<Map<string, number>>;
  paused: boolean;
  monitorTheme: MonitorTheme;
  onToggleMonitorTheme: () => void;
  onRWaveTrigger: (spo2: number) => void;
  clearFlashTick: number;
  freezeSignal: number;
  switchedBedNotice: number | null;
  /** True during the ~750ms VF/VT electric shock & sinus rhythm stabilization effect */
  shockingSinus?: boolean;
  /** Unlimited free freeze + dedicated caliper toggle (used in Practice Mode) */
  freeFreezeMode?: boolean;
  /** Anti-cheat Pause state: completely blurs and conceals the ECG trace */
  blurForPause?: boolean;
  /** Objective measurement cue shown when "פתק מהכיס" was used on this patient */
  pocketNoteCue?: string | null;
  /** Remaining seconds of "הקפאה קלינית" (all timers stopped while ECG stays crystal clear!) */
  clinicalFreezeSec?: number;
  /** Electrical Storm Boss phase badge (e.g. "🌪️ סערה חשמלית • שלב 2/4") */
  stormPhaseBadge?: string | null;
}

const WINDOW_SECONDS = 4.8; // Exact 24 large boxes (0.20s each) = 120 small boxes (0.04s each)
const LARGE_BOXES_X = 24;
const SMALL_PER_LARGE = 5;
const FREEZE_DURATION_SEC = 4.0;

export const MainEcgMonitor: React.FC<MainEcgMonitorProps> = ({
  patient,
  stream,
  ecgTimesRef,
  paused,
  monitorTheme,
  onToggleMonitorTheme,
  onRWaveTrigger,
  clearFlashTick,
  freezeSignal,
  switchedBedNotice,
  shockingSinus = false,
  freeFreezeMode = false,
  blurForPause = false,
  pocketNoteCue = null,
  clinicalFreezeSec = 0,
  stormPhaseBadge = null,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [showRuler, setShowRuler] = useState(false);
  const [freezeRemaining, setFreezeRemaining] = useState(0);
  const [freeFrozen, setFreeFrozen] = useState(false);
  const [caliperOpen, setCaliperOpen] = useState(false);
  const [caliper, setCaliper] = useState<{ x1: number; x2: number; width: number } | null>(null);
  const dragModeRef = useRef<'none' | 'x1' | 'x2' | 'new'>('none');

  // Clean stabilized sinus stream used during VF/VT cardioversion animation
  const sinusRecoveryStream = useMemo(() => new PatientEcgStream('NSR', 76, 9999), []);

  const frozenTimeRef = useRef<number | null>(null);
  const lastRCheckTimeRef = useRef<number | null>(null);
  const onRWaveRef = useRef(onRWaveTrigger);
  onRWaveRef.current = onRWaveTrigger;

  const isFrozen = freeFreezeMode ? freeFrozen : freezeRemaining > 0;
  const caliperInteractive = isFrozen || caliperOpen;
  const isPink = monitorTheme === 'pink';

  // Reset Freeze, Caliper & R-wave tracker whenever active patient changes
  useEffect(() => {
    setFreezeRemaining(0);
    setFreeFrozen(false);
    setCaliperOpen(false);
    setCaliper(null);
    dragModeRef.current = 'none';
    frozenTimeRef.current = null;
    if (patient) {
      lastRCheckTimeRef.current = ecgTimesRef.current.get(patient.uid) ?? 0;
    } else {
      lastRCheckTimeRef.current = null;
    }
  }, [patient?.uid, ecgTimesRef]);

  const initDefaultCaliper = () => {
    const w = canvasRef.current?.clientWidth || 350;
    const traceW = w - 10;
    // Start 2 handles cleanly 1.5 large boxes apart near center-right
    const center = traceW * 0.54;
    const halfGap = (traceW / LARGE_BOXES_X) * 0.9;
    setCaliper({ x1: center - halfGap, x2: center + halfGap, width: w });
  };

  const handleToggleFreeze = () => {
    if (!patient) return;
    if (freeFreezeMode) {
      if (freeFrozen) {
        setFreeFrozen(false);
        frozenTimeRef.current = null;
      } else {
        frozenTimeRef.current = ecgTimesRef.current.get(patient.uid) ?? 0;
        setFreeFrozen(true);
        if (!caliper) initDefaultCaliper();
      }
      return;
    }

    if (freezeRemaining > 0) {
      setFreezeRemaining(0);
      setCaliper(null);
      frozenTimeRef.current = null;
    } else {
      frozenTimeRef.current = ecgTimesRef.current.get(patient.uid) ?? 0;
      setFreezeRemaining(FREEZE_DURATION_SEC);
      initDefaultCaliper();
    }
  };

  const handleToggleCaliperButton = () => {
    if (!patient) return;
    if (caliperOpen) {
      setCaliperOpen(false);
      setCaliper(null);
    } else {
      setCaliperOpen(true);
      if (freeFreezeMode && !freeFrozen) {
        frozenTimeRef.current = ecgTimesRef.current.get(patient.uid) ?? 0;
        setFreeFrozen(true);
      }
      initDefaultCaliper();
    }
  };

  // Spacebar desktop shortcut toggle
  const prevSignalRef = useRef(freezeSignal);
  useEffect(() => {
    if (freezeSignal !== prevSignalRef.current) {
      prevSignalRef.current = freezeSignal;
      handleToggleFreeze();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [freezeSignal]);

  // Countdown for 4s Freeze button in competitive game mode (timers continue so Coffee stays essential!)
  useEffect(() => {
    if (freeFreezeMode || freezeRemaining <= 0) return;
    const interval = window.setInterval(() => {
      setFreezeRemaining((prev) => {
        const next = Math.max(0, Number((prev - 0.1).toFixed(1)));
        if (next === 0) {
          frozenTimeRef.current = null;
          setCaliper(null);
          dragModeRef.current = 'none';
        }
        return next;
      });
    }, 100);
    return () => window.clearInterval(interval);
  }, [freeFreezeMode, freezeRemaining > 0]);

  // 2-Handle Draggable Caliper pointer controls (grab left arm, grab right arm, or sweep new!)
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!caliperInteractive || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = Math.max(4, Math.min(rect.width - 12, e.clientX - rect.left));
    e.currentTarget.setPointerCapture(e.pointerId);

    if (caliper) {
      const dist1 = Math.abs(x - caliper.x1);
      const dist2 = Math.abs(x - caliper.x2);
      if (dist1 <= 22 && dist1 <= dist2) {
        dragModeRef.current = 'x1';
        setCaliper({ ...caliper, x1: x, width: rect.width });
        return;
      }
      if (dist2 <= 22) {
        dragModeRef.current = 'x2';
        setCaliper({ ...caliper, x2: x, width: rect.width });
        return;
      }
    }

    dragModeRef.current = 'new';
    setCaliper({ x1: x, x2: x, width: rect.width });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragModeRef.current === 'none' || !caliperInteractive || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = Math.max(4, Math.min(rect.width - 12, e.clientX - rect.left));
    setCaliper((prev) => {
      if (!prev) return { x1: x, x2: x, width: rect.width };
      if (dragModeRef.current === 'x1') return { ...prev, x1: x, width: rect.width };
      return { ...prev, x2: x, width: rect.width };
    });
  };

  const handlePointerUp = () => {
    dragModeRef.current = 'none';
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;

    const renderFrame = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const cssW = canvas.clientWidth || 360;
      const cssH = canvas.clientHeight || 180;
      const targetW = Math.round(cssW * dpr);
      const targetH = Math.round(cssH * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      // Monitor Background: Dark ICU Glass OR Classic Pink ECG Paper
      if (isPink) {
        const paperGrad = ctx.createLinearGradient(0, 0, 0, cssH);
        paperGrad.addColorStop(0, '#fff7f9');
        paperGrad.addColorStop(0.5, '#fff0f4');
        paperGrad.addColorStop(1, '#ffe9ef');
        ctx.fillStyle = paperGrad;
        ctx.fillRect(0, 0, cssW, cssH);
      } else {
        const bgGrad = ctx.createLinearGradient(0, 0, 0, cssH);
        bgGrad.addColorStop(0, '#04090d');
        bgGrad.addColorStop(0.5, '#050c11');
        bgGrad.addColorStop(1, '#03080b');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, cssW, cssH);
      }

      const rightPad = 10;
      const traceW = cssW - rightPad;
      const pxPerLargeX = traceW / LARGE_BOXES_X;
      const pxPerSmallX = pxPerLargeX / SMALL_PER_LARGE;

      const pxPerLargeY = Math.max(pxPerLargeX * 1.18, cssH / 8.8);
      const pxPerSmallY = pxPerLargeY / SMALL_PER_LARGE;
      const pxPerMv = pxPerLargeY * 2;

      const baselineY = Math.round(cssH * 0.62);

      // Minor grid (0.04s / 0.1mV)
      ctx.strokeStyle = isPink ? 'rgba(244, 63, 94, 0.22)' : 'rgba(34, 197, 94, 0.095)';
      ctx.lineWidth = isPink ? 0.65 : 0.65;
      ctx.beginPath();
      for (let i = 0; i <= LARGE_BOXES_X * SMALL_PER_LARGE; i++) {
        if (i % SMALL_PER_LARGE === 0) continue;
        const x = i * pxPerSmallX;
        ctx.moveTo(x, 0);
        ctx.lineTo(x, cssH);
      }
      for (let step = -40; step <= 40; step++) {
        if (step % SMALL_PER_LARGE === 0) continue;
        const y = baselineY + step * pxPerSmallY;
        if (y < 0 || y > cssH) continue;
        ctx.moveTo(0, y);
        ctx.lineTo(cssW, y);
      }
      ctx.stroke();

      // Major grid (0.20s / 0.5mV)
      ctx.strokeStyle = isPink ? 'rgba(225, 29, 72, 0.46)' : 'rgba(34, 197, 94, 0.24)';
      ctx.lineWidth = isPink ? 1.05 : 1.0;
      ctx.beginPath();
      for (let i = 0; i <= LARGE_BOXES_X; i++) {
        const x = i * pxPerLargeX;
        ctx.moveTo(x, 0);
        ctx.lineTo(x, cssH);
      }
      for (let step = -10; step <= 10; step++) {
        const y = baselineY + step * pxPerLargeY;
        if (y < 0 || y > cssH) continue;
        ctx.moveTo(0, y);
        ctx.lineTo(cssW, y);
      }
      ctx.stroke();

      if (patient && stream) {
        const liveT = ecgTimesRef.current.get(patient.uid) ?? 0;

        if (!paused && !shockingSinus) {
          const prevCheck = lastRCheckTimeRef.current;
          if (prevCheck !== null && liveT > prevCheck) {
            if (stream.didCrossRWave(prevCheck, liveT)) {
              onRWaveRef.current(patient.spo2);
            }
          }
          lastRCheckTimeRef.current = liveT;
        } else {
          lastRCheckTimeRef.current = liveT;
        }

        const displayT = frozenTimeRef.current !== null ? frozenTimeRef.current : liveT;
        const sampleCount = Math.max(360, Math.round(traceW * 2.2));
        const pts: { x: number; y: number }[] = new Array(sampleCount + 1);

        for (let i = 0; i <= sampleCount; i++) {
          const frac = i / sampleCount;
          const t = displayT - (1 - frac) * WINDOW_SECONDS;
          let mv: number;
          if (shockingSinus) {
            // Cardioversion transition: wild VF/VT on left -> sharp shock spike at frac=0.38 -> clean NSR!
            if (frac < 0.36) {
              mv = stream.sample(t);
            } else if (frac < 0.39) {
              // Dramatic tall vertical defibrillation shock discharge artifact!
              mv = frac < 0.375 ? 1.95 : -1.25;
            } else {
              mv = sinusRecoveryStream.sample(t);
            }
          } else {
            mv = stream.sample(t);
          }
          const x = frac * traceW;
          const y = Math.max(8, Math.min(cssH - 8, baselineY - mv * pxPerMv));
          pts[i] = { x, y };
        }

        if (isPink) {
          // Authentic crisp charcoal-black thermal paper ECG print
          ctx.save();
          ctx.strokeStyle = '#111827';
          ctx.lineWidth = 2.05;
          ctx.lineJoin = 'round';
          ctx.lineCap = 'round';
          ctx.beginPath();
          for (let i = 0; i < pts.length; i++) {
            if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
            else ctx.lineTo(pts[i].x, pts[i].y);
          }
          ctx.stroke();
          ctx.restore();

          // Tiny crisp stylus tip at leading right edge
          const head = pts[pts.length - 1];
          ctx.fillStyle = '#e11d48';
          ctx.beginPath();
          ctx.arc(head.x, head.y, 2.8, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const glowGrad = ctx.createLinearGradient(0, 0, traceW, 0);
          glowGrad.addColorStop(0, 'rgba(34, 197, 94, 0.14)');
          glowGrad.addColorStop(0.14, 'rgba(34, 197, 94, 0.55)');
          glowGrad.addColorStop(0.88, 'rgba(34, 197, 94, 0.92)');
          glowGrad.addColorStop(1, 'rgba(134, 239, 172, 1)');

          ctx.save();
          ctx.strokeStyle = 'rgba(34, 197, 94, 0.28)';
          ctx.lineWidth = 5.5;
          ctx.lineJoin = 'round';
          ctx.lineCap = 'round';
          ctx.beginPath();
          for (let i = 0; i < pts.length; i++) {
            if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
            else ctx.lineTo(pts[i].x, pts[i].y);
          }
          ctx.stroke();
          ctx.restore();

          ctx.save();
          ctx.strokeStyle = glowGrad;
          ctx.lineWidth = 2.05;
          ctx.lineJoin = 'round';
          ctx.lineCap = 'round';
          ctx.shadowColor = '#22c55e';
          ctx.shadowBlur = 7;
          ctx.beginPath();
          for (let i = 0; i < pts.length; i++) {
            if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
            else ctx.lineTo(pts[i].x, pts[i].y);
          }
          ctx.stroke();
          ctx.restore();

          const head = pts[pts.length - 1];
          const dotGlow = ctx.createRadialGradient(head.x, head.y, 0.5, head.x, head.y, 11);
          dotGlow.addColorStop(0, 'rgba(220, 252, 231, 1)');
          dotGlow.addColorStop(0.35, 'rgba(74, 222, 128, 0.85)');
          dotGlow.addColorStop(1, 'rgba(34, 197, 94, 0)');
          ctx.fillStyle = dotGlow;
          ctx.beginPath();
          ctx.arc(head.x, head.y, 11, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#ecfdf5';
          ctx.beginPath();
          ctx.arc(head.x, head.y, 2.7, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [patient, stream, ecgTimesRef, paused, isPink, shockingSinus, sinusRecoveryStream]);

  const isArrest = patient ? RHYTHMS[patient.rhythmId].isCardiacArrest : false;

  const caliperMetrics = (() => {
    if (!caliper) return null;
    const traceW = Math.max(100, caliper.width - 10);
    const xLeft = Math.min(caliper.x1, caliper.x2);
    const xRight = Math.max(caliper.x1, caliper.x2);
    const dx = xRight - xLeft;
    const sec = (dx / traceW) * WINDOW_SECONDS;
    const smallBoxes = sec / 0.04;
    const estHr = sec >= 0.18 ? Math.round(60 / sec) : null;
    return { left: xLeft, right: xRight, width: dx, sec, smallBoxes, estHr };
  })();

  return (
    <section
      aria-label="מוניטור אק״ג ראשי"
      className={`relative flex-1 min-h-[168px] mx-2 my-1.5 rounded-2xl overflow-hidden border-2 shadow-inner transition-colors ${
        shockingSinus
          ? 'border-amber-300 shadow-[0_0_32px_rgba(251,191,36,0.75)]'
          : clinicalFreezeSec > 0
            ? 'border-cyan-300 shadow-[0_0_26px_rgba(34,211,238,0.55)]'
            : isArrest
              ? 'border-rose-500/85 shadow-[0_0_24px_rgba(239,68,68,0.3)]'
              : isFrozen
                ? 'border-sky-400/85 shadow-[0_0_18px_rgba(56,189,248,0.32)]'
                : isPink
                  ? 'border-rose-300/90 bg-[#fff3f6]'
                  : 'border-slate-700/80 bg-[#04090d] shadow-[inset_0_0_24px_rgba(0,0,0,0.85)]'
      }`}
    >
      {/* Green flash overlay on patient clear */}
      {clearFlashTick > 0 && !shockingSinus && (
        <div
          key={clearFlashTick}
          className="pointer-events-none absolute inset-0 z-20 animate-clear-flash"
        />
      )}

      {/* Dramatic Electric Defibrillation Shock Flash + Sinus Stabilization Badge (VF / VT) */}
      {shockingSinus && (
        <>
          <div className="pointer-events-none absolute inset-0 z-30 animate-defib-flash" />
          <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center">
            <div className="px-3.5 py-2 rounded-2xl bg-slate-950/90 border-2 border-amber-300 text-amber-200 font-black text-[13.5px] flex items-center gap-2 shadow-[0_0_28px_rgba(251,191,36,0.7)]">
              <Zap className="w-5 h-5 fill-amber-300 text-amber-300 animate-pulse" />
              <span>
                {patient?.rhythmId === 'VT'
                  ? 'היפוך מסונכרן הצליח — חזר לסינוס!'
                  : 'דפיברילציה הצליחה — חזר לסינוס!'}
              </span>
            </div>
          </div>
        </>
      )}

      {/* Brief auto-switch bed focus indicator */}
      {switchedBedNotice !== null && !shockingSinus && (
        <div className="pointer-events-none absolute top-9 left-1/2 -translate-x-1/2 z-30 px-2.5 py-0.5 rounded-full bg-emerald-500/90 border border-emerald-200 text-slate-950 text-[11px] font-black shadow-lg">
          עובר למיטה {switchedBedNotice + 1}
        </div>
      )}

      {/* Main 60fps ECG Canvas (blurred & completely concealed when Free Pause is active!) */}
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`w-full h-full block transition-all duration-150 ${
          blurForPause ? 'blur-xl opacity-10 pointer-events-none' : ''
        } ${caliperInteractive && !blurForPause ? 'cursor-crosshair touch-none' : ''}`}
      />

      {/* Anti-Cheat Free Pause Shield concealing ECG completely */}
      {blurForPause && (
        <div className="absolute inset-0 z-40 bg-slate-950/92 backdrop-blur-xl flex flex-col items-center justify-center p-4 text-center">
          <Pause className="w-8 h-8 text-amber-400 mb-1.5" />
          <div className="text-[14px] font-black text-white">המוניטור מוסתר בזמן הפסקה</div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            למניעת ספירת משבצות חינמית — לחץ ״המשך״ לחזור למשמרת
          </div>
        </div>
      )}

      {/* Clinical Freeze Active Banner (timers stopped, ECG stays crystal clear!) */}
      {clinicalFreezeSec > 0 && !blurForPause && (
        <div className="pointer-events-none absolute top-9 left-1/2 -translate-x-1/2 z-30 px-2.5 py-0.5 rounded-full bg-cyan-950/95 border border-cyan-300 text-cyan-100 text-[10.5px] font-black shadow-lg flex items-center gap-1 whitespace-nowrap">
          <Snowflake className="w-3 h-3 text-cyan-300 animate-spin" />
          <span>הקפאה קלינית · {clinicalFreezeSec.toFixed(1)}s</span>
        </div>
      )}

      {/* Electrical Storm Boss Phase Badge */}
      {stormPhaseBadge && !blurForPause && clinicalFreezeSec <= 0 && (
        <div className="pointer-events-none absolute top-9 left-1/2 -translate-x-1/2 z-30 px-2.5 py-0.5 rounded-full bg-violet-950/95 border border-violet-400 text-violet-100 text-[10.5px] font-black shadow-lg whitespace-nowrap">
          {stormPhaseBadge}
        </div>
      )}

      {/* Objective Pocket Note Measurement Pill ("פתק מהכיס") */}
      {pocketNoteCue && !blurForPause && !showRuler && (
        <div className="pointer-events-none absolute bottom-1.5 inset-x-2 z-25 flex justify-center">
          <div className="px-2.5 py-1 rounded-xl bg-slate-950/95 border border-sky-400/80 text-sky-100 text-[10.5px] font-extrabold shadow-xl text-center leading-snug">
            📋 {pocketNoteCue}
          </div>
        </div>
      )}

      {/* Interactive 2-Handle Draggable Caliper Overlay */}
      {caliperInteractive && caliperMetrics && (
        <div className="pointer-events-none absolute inset-0 z-20">
          {/* Shaded measurement band */}
          <div
            className="absolute top-0 bottom-0 bg-sky-500/18"
            style={{ left: `${caliperMetrics.left}px`, width: `${Math.max(1, caliperMetrics.width)}px` }}
          />
          {/* Left vertical handle line + grab knobs */}
          <div
            className="absolute top-0 bottom-0 w-[2px] bg-sky-500 shadow-[0_0_8px_rgba(56,189,248,0.8)]"
            style={{ left: `${caliperMetrics.left}px` }}
          >
            <span className="absolute top-8 -left-[5px] w-3 h-5 rounded-full bg-sky-400 border border-white shadow" />
            <span className="absolute bottom-7 -left-[5px] w-3 h-5 rounded-full bg-sky-400 border border-white shadow" />
          </div>
          {/* Right vertical handle line + grab knobs */}
          <div
            className="absolute top-0 bottom-0 w-[2px] bg-sky-500 shadow-[0_0_8px_rgba(56,189,248,0.8)]"
            style={{ left: `${caliperMetrics.right}px` }}
          >
            <span className="absolute top-8 -left-[5px] w-3 h-5 rounded-full bg-sky-400 border border-white shadow" />
            <span className="absolute bottom-7 -left-[5px] w-3 h-5 rounded-full bg-sky-400 border border-white shadow" />
          </div>

          {/* Floating live measurement pill (isolated flex spans -> zero RTL bidi scrambling!) */}
          {caliperMetrics.width >= 3 && (
            <div
              dir="ltr"
              className="absolute top-9 -translate-x-1/2 px-2.5 py-0.5 rounded-lg bg-slate-950 border border-sky-400 text-[10.5px] font-mono-num font-bold text-sky-200 whitespace-nowrap shadow-xl flex items-center gap-1.5"
              style={{
                left: `${Math.max(88, Math.min((caliper?.width ?? 340) - 88, (caliperMetrics.left + caliperMetrics.right) / 2))}px`,
              }}
            >
              <span>{caliperMetrics.sec.toFixed(2)}s</span>
              <span className="text-slate-500">•</span>
              <span dir="rtl" className="font-sans">
                {caliperMetrics.smallBoxes.toFixed(1)} קטנות
              </span>
              {caliperMetrics.estHr && (
                <>
                  <span className="text-slate-500">•</span>
                  <span className="text-emerald-300">{caliperMetrics.estHr} BPM</span>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* Top-left (LTR) Clinical Lead Calibration Tag + Paper Skin Toggle */}
      <div className="absolute top-1.5 left-2 flex items-center gap-1 z-20">
        <div
          dir="ltr"
          className={`pointer-events-none flex items-center gap-1 text-[9.5px] font-mono-num font-bold px-1.5 py-0.5 rounded border ${
            isPink
              ? 'bg-white/85 border-rose-300 text-slate-900'
              : 'bg-[#04090d]/75 border-emerald-500/20 text-emerald-400/85'
          }`}
        >
          <span>II</span>
          <span className="opacity-50">•</span>
          <span>25mm/s</span>
        </div>

        <button
          type="button"
          onClick={onToggleMonitorTheme}
          title={isPink ? 'עבור למוניטור כהה' : 'עבור לנייר אק״ג ורוד קלאסי'}
          className={`px-1.5 py-0.5 rounded-lg border text-[9.5px] font-bold flex items-center gap-1 transition-all active:scale-95 ${
            isPink
              ? 'bg-rose-100/95 border-rose-400 text-rose-900'
              : 'bg-slate-900/85 border-slate-700/80 text-rose-300 hover:border-rose-400/60'
          }`}
        >
          <Palette className="w-3 h-3" />
          <span>{isPink ? 'כהה' : 'נייר'}</span>
        </button>
      </div>

      {/* Top-right (RTL start) Utility Buttons: Ruler, Caliper (in Practice), & Freeze */}
      <div className="absolute top-1.5 right-2 flex items-center gap-1 z-20">
        <button
          type="button"
          onClick={() => setShowRuler((v) => !v)}
          className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold border backdrop-blur-sm transition-all active:scale-95 ${
            showRuler
              ? 'bg-emerald-500/90 border-emerald-300 text-slate-950'
              : isPink
                ? 'bg-white/90 border-rose-300 text-slate-800'
                : 'bg-slate-900/80 border-slate-700/80 text-slate-300 hover:border-slate-500'
          }`}
        >
          <Ruler className="w-3 h-3" />
          <span>מדדים</span>
        </button>

        {freeFreezeMode && (
          <button
            type="button"
            disabled={!patient}
            onClick={handleToggleCaliperButton}
            className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold border backdrop-blur-sm transition-all active:scale-95 ${
              caliperOpen
                ? 'bg-sky-500 border-sky-300 text-slate-950'
                : isPink
                  ? 'bg-white/90 border-rose-300 text-slate-800'
                  : 'bg-slate-900/80 border-slate-700/80 text-sky-300'
            }`}
          >
            <MoveHorizontal className="w-3 h-3" />
            <span>קליפר</span>
          </button>
        )}

        <button
          type="button"
          disabled={!patient}
          onClick={handleToggleFreeze}
          title={freeFreezeMode ? 'הקפא/המשך בחופשיות' : 'הקפא ל-4 שנ׳ למדידה בקליפר (רווח במקלדת)'}
          className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold border backdrop-blur-sm transition-all active:scale-95 ${
            isFrozen
              ? 'bg-sky-500 border-sky-300 text-slate-950'
              : isPink
                ? 'bg-white/90 border-rose-300 text-slate-800'
                : 'bg-slate-900/80 border-slate-700/80 text-slate-300 hover:border-slate-500'
          }`}
        >
          {isFrozen ? (
            freeFreezeMode ? (
              <>
                <Play className="w-3 h-3 fill-slate-950" />
                <span>המשך</span>
              </>
            ) : (
              <>
                <Snowflake className="w-3 h-3 animate-spin" />
                <span className="font-mono-num">{freezeRemaining.toFixed(1)}s</span>
              </>
            )
          ) : (
            <>
              <Pause className="w-3 h-3" />
              <span>הקפא</span>
            </>
          )}
        </button>
      </div>

      {/* Frozen Caliper Instruction Banner (high-contrast on both Dark & Pink Paper!) */}
      {caliperInteractive && !showRuler && !shockingSinus && !blurForPause && !pocketNoteCue && (
        <div className="pointer-events-none absolute bottom-1.5 inset-x-2 z-20 flex justify-center">
          <div className="px-2.5 py-0.5 rounded-full bg-slate-950 border border-sky-400 text-sky-100 text-[9.5px] font-bold flex items-center gap-1 shadow-xl">
            <MoveHorizontal className="w-3 h-3 text-sky-300 shrink-0" />
            <span>גרור כל אחד משני קווי הקליפר למדידת PR / QRS / BPM</span>
          </div>
        </div>
      )}

      {/* Quick Reference Ruler Cheat-Sheet Overlay */}
      {showRuler && (
        <div className="absolute inset-x-2 bottom-2 z-30 rounded-xl bg-slate-950/95 border border-emerald-500/50 px-2.5 py-2 backdrop-blur-md shadow-xl space-y-1">
          <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-[10px] text-emerald-100 font-medium">
            <span>
              <strong className="text-emerald-400">קטנה</strong> = 0.04 שנ׳
            </span>
            <span className="text-slate-600">|</span>
            <span>
              <strong className="text-emerald-400">גדולה</strong> = 0.20 שנ׳
            </span>
            <span className="text-slate-600">|</span>
            <span>
              <strong className="text-sky-300">PR תקין:</strong> 3–5 קטנות
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-[10px] text-emerald-100 font-medium">
            <span>
              <strong className="text-sky-300">QRS צר:</strong> מתחת ל-3 קטנות
            </span>
            <span className="text-slate-600">|</span>
            <span>
              <strong className="text-amber-300">סדיר:</strong> 300 ÷ גדולות
            </span>
            <span className="text-slate-600">|</span>
            <span>
              <strong className="text-amber-300">לא סדיר:</strong> 6 שנ׳ × 10
            </span>
          </div>
        </div>
      )}
    </section>
  );
};
