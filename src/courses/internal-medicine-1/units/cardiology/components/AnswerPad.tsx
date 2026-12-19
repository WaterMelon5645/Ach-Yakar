import React from 'react';
import { RHYTHMS } from '../data/rhythms';
import { PatientInstance, RhythmId } from '../types/game';

interface AnswerPadProps {
  patient: PatientInstance | null;
  highlightedCorrectId: RhythmId | null;
  locked: boolean;
  onSelectAnswer: (rhythmId: RhythmId) => void;
}

export const AnswerPad: React.FC<AnswerPadProps> = ({
  patient,
  highlightedCorrectId,
  locked,
  onSelectAnswer,
}) => {
  if (!patient) {
    return (
      <section className="shrink-0 px-2 pb-2.5 pt-0.5 grid grid-cols-2 gap-2">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="h-[58px] rounded-xl bg-slate-900/50 border border-slate-800/70"
          />
        ))}
      </section>
    );
  }

  return (
    <section aria-label="בחירת אבחנה" className="shrink-0 px-2 pb-2.5 pt-0.5 grid grid-cols-2 gap-2">
      {patient.options.map((rhythmId, index) => {
        const def = RHYTHMS[rhythmId];
        const isEliminated = patient.eliminatedOptions.includes(rhythmId);
        const isWrongTapped = patient.wrongTappedOptions.includes(rhythmId);
        const isHighlightedCorrect = highlightedCorrectId === rhythmId;
        const disabled = locked || isEliminated || isWrongTapped;

        let styleClass =
          'bg-gradient-to-b from-[#162133] to-[#0f1726] border-slate-700/90 text-slate-100 hover:border-emerald-400/60 active:scale-[0.97] active:bg-slate-800 shadow-[0_3px_0_rgba(2,6,23,0.9)]';

        if (isHighlightedCorrect) {
          styleClass =
            'bg-emerald-500/35 border-emerald-400 text-white shadow-[0_0_20px_rgba(34,197,94,0.65)] scale-[1.02] ring-2 ring-emerald-300/70';
        } else if (isWrongTapped) {
          styleClass =
            'bg-rose-950/55 border-rose-500/70 text-rose-300/60 line-through opacity-75 cursor-not-allowed';
        } else if (isEliminated) {
          styleClass =
            'bg-slate-950/60 border-slate-800/70 text-slate-600 line-through opacity-40 cursor-not-allowed';
        }

        return (
          <button
            key={rhythmId}
            type="button"
            disabled={disabled}
            onClick={() => onSelectAnswer(rhythmId)}
            className={`relative min-h-[58px] px-2.5 py-1.5 rounded-xl border-2 flex flex-col items-center justify-center text-center transition-all duration-150 ${styleClass}`}
          >
            {/* Subtle desktop-only keyboard shortcut hint (1-4) */}
            <span
              aria-hidden="true"
              className="hidden [@media(hover:hover)]:inline-flex absolute top-1 left-1.5 font-mono-num text-[9px] font-bold text-slate-500/80"
            >
              {index + 1}
            </span>
            <span className="text-[12.5px] leading-tight font-extrabold tracking-tight line-clamp-1">
              {def.hebrewName}
            </span>
            <span
              dir="ltr"
              className={`font-mono-num text-[10px] font-semibold mt-0.5 leading-none ${
                isHighlightedCorrect
                  ? 'text-emerald-100'
                  : isWrongTapped
                    ? 'text-rose-400/60'
                    : isEliminated
                      ? 'text-slate-600'
                      : 'text-emerald-400/85'
              }`}
            >
              {def.englishName}
            </span>
          </button>
        );
      })}
    </section>
  );
};
