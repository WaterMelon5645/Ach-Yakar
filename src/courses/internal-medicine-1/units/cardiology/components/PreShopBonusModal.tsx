import React, { useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, GraduationCap, SkipForward, XCircle } from 'lucide-react';
import { PRE_SHOP_BONUS_COINS } from '../engine/scoring';
import { MidtermBonusQuestion } from '../types/game';
import { DrYigalAvatar } from './DrYigalAvatar';

interface PreShopBonusModalProps {
  question: MidtermBonusQuestion;
  coins: number;
  onAnswerResult: (questionId: string, isCorrect: boolean) => void;
  onProceedToShop: () => void;
}

/**
 * Compact Pre-Shop Bonus Quiz shown right before the Carousel Shop opens (beds already frozen!):
 * - Pure bonus (+20 coins on correct) with ZERO penalty on mistake (no heart loss, no combo break).
 * - Always randomly shuffles all 4 options on every presentation.
 * - Includes an instant "דלג לחנות ←" button for players who want straight shop action.
 */
export const PreShopBonusModal: React.FC<PreShopBonusModalProps> = ({
  question,
  coins,
  onAnswerResult,
  onProceedToShop,
}) => {
  const [selectedText, setSelectedText] = useState<string | null>(null);

  const shuffledOptions = useMemo(() => {
    const arr = [question.correctAnswer, ...question.distractors];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }, [question]);

  const answered = selectedText !== null;
  const isCorrect = selectedText === question.correctAnswer;

  const handleSelect = (optText: string) => {
    if (answered) return;
    setSelectedText(optText);
    onAnswerResult(question.id, optText === question.correctAnswer);
  };

  return (
    <section className="flex-1 min-h-0 flex flex-col overflow-hidden bg-gradient-to-b from-[#0d1828] via-[#0a1220] to-[#070b10] px-3 pt-2.5 pb-3">
      {/* Compact Header Strip */}
      <div className="shrink-0 flex items-center justify-between gap-2 pb-2 border-b border-slate-800/90">
        <div className="flex items-center gap-2 min-w-0">
          <DrYigalAvatar
            size={36}
            mood={!answered ? 'confident' : isCorrect ? 'impressed' : 'inspecting'}
            showNameTag={false}
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <GraduationCap className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <h2 className="text-[13px] font-black text-amber-200 truncate">
                שאלת בונוס לפני החנות • +{PRE_SHOP_BONUS_COINS} 🪙
              </h2>
            </div>
            <p className="text-[10px] font-semibold text-slate-400">
              בונוס בלבד — בלי שום ענישה בטעות! (יתרה: {coins} 🪙)
            </p>
          </div>
        </div>

        {!answered && (
          <button
            type="button"
            onClick={onProceedToShop}
            className="shrink-0 px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-[11px] font-bold flex items-center gap-1 active:scale-95 transition-all"
          >
            <span>דלג לחנות</span>
            <SkipForward className="w-3 h-3 rotate-180" />
          </button>
        )}
      </div>

      {/* Scrollable Question + 4 Shuffled Options + Crisp Explanation */}
      <div className="flex-1 min-h-0 overflow-y-auto custom-scroll py-2.5 space-y-2">
        <div className="rounded-2xl bg-slate-900/90 border border-amber-400/35 p-3 shadow-md">
          <p className="text-[13px] font-extrabold text-white leading-snug">{question.question}</p>
        </div>

        <div className="space-y-1.5">
          {shuffledOptions.map((opt, idx) => {
            const isChosen = selectedText === opt;
            const isRightOpt = opt === question.correctAnswer;

            let btnCls =
              'bg-[#111c2d] border-slate-700/90 hover:border-amber-400/60 text-slate-100 active:scale-[0.985]';

            if (answered) {
              if (isRightOpt) {
                btnCls = isCorrect
                  ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                  : 'bg-emerald-500/25 border-emerald-400 text-emerald-100 animate-pharm-correct-flash ring-2 ring-emerald-400/60';
              } else if (isChosen && !isRightOpt) {
                btnCls = 'bg-rose-500/25 border-rose-500 text-rose-100 animate-er-shake';
              } else {
                btnCls = 'bg-slate-900/45 border-slate-800/70 text-slate-500 opacity-55';
              }
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={answered}
                onClick={() => handleSelect(opt)}
                className={`w-full text-right rounded-xl border px-3 py-2 text-[12px] font-bold leading-snug transition-all flex items-center justify-between gap-2 ${btnCls}`}
              >
                <span className="flex-1">{opt}</span>
                {answered && isRightOpt && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                )}
                {answered && isChosen && !isRightOpt && (
                  <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        {/* Post-answer Crisp Clinical Explanation */}
        {answered && (
          <div
            className={`rounded-2xl border p-2.5 space-y-1 animate-medal-pop ${
              isCorrect
                ? 'bg-emerald-950/45 border-emerald-500/60'
                : 'bg-slate-900/95 border-amber-400/50'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={`text-[12px] font-black ${
                  isCorrect ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                {isCorrect
                  ? `מדויק! +${PRE_SHOP_BONUS_COINS} 🪙 נוספו ליתרה שלך!`
                  : 'לא נורא — אפס ענישה, והנה המוקש:'}
              </span>
              {isCorrect && (
                <span className="px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/60 text-amber-200 text-[10.5px] font-mono-num font-black">
                  +{PRE_SHOP_BONUS_COINS} 🪙
                </span>
              )}
            </div>
            <p className="text-[11.5px] text-slate-200 font-medium leading-relaxed">
              {question.explanation}
            </p>
          </div>
        )}
      </div>

      {/* Bottom CTA once answered */}
      {answered && (
        <div className="shrink-0 pt-2 border-t border-slate-800/80">
          <button
            type="button"
            onClick={onProceedToShop}
            className="w-full py-2.5 rounded-2xl bg-gradient-to-l from-amber-500 to-emerald-500 text-slate-950 font-black text-[14.5px] flex items-center justify-center gap-1.5 shadow-lg active:scale-[0.98] transition-transform"
          >
            <span>המשך לחנות</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>
      )}
    </section>
  );
};
