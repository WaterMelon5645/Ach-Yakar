import React, { useEffect, useRef } from 'react';
import { Snowflake } from 'lucide-react';
import { RHYTHMS } from '../data/rhythms';
import { PatientEcgStream } from '../engine/ecgGenerator';
import { MonitorTheme, PatientInstance } from '../types/game';
import { PatientAvatar } from './PatientAvatar';

interface MiniEcgPreviewProps {
  stream: PatientEcgStream;
  timeRef: React.MutableRefObject<Map<string, number>>;
  patientUid: string;
  isArrest: boolean;
  frozen: boolean;
  monitorTheme: MonitorTheme;
}

const MiniEcgPreview: React.FC<MiniEcgPreviewProps> = ({
  stream,
  timeRef,
  patientUid,
  isArrest,
  frozen,
  monitorTheme,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isPink = monitorTheme === 'pink';
    let rafId = 0;

    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || 72;
      const h = canvas.clientHeight || 22;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      if (isPink) {
        ctx.fillStyle = '#fff3f6';
        ctx.fillRect(0, 0, w, h);
      } else {
        ctx.clearRect(0, 0, w, h);
      }

      const midY = h * 0.58;
      ctx.strokeStyle = isPink
        ? 'rgba(244,63,94,0.28)'
        : isArrest
          ? 'rgba(239,68,68,0.18)'
          : 'rgba(34,197,94,0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, midY);
      ctx.lineTo(w, midY);
      ctx.stroke();

      const currT = timeRef.current.get(patientUid) ?? 0;
      const windowSec = 2.4;
      const samples = Math.max(40, Math.round(w * 1.1));

      ctx.strokeStyle = isPink
        ? isArrest
          ? '#be123c'
          : '#111827'
        : isArrest
          ? '#f87171'
          : '#22c55e';
      ctx.lineWidth = 1.4;
      ctx.lineJoin = 'round';
      ctx.beginPath();

      for (let i = 0; i <= samples; i++) {
        const frac = i / samples;
        const t = currT - (1 - frac) * windowSec;
        const mv = stream.sample(t);
        const x = frac * w;
        const y = midY - mv * (h * 0.34);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      const endMv = stream.sample(currT);
      ctx.fillStyle = isPink ? '#e11d48' : isArrest ? '#fecaca' : '#86efac';
      ctx.beginPath();
      ctx.arc(w - 1.5, midY - endMv * (h * 0.34), 1.7, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
      if (!frozen) {
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [stream, timeRef, patientUid, isArrest, frozen, monitorTheme]);

  return (
    <canvas
      ref={canvasRef}
      className={`w-full h-[20px] rounded border block ${
        monitorTheme === 'pink'
          ? 'bg-[#fff3f6] border-rose-300/70'
          : 'bg-[#05090e] border-slate-800/80'
      }`}
    />
  );
};

interface ErQueueStripProps {
  maxBeds: number;
  beds: (PatientInstance | null)[];
  activeBedIndex: number | null;
  streamsRef: React.MutableRefObject<Map<string, PatientEcgStream>>;
  ecgTimesRef: React.MutableRefObject<Map<string, number>>;
  monitorTheme: MonitorTheme;
  burekasHealTick: number;
  onSelectBed: (bedIndex: number) => void;
  frozenForShop?: boolean;
  gracePaused?: boolean;
}

export const ErQueueStrip: React.FC<ErQueueStripProps> = ({
  maxBeds,
  beds,
  activeBedIndex,
  streamsRef,
  ecgTimesRef,
  monitorTheme,
  burekasHealTick,
  onSelectBed,
  frozenForShop = false,
  gracePaused = false,
}) => {
  const gridCols =
    maxBeds === 1
      ? 'grid-cols-1'
      : maxBeds === 2
        ? 'grid-cols-2'
        : maxBeds === 3
          ? 'grid-cols-3'
          : 'grid-cols-4';
  const compact = maxBeds >= 4;

  return (
    <section
      aria-label="שורת מיטות מיון"
      className={`relative shrink-0 px-2 pt-1.5 pb-1.5 bg-[#090e16]/95 border-b border-slate-800/90 z-30 transition-all ${
        frozenForShop ? 'ring-1 ring-sky-400/35 bg-[#0a1322]/95' : ''
      }`}
    >
      {/* Burekas instant heal green wave shimmer across all beds */}
      {burekasHealTick > 0 && (
        <div
          key={burekasHealTick}
          className="pointer-events-none absolute inset-0 z-40 animate-burekas-heal"
        />
      )}

      {frozenForShop && (
        <div className="flex items-center justify-between mb-1 px-0.5">
          <div className="flex items-center gap-1 text-[10px] font-bold text-sky-300">
            <Snowflake className="w-3 h-3" />
            <span>מצב המיטות מוקפא — בדוק מה צריך לפני הקנייה</span>
          </div>
          <span className="text-[10px] font-mono-num text-slate-400">
            {beds.slice(0, maxBeds).filter(Boolean).length}/{maxBeds} תפוסות
          </span>
        </div>
      )}

      <div className={`grid ${gridCols} gap-1.5`}>
        {Array.from({ length: maxBeds }).map((_, idx) => {
          const patient = beds[idx] ?? null;
          const isSelected = activeBedIndex === idx && patient !== null;

          if (!patient) {
            return (
              <div
                key={idx}
                className="h-[74px] rounded-xl border border-dashed border-slate-800 bg-slate-950/45 flex flex-col items-center justify-center text-slate-600"
              >
                <span className="text-[10px] font-bold">מיטה {idx + 1}</span>
                <span className="text-[9px] text-slate-600 mt-0.5">פנויה</span>
              </div>
            );
          }

          const def = RHYTHMS[patient.rhythmId];
          const isArrest = def.isCardiacArrest;
          const isFast = def.urgency === 'fast';
          const isLowStability = patient.stability < 40;
          const isCriticalStability = patient.stability < 25;
          const deteriorated = patient.wrongAttempts > 0;
          const stream = streamsRef.current.get(patient.uid);

          const barColor =
            patient.stability > 55
              ? 'bg-emerald-500'
              : patient.stability >= 25
                ? 'bg-amber-400'
                : 'bg-rose-500 animate-pulse';

          const cardBorder = isArrest
            ? 'animate-sos-alert bg-rose-950/40'
            : patient.isBossPatient && isSelected
              ? 'border-fuchsia-400 bg-[#1a102b] shadow-[0_0_14px_rgba(217,70,239,0.34)]'
              : isSelected
                ? 'border-emerald-400 bg-[#101c2b] shadow-[0_0_12px_rgba(34,197,94,0.28)]'
                : isCriticalStability || deteriorated
                  ? 'border-rose-500/80 bg-rose-950/25'
                  : isLowStability || isFast
                    ? 'border-amber-500/65 bg-slate-900/90'
                    : 'border-slate-700/80 bg-slate-900/80';

          // Subtle tremor animation on cards below 40% stability (while live)
          const tremorClass =
            !frozenForShop && !gracePaused && (isLowStability || isArrest)
              ? 'animate-patient-tremor'
              : '';

          return (
            <button
              key={idx}
              type="button"
              disabled={frozenForShop}
              onClick={() => onSelectBed(idx)}
              className={`relative h-[74px] rounded-xl border p-1.5 flex flex-col justify-between text-right transition-all ${cardBorder} ${tremorClass} ${
                frozenForShop ? 'cursor-default opacity-95' : 'active:scale-[0.97]'
              }`}
            >
              {/* Rare Event: Family Nagging floating badge */}
              {patient.familyNagging && (
                <span
                  title="המשפחה עומדת לך על הראש (+25% קצב ירידה, +15 🪙 בפינוי נקי)"
                  className="absolute -top-2 left-1 z-20 px-1.5 py-[1px] rounded-full bg-amber-500 text-slate-950 text-[8.5px] font-black shadow-md whitespace-nowrap"
                >
                  🗣️ משפחה!
                </span>
              )}

              {/* Boss Bed floating badge */}
              {patient.isBossPatient && !patient.familyNagging && (
                <span className="absolute -top-2 left-1.5 z-20 px-1.5 py-[1px] rounded-full bg-gradient-to-l from-fuchsia-600 to-rose-600 text-white text-[8.5px] font-black shadow-md whitespace-nowrap border border-fuchsia-300/40">
                  {patient.stormPhase && patient.stormTotal
                    ? `🌪️ שלב ${patient.stormPhase}/${patient.stormTotal}`
                    : '⚔️ בוס'}
                </span>
              )}

              {/* Top row: Bed # + Avatar + Status */}
              <div className="flex items-center justify-between gap-1 w-full">
                <div className="flex items-center gap-1 min-w-0">
                  <PatientAvatar
                    mood={def.avatarMood}
                    profile={patient.visualProfile}
                    stability={patient.stability}
                    deteriorated={deteriorated}
                    critical={isCriticalStability}
                    size="sm"
                    className={compact ? 'w-7 h-7' : 'w-8 h-8'}
                  />
                  <div className="min-w-0 leading-tight">
                    <div className="flex items-center gap-1">
                      <span className="text-[10px] font-extrabold text-slate-200 truncate">
                        מיטה {idx + 1}
                      </span>
                    </div>
                    {isArrest ? (
                      <span className="inline-block text-[8.5px] font-black px-1.5 py-[1px] rounded bg-rose-600 text-white tracking-tight animate-pulse">
                        SOS!
                      </span>
                    ) : deteriorated ? (
                      <span className="inline-block text-[8px] font-bold text-rose-400">
                        מידרדר!
                      </span>
                    ) : isLowStability ? (
                      <span className="inline-block text-[8px] font-bold text-amber-400">
                        {Math.ceil(patient.stability)}% ⚠️
                      </span>
                    ) : isFast ? (
                      <span className="inline-block text-[8px] font-bold text-amber-400">
                        דחוף!
                      </span>
                    ) : (
                      <span className="inline-block text-[8px] font-mono-num text-slate-400">
                        {Math.ceil(patient.stability)}%
                      </span>
                    )}
                  </div>
                </div>

                {isSelected && !frozenForShop && (
                  <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_6px_#22c55e] shrink-0" />
                )}
              </div>

              {/* Mini live ECG preview */}
              {stream && (
                <MiniEcgPreview
                  stream={stream}
                  timeRef={ecgTimesRef}
                  patientUid={patient.uid}
                  isArrest={isArrest}
                  frozen={frozenForShop || gracePaused}
                  monitorTheme={monitorTheme}
                />
              )}

              {/* Stability progress bar */}
              <div className="w-full h-1.5 rounded-full bg-slate-800/95 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-[width] duration-100 ${barColor}`}
                  style={{ width: `${Math.max(0, Math.min(100, patient.stability))}%` }}
                />
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
