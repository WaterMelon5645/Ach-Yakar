import React, { useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, Sparkles, XCircle } from 'lucide-react';
import { PharmQuestion } from '../types/game';
import { DrYigalAvatar } from './DrYigalAvatar';

interface BossFlashPharmModalProps {
  question: PharmQuestion;
  rhythmLabel: string;
  onComplete: (isCorrect: boolean) => void;
}

/**
 * Flash Pharmacology Follow-Up Quiz for "🕶️ ביקור בוקר של ד״ר יגאל" Boss:
 * Triggers right after correctly diagnosing the Boss ECG!
 * Correct answer awards a massive Boss score & coin multiplier; wrong answer deals 0 heart loss
 * while teaching the exact drug-of-choice rationale.
 */
export const BossFlashPharmModal: React.FC<BossFlashPharmModalProps> = ({
  question,
  rhythmLabel,
  onComplete,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const shuffledOptions = useMemo(() => {
    const arr = [...question.options];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }, [question]);

  const answered = selectedId !== null;
  const isCorrect = selectedId === question.correctOptionId;

  return (
    <div className="fixed inset-0 z-[60] bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-3">
      <div className="w-full max-w-[385px] max-h-[90dvh] rounded-3xl bg-[#0e1726] border-2 border-amber-400/80 shadow-[0_0_36px_rgba(251,191,36,0.3)] flex flex-col overflow-hidden animate-medal-pop">
        {/* Header */}
        <div className="shrink-0 px-3.5 py-2.5 bg-gradient-to-l from-amber-950/70 via-[#121d30] to-slate-950 border-b border-slate-800 flex items-center gap-2.5">
          <DrYigalAvatar
            size={46}
            mood={!answered ? 'inspecting' : isCorrect ? 'impressed' : 'confident'}
            showNameTag={false}
          />
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-200 text-[10px] font-black">
              <Sparkles className="w-3 h-3" />
              <span>בוס • שאלת בזק של ד״ר יגאל!</span>
            </div>
            <div className="text-[12.5px] font-black text-white mt-0.5 truncate">
              אבחנת נכון {rhythmLabel} — מה הטיפול?
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto custom-scroll p-3 space-y-2.5">
          <div className="rounded-2xl bg-slate-900/90 border border-slate-700/80 p-3">
            <p className="text-[12.5px] font-bold text-white leading-relaxed">{question.vignette}</p>
          </div>

          <div className="space-y-1.5">
            {shuffledOptions.map((opt) => {
              const isChosen = selectedId === opt.id;
              const isRight = opt.id === question.correctOptionId;

              let cls =
                'bg-[#111c2d] border-slate-700/90 hover:border-amber-400/70 text-white active:scale-[0.985]';
              if (answered) {
                if (isRight) {
                  cls = 'bg-emerald-500/25 border-emerald-400 text-emerald-100';
                } else if (isChosen && !isRight) {
                  cls = 'bg-rose-500/25 border-rose-500 text-rose-100 animate-er-shake';
                } else {
                  cls = 'bg-slate-900/50 border-slate-800 text-slate-500 opacity-55';
                }
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={answered}
                  onClick={() => setSelectedId(opt.id)}
                  className={`w-full text-right rounded-xl border px-3 py-2 transition-all flex items-center justify-between gap-2 ${cls}`}
                >
                  <div className="min-w-0">
                    <div className="text-[12.5px] font-black leading-snug">{opt.title}</div>
                    <div className="text-[10.5px] opacity-80 leading-snug">{opt.subtitle}</div>
                  </div>
                  {answered && isRight && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  )}
                  {answered && isChosen && !isRight && (
                    <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {answered && (
            <div
              className={`rounded-2xl border p-2.5 text-[11.5px] leading-relaxed ${
                isCorrect
                  ? 'bg-emerald-950/45 border-emerald-400/60 text-emerald-100'
                  : 'bg-slate-900/95 border-amber-400/50 text-slate-200'
              }`}
            >
              <div className="font-black mb-0.5 text-[12px]">
                {isCorrect
                  ? '🔥 ד״ר יגאל מריע! בונוס מכפיל כפול על הבוס!'
                  : 'לא נורא (אפס איבוד לב) — העיקר שזכרת את העיקרון:'}
              </div>
              <p>{question.shortSummary}</p>
            </div>
          )}
        </div>

        {answered && (
          <div className="shrink-0 p-3 border-t border-slate-800 bg-slate-950/90">
            <button
              type="button"
              onClick={() => onComplete(isCorrect)}
              className="w-full py-2.5 rounded-2xl bg-gradient-to-l from-amber-400 to-emerald-400 text-slate-950 font-black text-sm flex items-center justify-center gap-1.5 shadow-lg active:scale-95"
            >
              <span>המשך</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
