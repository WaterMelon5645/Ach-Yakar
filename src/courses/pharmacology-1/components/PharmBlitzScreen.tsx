import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Coins, Flame, RotateCcw, Sparkles, Timer, Zap } from 'lucide-react';
import { hapticsEngine } from '../../../core/engine/haptics';
import { soundEngine } from '../../../core/engine/sound';
import { recordPharm1BlitzResult } from '../../../core/services/playerProfile';
import type { AchYakarProfile } from '../../../core/types/platform';
import { MED_ROOM_BLITZ_CASES } from '../data/medRoomCases';
import { PHARM_UNIT_BY_ID } from '../data/units';
import type { MedRoomCase, MedRoomChoice } from '../types';

interface PharmBlitzScreenProps {
  onProfileUpdated: (profile: AchYakarProfile) => void;
  onExit: () => void;
}

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const PharmBlitzScreen: React.FC<PharmBlitzScreenProps> = ({
  onProfileUpdated,
  onExit,
}) => {
  const [queue, setQueue] = useState<MedRoomCase[]>(() => shuffleArray(MED_ROOM_BLITZ_CASES));
  const [index, setIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [score, setScore] = useState(0);
  const [cleared, setCleared] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [feedback, setFeedback] = useState<{
    correct: boolean;
    selectedId: string;
    note: string;
  } | null>(null);
  const [finished, setFinished] = useState(false);
  const [resultMeta, setResultMeta] = useState<{ isNewBest: boolean; bankBonus: number } | null>(
    null
  );

  const savedRef = useRef(false);
  const advanceTimerRef = useRef<number | null>(null);
  const indexRef = useRef(0);
  const queueLenRef = useRef(MED_ROOM_BLITZ_CASES.length);

  const currentCase = queue[index % queue.length];
  const shuffledChoices = useMemo<MedRoomChoice[]>(() => {
    if (!currentCase?.choices) return [];
    return shuffleArray([...currentCase.choices]);
  }, [currentCase]);

  const finishRun = useCallback(
    (finalScore: number, finalCleared: number) => {
      if (savedRef.current) return;
      savedRef.current = true;
      if (advanceTimerRef.current !== null) {
        window.clearTimeout(advanceTimerRef.current);
        advanceTimerRef.current = null;
      }
      setFinished(true);
      soundEngine.playCleanWaveFanfare();
      const res = recordPharm1BlitzResult(finalScore, finalCleared);
      onProfileUpdated(res.profile);
      setResultMeta({ isNewBest: res.isNewBest, bankBonus: res.bankBonus });
    },
    [onProfileUpdated]
  );

  useEffect(() => {
    if (finished) return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [finished]);

  useEffect(() => {
    if (timeLeft === 0 && !finished) {
      finishRun(score, cleared);
    }
  }, [timeLeft, finished, finishRun, score, cleared]);

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current !== null) window.clearTimeout(advanceTimerRef.current);
    };
  }, []);

  const handleSelectChoice = (choiceId: string) => {
    if (finished || feedback || !currentCase) return;
    const isCorrect = choiceId === currentCase.correctChoiceId;

    if (isCorrect) {
      const nextStreak = streak + 1;
      const gained = 100 + Math.min(nextStreak, 10) * 15;
      setScore((s) => s + gained);
      setCleared((c) => c + 1);
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      soundEngine.playSuccess(nextStreak, currentCase.kind === 'antidote_sos');
      hapticsEngine.vibrateSuccess();
      setFeedback({ correct: true, selectedId: choiceId, note: currentCase.shortTakeaway });
    } else {
      setStreak(0);
      setTimeLeft((t) => Math.max(0, t - 3));
      soundEngine.playError(false);
      hapticsEngine.vibrateError(false);
      setFeedback({ correct: false, selectedId: choiceId, note: currentCase.shortTakeaway });
    }

    advanceTimerRef.current = window.setTimeout(() => {
      advanceTimerRef.current = null;
      if (savedRef.current) return;
      setFeedback(null);
      const next = indexRef.current + 1;
      if (next >= queueLenRef.current) {
        const fresh = shuffleArray(MED_ROOM_BLITZ_CASES);
        queueLenRef.current = fresh.length;
        indexRef.current = 0;
        setQueue(fresh);
        setIndex(0);
      } else {
        indexRef.current = next;
        setIndex(next);
      }
    }, isCorrect ? 520 : 1150);
  };

  const handleRestart = () => {
    if (advanceTimerRef.current !== null) window.clearTimeout(advanceTimerRef.current);
    advanceTimerRef.current = null;
    savedRef.current = false;
    const fresh = shuffleArray(MED_ROOM_BLITZ_CASES);
    queueLenRef.current = fresh.length;
    indexRef.current = 0;
    setQueue(fresh);
    setIndex(0);
    setTimeLeft(60);
    setScore(0);
    setCleared(0);
    setStreak(0);
    setBestStreak(0);
    setFeedback(null);
    setFinished(false);
    setResultMeta(null);
  };

  if (finished) {
    return (
      <main className="flex-1 min-h-0 flex flex-col bg-gradient-to-b from-[#1e1435] via-[#131029] to-[#0c0d1f] text-slate-100 p-4 overflow-y-auto no-scrollbar">
        <div className="my-auto space-y-4">
          <div className="rounded-[26px] border border-amber-400/45 bg-gradient-to-br from-[#2a1d4d] via-[#1d163b] to-[#13112a] p-5 text-center space-y-3 shadow-2xl">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-amber-300 to-orange-500 flex items-center justify-center shadow-lg">
              <Zap className="w-8 h-8 fill-slate-950 text-slate-950" />
            </div>
            <div>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-[10px] font-black text-amber-200">
                <Sparkles className="w-3 h-3" />
                <span>{resultMeta?.isNewBest ? 'שיא בזק חדש!' : 'סיום בזק 60 שניות'}</span>
              </span>
              <h2 className="text-[24px] font-black text-white mt-1.5 font-mono-num">
                {score.toLocaleString('en-US')} נק׳
              </h2>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2">
              <div className="rounded-xl bg-white/[0.06] border border-white/10 p-2.5">
                <div className="font-mono-num text-[17px] font-black text-emerald-300">
                  {cleared}
                </div>
                <div className="text-[10px] font-bold text-slate-300">מקרים נכונים</div>
              </div>
              <div className="rounded-xl bg-white/[0.06] border border-white/10 p-2.5">
                <div className="font-mono-num text-[17px] font-black text-amber-300">
                  {bestStreak}
                </div>
                <div className="text-[10px] font-bold text-slate-300">רצף שיא</div>
              </div>
              <div className="rounded-xl bg-amber-400/12 border border-amber-300/30 p-2.5">
                <div className="font-mono-num text-[17px] font-black text-amber-200 flex items-center justify-center gap-1">
                  <Coins className="w-3.5 h-3.5" />+{resultMeta?.bankBonus ?? 0}
                </div>
                <div className="text-[10px] font-bold text-amber-100/80">לקופת הדמות</div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleRestart}
              className="py-3 rounded-2xl bg-gradient-to-l from-amber-400 to-orange-400 text-slate-950 font-black text-[13.5px] flex items-center justify-center gap-1.5 shadow-lg active:scale-95 transition-all"
            >
              <RotateCcw className="w-4 h-4" />
              <span>סיבוב בזק נוסף</span>
            </button>
            <button
              type="button"
              onClick={onExit}
              className="py-3 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-black text-[13.5px] active:scale-95 transition-all"
            >
              חזרה ללובי
            </button>
          </div>
        </div>
      </main>
    );
  }

  const unit = PHARM_UNIT_BY_ID[currentCase.unitId];
  const timerPct = Math.max(0, Math.min(100, (timeLeft / 60) * 100));

  return (
    <main className="flex-1 min-h-0 flex flex-col bg-gradient-to-b from-[#1d1436] via-[#131129] to-[#0b0d1e] text-slate-100 overflow-hidden">
      {/* Top Blitz HUD */}
      <header className="shrink-0 px-4 pt-3 pb-2 space-y-2 border-b border-white/[0.08] bg-[#14102b]/80">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1 px-2.5 h-8 rounded-full bg-white/[0.08] border border-white/15 text-[11px] font-extrabold text-slate-200 active:scale-95"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>יציאה</span>
          </button>

          <div
            className={`inline-flex items-center gap-1.5 px-3 h-8 rounded-full border font-mono-num text-[14px] font-black ${
              timeLeft <= 10
                ? 'bg-rose-500/25 border-rose-400 text-rose-200 animate-pulse'
                : 'bg-amber-400/20 border-amber-300/45 text-amber-200'
            }`}
          >
            <Timer className="w-4 h-4" />
            <span>{timeLeft}s</span>
          </div>

          <div className="flex items-center gap-2">
            {streak >= 2 && (
              <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-orange-500/25 border border-orange-400/50 text-[11px] font-black text-orange-200">
                <Flame className="w-3 h-3" />
                {streak}
              </span>
            )}
            <span className="font-mono-num text-[14px] font-black text-white">
              {score.toLocaleString('en-US')}
            </span>
          </div>
        </div>

        {/* Smooth Time Progress Hairline */}
        <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
          <div
            className={`h-full transition-all duration-500 ${
              timeLeft <= 10
                ? 'bg-gradient-to-l from-rose-500 to-red-400'
                : 'bg-gradient-to-l from-amber-400 via-orange-400 to-violet-400'
            }`}
            style={{ width: `${timerPct}%` }}
          />
        </div>
      </header>

      {/* Main Rapid-Fire Card */}
      <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 py-3 flex flex-col gap-3">
        <div className="rounded-[22px] border border-violet-300/30 bg-[#1c163a]/90 p-3.5 space-y-2 shadow-lg">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200">
              ⚡ {currentCase.badgeText}
            </span>
            <span className="text-[10px] font-bold text-violet-200/80">
              {unit.emoji} {unit.shortTitle}
            </span>
          </div>
          <h2 className="text-[14.5px] font-black text-white leading-snug">
            {currentCase.headline}
          </h2>
          {currentCase.subline && (
            <p className="text-[11.5px] font-semibold text-violet-200/85 leading-snug">
              {currentCase.subline}
            </p>
          )}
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
        </div>

        {/* 4 Tactile Choices */}
        <div className="space-y-2">
          {shuffledChoices.map((ch) => {
            const isSelected = feedback?.selectedId === ch.id;
            const isCorrectChoice = ch.id === currentCase.correctChoiceId;
            let btnStyle =
              'bg-white/[0.06] hover:bg-white/[0.11] border-white/[0.14] text-white';
            if (feedback) {
              if (isCorrectChoice) {
                btnStyle = 'bg-emerald-500/25 border-emerald-400 text-emerald-100';
              } else if (isSelected && !feedback.correct) {
                btnStyle = 'bg-rose-500/25 border-rose-400 text-rose-100';
              } else {
                btnStyle = 'bg-white/[0.03] border-white/[0.06] text-slate-400 opacity-60';
              }
            }
            return (
              <button
                key={ch.id}
                type="button"
                disabled={Boolean(feedback)}
                onClick={() => handleSelectChoice(ch.id)}
                className={`w-full rounded-2xl border p-3 text-right transition-all active:scale-[0.98] ${btnStyle}`}
              >
                <div className="text-[13px] font-black leading-snug">{ch.title}</div>
                {Boolean(feedback) && ch.subtitle && (
                  <div className="text-[10.5px] font-semibold opacity-80 mt-0.5 leading-snug">
                    {ch.subtitle}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Instant Micro-Feedback Pill */}
        {feedback && (
          <div
            className={`rounded-2xl border px-3 py-2 text-[11.5px] font-extrabold ${
              feedback.correct
                ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-100'
                : 'bg-rose-500/20 border-rose-400/50 text-rose-100'
            }`}
          >
            {feedback.correct ? '✅ מדויק! ' : '⏱️ -3 שנ׳ · '}
            {feedback.note}
          </div>
        )}
      </div>
    </main>
  );
};
