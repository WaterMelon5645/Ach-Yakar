import React from 'react';
import { AlertTriangle, Heart } from 'lucide-react';
import { RHYTHMS } from '../data/rhythms';
import { PatientInstance } from '../types/game';
import { PatientAvatar } from './PatientAvatar';

interface SymptomStripProps {
  patient: PatientInstance | null;
  heartPulseTick: number;
}

export const SymptomStrip: React.FC<SymptomStripProps> = ({ patient, heartPulseTick }) => {
  if (!patient) {
    return (
      <section className="shrink-0 mx-2 mt-1.5 rounded-xl bg-[#0e1522]/90 border border-slate-800/90 px-3 py-2 flex items-center justify-center min-h-[64px]">
        <span className="text-xs text-slate-400 font-medium animate-pulse">
          ממתין למטופל הבא במיון...
        </span>
      </section>
    );
  }

  const def = RHYTHMS[patient.rhythmId];
  const isArrest = def.isCardiacArrest;
  const isDeteriorated = patient.wrongAttempts > 0;
  const isCritical = patient.stability < 25;

  // STRICT MEDICAL RULE for VF / Asystole vitals (no arterial pulse -> no SpO2 plethysmograph!):
  const hrText =
    patient.rhythmId === 'VF'
      ? '---'
      : patient.rhythmId === 'ASYSTOLE'
        ? '0'
        : String(patient.displayHr);

  const spo2Text = isArrest ? '--' : `${patient.spo2}%`;

  return (
    <section
      aria-label="סימפטומים ומדדים חיוניים"
      className={`shrink-0 mx-2 mt-1.5 rounded-xl border px-2.5 py-1.5 transition-colors ${
        isArrest
          ? 'bg-rose-950/60 border-rose-500/80 shadow-[0_0_16px_rgba(239,68,68,0.28)]'
          : isDeteriorated
            ? 'bg-amber-950/35 border-rose-500/60'
            : 'bg-[#101827]/95 border-slate-800/90'
      }`}
    >
      <div className="flex items-center gap-2">
        {/* Patient Avatar */}
        <div className="relative shrink-0">
          <PatientAvatar
            mood={def.avatarMood}
            profile={patient.visualProfile}
            stability={patient.stability}
            deteriorated={isDeteriorated}
            critical={isCritical}
            size="md"
          />
          <span className="absolute -bottom-1 right-1/2 translate-x-1/2 px-1.5 py-[1px] rounded-full bg-slate-950 border border-slate-700 text-[9px] font-bold text-slate-200 whitespace-nowrap">
            מיטה {patient.bedIndex + 1}
          </span>
        </div>

        {/* Speech Bubble / Red Staff Alert */}
        <div className="flex-1 min-w-0">
          {isArrest ? (
            <div className="rounded-lg bg-rose-600/25 border border-rose-500/70 px-2 py-1">
              <div className="flex items-center gap-1 text-[10px] font-black text-rose-300 mb-0.5">
                <AlertTriangle className="w-3 h-3 text-rose-400 animate-pulse shrink-0" />
                <span>התראת צוות — חולה מחוסר הכרה!</span>
              </div>
              <p className="text-[12px] leading-snug font-bold text-rose-100 line-clamp-2">
                {patient.dialogue}
              </p>
            </div>
          ) : (
            <div className="relative rounded-xl rounded-tr-sm bg-slate-900/95 border border-slate-700/80 px-2.5 py-1.5">
              {isDeteriorated && (
                <div className="flex items-center gap-1 text-[10px] font-extrabold text-rose-400 mb-0.5 animate-pulse">
                  <AlertTriangle className="w-3 h-3 shrink-0" />
                  <span>המצב מידרדר! הזדמנות שנייה (חצי תגמול)</span>
                </div>
              )}
              <p className="text-[12px] leading-snug font-medium text-slate-100 line-clamp-2">
                ״{patient.dialogue}״
              </p>
            </div>
          )}
        </div>

        {/* Live Bedside Vitals: HR (with R-wave synced pulsing heart) + SpO2 */}
        <div
          dir="ltr"
          className="shrink-0 flex flex-col justify-center gap-1 bg-[#070c13] border border-slate-800/90 rounded-lg px-2 py-1 min-w-[66px]"
        >
          {/* HR */}
          <div className="flex items-center justify-between gap-1">
            <div className="flex items-center gap-0.5">
              <Heart
                key={heartPulseTick}
                className={`w-3 h-3 ${
                  isArrest
                    ? 'text-rose-500/50'
                    : 'fill-emerald-400 text-emerald-400 animate-heart-thump'
                }`}
              />
              <span className="text-[8px] font-mono-num font-bold text-emerald-500/80">HR</span>
            </div>
            <span
              className={`font-mono-num text-[14px] font-extrabold leading-none ${
                isArrest ? 'text-rose-400 animate-pulse' : 'text-emerald-400'
              }`}
            >
              {hrText}
            </span>
          </div>

          {/* SpO2 */}
          <div className="flex items-center justify-between gap-1 border-t border-slate-800/80 pt-0.5">
            <span className="text-[8px] font-mono-num font-bold text-sky-400/80">SpO₂</span>
            <span
              className={`font-mono-num text-[12px] font-bold leading-none ${
                patient.spo2 < 94 ? 'text-amber-400' : 'text-sky-400'
              }`}
            >
              {spo2Text}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
