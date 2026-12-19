import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ChevronLeft,
  Layers,
  Lock,
  Palette,
  Pill,
  Play,
  Timer,
  Trophy,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { countTotalMedalTiers, getMaxMedalTiers } from '../../core/data/medalsRegistry';
import { UserAvatar } from '../../core/components/UserAvatar';
import type { AchYakarProfile, DifficultyId, MonitorTheme } from '../../core/types/platform';
import { DIFFICULTY_LIST } from './units/cardiology/data/difficulties';
import { PatientEcgStream } from './units/cardiology/engine/ecgGenerator';
import { DifficultyIcon } from './units/cardiology/components/DifficultyIcon';

interface InternalMedLobbyProps {
  profile: AchYakarProfile;
  difficulty: DifficultyId;
  muted: boolean;
  monitorTheme: MonitorTheme;
  onSelectDifficulty: (difficulty: DifficultyId) => void;
  onToggleMonitorTheme: () => void;
  onToggleMute: () => void;
  onUnlockAudio: () => void;
  onOpenProfile: () => void;
  onOpenLeaderboard: () => void;
  onBackToHub: () => void;
  onStartShift: (chosenDifficulty: DifficultyId) => void;
  onStartBlitz: () => void;
  onOpenPractice: () => void;
  onOpenPharmacology: () => void;
  onOpenFlashcards: () => void;
}

export const InternalMedLobby: React.FC<InternalMedLobbyProps> = ({
  profile,
  difficulty,
  muted,
  monitorTheme,
  onSelectDifficulty,
  onToggleMonitorTheme,
  onToggleMute,
  onUnlockAudio,
  onOpenProfile,
  onOpenLeaderboard,
  onBackToHub,
  onStartShift,
  onStartBlitz,
  onOpenPractice,
  onOpenPharmacology,
  onOpenFlashcards,
}) => {
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [difficultyModalOpen, setDifficultyModalOpen] = useState(false);

  const isPink = monitorTheme === 'pink';
  const courseMedals = countTotalMedalTiers(profile, 'internal_med_1');
  const courseMaxMedals = getMaxMedalTiers('internal_med_1');
  const bestScore = profile.cardiology.bestOverallScore;

  useEffect(() => {
    const canvas = bgCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const stream = new PatientEcgStream('NSR', 75, 4242);
    let simT = 0;
    let lastTs = performance.now();
    let rafId = 0;

    const render = (ts: number) => {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      simT += dt;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || 390;
      const h = canvas.clientHeight || 844;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      const box = 22;
      ctx.strokeStyle = isPink ? 'rgba(244, 63, 94, 0.08)' : 'rgba(34, 197, 94, 0.06)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x <= w; x += box) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      for (let y = 0; y <= h; y += box) {
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();

      const baseY = h * 0.25;
      const winSec = 4.5;
      const traceW = w - 12;
      const samples = 220;

      const grad = ctx.createLinearGradient(0, 0, traceW, 0);
      if (isPink) {
        grad.addColorStop(0, 'rgba(244,63,94,0.06)');
        grad.addColorStop(0.25, 'rgba(251,113,133,0.42)');
        grad.addColorStop(0.92, 'rgba(253,164,175,0.85)');
        grad.addColorStop(1, 'rgba(255,228,230,1)');
      } else {
        grad.addColorStop(0, 'rgba(34,197,94,0.04)');
        grad.addColorStop(0.25, 'rgba(34,197,94,0.3)');
        grad.addColorStop(0.92, 'rgba(34,197,94,0.82)');
        grad.addColorStop(1, 'rgba(134,239,172,1)');
      }

      ctx.strokeStyle = grad;
      ctx.lineWidth = 2.2;
      ctx.shadowColor = isPink ? '#fb7185' : '#22c55e';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      let headX = traceW;
      let headY = baseY;
      for (let i = 0; i <= samples; i++) {
        const frac = i / samples;
        const t = simT - (1 - frac) * winSec;
        const mv = stream.sample(t);
        const x = frac * traceW;
        const y = baseY - mv * 54;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
        if (i === samples) {
          headX = x;
          headY = y;
        }
      }
      ctx.stroke();

      ctx.shadowBlur = 0;
      const dot = ctx.createRadialGradient(headX, headY, 1, headX, headY, 12);
      dot.addColorStop(0, isPink ? 'rgba(255,241,242,1)' : 'rgba(236,253,245,1)');
      dot.addColorStop(0.4, isPink ? 'rgba(251,113,133,0.75)' : 'rgba(74,222,128,0.75)');
      dot.addColorStop(1, 'rgba(34,197,94,0)');
      ctx.fillStyle = dot;
      ctx.beginPath();
      ctx.arc(headX, headY, 12, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [isPink]);

  const handleChooseDifficulty = (id: DifficultyId) => {
    onSelectDifficulty(id);
    setDifficultyModalOpen(false);
    onStartShift(id);
  };

  return (
    <main
      onPointerDown={onUnlockAudio}
      className="relative flex-1 min-h-0 flex flex-col justify-between overflow-hidden bg-[#070b10] px-3.5 pt-3 pb-3"
    >
      {/* Live Animated ECG Background */}
      <canvas
        ref={bgCanvasRef}
        className="pointer-events-none absolute inset-0 w-full h-full opacity-80"
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 22%, rgba(16,185,129,0.09) 0%, rgba(7,11,16,0.76) 54%, rgba(7,11,16,0.97) 100%)',
        }}
      />

      {/* Top Bar: Back to Hub + Profile + Theme + Mute */}
      <header className="relative z-10 shrink-0 flex items-center justify-between gap-1.5">
        <button
          type="button"
          onClick={onBackToHub}
          className="px-2.5 py-1.5 rounded-xl bg-slate-900/95 hover:bg-slate-800 border border-slate-700/90 text-slate-200 text-[11.5px] font-black flex items-center gap-1 active:scale-95 transition-all"
        >
          <ArrowRight className="w-3.5 h-3.5 text-amber-300" />
          <span>אח יקר</span>
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenProfile}
            className="inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-full bg-slate-900/95 border border-emerald-500/40 text-slate-100 text-[10px] font-extrabold active:scale-95"
          >
            <UserAvatar config={profile.avatar} size={22} />
            <span className="font-mono-num text-amber-300">🪙{profile.bankCoins}</span>
          </button>

          <button
            type="button"
            onClick={onToggleMonitorTheme}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-full border text-[10px] font-bold transition-all active:scale-95 ${
              isPink
                ? 'bg-rose-100/95 border-rose-400 text-rose-950'
                : 'bg-emerald-950/70 border-emerald-500/40 text-emerald-300'
            }`}
          >
            <Palette className="w-3 h-3" />
            <span>{isPink ? 'ורוד' : 'כהה'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onUnlockAudio();
              onToggleMute();
            }}
            aria-label={muted ? 'הפעל סאונד' : 'השתק סאונד'}
            className={`w-8 h-8 rounded-full border flex items-center justify-center transition-all ${
              muted
                ? 'bg-slate-900/90 border-slate-700 text-slate-500'
                : 'bg-emerald-950/75 border-emerald-500/50 text-emerald-300'
            }`}
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </header>

      {/* Course Header + Active Unit 1 Badge */}
      <section className="relative z-10 flex flex-col items-center text-center my-auto py-1">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 text-[10.5px] font-black mb-2">
          <span>🫀 סיעוד המבוגר הפנימי</span>
        </span>

        <h1 className="text-[32px] font-black tracking-tight leading-none bg-gradient-to-b from-white via-emerald-100 to-emerald-400 bg-clip-text text-transparent">
          קרדיולוגיה ואק״ג
        </h1>
        <p className="text-[12px] text-slate-300 max-w-[310px] leading-relaxed mt-2 font-medium">
          זיהוי 17 מקצבים קליניים בזמן אמת + 39 תרחישי תרופות קרדיולוגיות וכרטיסיות 3D
        </p>

        <div className="flex flex-wrap items-center justify-center gap-2 mt-3">
          {bestScore > 0 && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-950/55 border border-amber-500/40 text-amber-200 text-[11px] font-bold">
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              <span>שיא:</span>
              <span className="font-mono-num font-black text-amber-300">
                {bestScore.toLocaleString('en-US')}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={onOpenProfile}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900/90 border border-slate-700/80 text-slate-200 text-[11px] font-bold"
          >
            <span>🏅 מדליות היחידה:</span>
            <span className="font-mono-num font-black text-emerald-300">
              {courseMedals}/{courseMaxMedals}
            </span>
          </button>
        </div>

        {/* Modular System Units Strip (future expansion preview) */}
        <div className="mt-4 w-full rounded-2xl bg-slate-900/70 border border-slate-800/90 px-3 py-2 flex items-center justify-between gap-2 text-right">
          <div className="min-w-0">
            <div className="text-[10px] font-black text-slate-400">יחידות הקורס:</div>
            <div className="flex items-center gap-1.5 mt-1 flex-wrap">
              <span className="px-2 py-0.5 rounded-lg bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-[10px] font-black">
                קרדיולוגיה ✓
              </span>
              <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-lg bg-slate-950/80 border border-slate-800 text-slate-500 text-[10px] font-bold">
                <Lock className="w-2.5 h-2.5" />
                יחידות פנימית נוספות (בהמשך)
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Action CTAs for Unit 1: Cardiology */}
      <div className="relative z-10 shrink-0 flex flex-col gap-2">
        <button
          type="button"
          onClick={() => {
            onUnlockAudio();
            setDifficultyModalOpen(true);
          }}
          className="w-full py-3.5 rounded-2xl bg-gradient-to-l from-emerald-500 via-green-500 to-emerald-400 text-slate-950 font-black text-[16.5px] flex items-center justify-center gap-2 shadow-[0_6px_26px_rgba(34,197,94,0.42)] active:scale-[0.98] transition-all"
        >
          <Zap className="w-5 h-5 fill-slate-950" />
          <span>התחל משמרת אק״ג</span>
          <Play className="w-4 h-4 fill-slate-950" />
        </button>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onOpenPractice}
            className="py-3 rounded-2xl bg-sky-950/75 hover:bg-sky-900/80 border border-sky-500/50 text-sky-100 font-extrabold text-[13px] flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all"
          >
            <BookOpen className="w-4 h-4 text-sky-400 shrink-0" />
            <span>אימון אק״ג</span>
          </button>

          <button
            type="button"
            onClick={onOpenPharmacology}
            className="py-3 rounded-2xl bg-violet-950/75 hover:bg-violet-900/80 border border-violet-400/55 text-violet-100 font-extrabold text-[13px] flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all"
          >
            <Pill className="w-4 h-4 text-violet-300 shrink-0" />
            <span>תרופות קרדיו</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onOpenFlashcards}
            className="py-2.5 rounded-xl bg-teal-950/75 hover:bg-teal-900/80 border border-cyan-500/45 text-cyan-100 font-extrabold text-[13px] flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all"
          >
            <Layers className="w-4 h-4 text-cyan-300 shrink-0" />
            <span>כרטיסיות 3D</span>
          </button>

          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="py-2.5 rounded-xl bg-slate-900/90 hover:bg-slate-800/90 border border-amber-500/40 text-slate-100 font-extrabold text-[13px] flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all"
          >
            <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
            <span>פודיום פנימית</span>
          </button>
        </div>
      </div>

      {/* Difficulty & Blitz 60s Selection Modal */}
      {difficultyModalOpen && (
        <div
          onClick={() => setDifficultyModalOpen(false)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3.5"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[375px] max-h-[90dvh] rounded-3xl bg-[#0d1624] border border-slate-700/90 shadow-2xl overflow-y-auto custom-scroll animate-medal-pop"
          >
            <div className="px-4 py-2.5 bg-gradient-to-l from-emerald-950/60 via-[#101c2d] to-slate-950 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h2 className="text-[15.5px] font-black text-white leading-tight">
                  בחר משמרת במיון
                </h2>
                <p className="text-[10.5px] text-slate-400 mt-0.5">
                  3 לבבות שווים לכולם · משמרת אינסופית או בזק 60 שנ׳
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDifficultyModalOpen(false)}
                aria-label="סגור בחירת קושי"
                className="w-8 h-8 rounded-xl bg-slate-800/85 border border-slate-700 flex items-center justify-center text-slate-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-2.5 space-y-2">
              {DIFFICULTY_LIST.map((item) => {
                const isLastSelected = difficulty === item.id;
                const isYigal = item.id === 'yigal';

                const cardTone = isYigal
                  ? 'border-amber-400/70 bg-gradient-to-l from-amber-950/55 via-[#131a29] to-[#0d1522] hover:border-amber-300'
                  : item.id === 'advanced'
                    ? 'border-emerald-400/65 bg-gradient-to-l from-emerald-950/50 via-[#111c2b] to-[#0d1522] hover:border-emerald-300'
                    : 'border-sky-400/65 bg-gradient-to-l from-sky-950/50 via-[#111c2b] to-[#0d1522] hover:border-sky-300';

                const badgeTone = isYigal
                  ? 'bg-amber-500/20 text-amber-300 border-amber-400/40'
                  : item.id === 'advanced'
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                    : 'bg-sky-500/20 text-sky-300 border-sky-400/40';

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleChooseDifficulty(item.id)}
                    className={`w-full rounded-2xl border-2 p-2.5 text-right flex items-center gap-2.5 transition-all active:scale-[0.98] ${cardTone} ${
                      isLastSelected ? 'ring-2 ring-white/20' : ''
                    }`}
                  >
                    <div className="shrink-0">
                      <DifficultyIcon difficulty={item.id} size={42} />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[14.5px] font-black text-white">{item.label}</span>
                        <span
                          dir="ltr"
                          className={`font-mono-num text-[10px] font-black px-2 py-0.5 rounded-full border ${badgeTone}`}
                        >
                          {item.multiplierLabel} נק׳
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 font-medium leading-snug mt-0.5">
                        {item.description}
                      </p>
                      <div className="mt-0.5 text-[10px] font-bold text-slate-400">
                        ❤️ 3 לבבות למשמרת (תחרות הוגנת)
                      </div>
                    </div>

                    <ChevronLeft className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>
                );
              })}

              <div className="flex items-center gap-2 pt-1">
                <div className="flex-1 h-px bg-slate-800" />
                <span className="text-[10px] font-bold text-slate-400">או להפסקה קצרה</span>
                <div className="flex-1 h-px bg-slate-800" />
              </div>

              <button
                type="button"
                onClick={() => {
                  setDifficultyModalOpen(false);
                  onStartBlitz();
                }}
                className="w-full rounded-2xl border-2 border-cyan-400/75 bg-gradient-to-l from-cyan-950/70 via-[#102033] to-[#0c1626] hover:border-cyan-300 p-2.5 text-right flex items-center gap-2.5 transition-all active:scale-[0.98]"
              >
                <div className="w-[42px] h-[42px] rounded-2xl bg-cyan-500/20 border border-cyan-400/60 flex items-center justify-center shrink-0 text-cyan-300">
                  <Timer className="w-6 h-6" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[14.5px] font-black text-white">⚡ בזק 60 שניות</span>
                    <span className="text-[9.5px] font-black px-2 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-400/45 text-cyan-200">
                      סבב מהיר
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 font-medium leading-snug mt-0.5">
                    מיטה אחת, דקה אחת — כמה מקצבים תספיק? (טעות מורידה 3 שנ׳)
                  </p>
                  {profile.cardiology.blitzBestScore > 0 && (
                    <div className="mt-0.5 text-[10px] font-extrabold text-amber-300 font-mono-num">
                      🏆 שיא אישי:{' '}
                      {profile.cardiology.blitzBestScore.toLocaleString('en-US')} נק׳ (
                      {profile.cardiology.blitzBestCleared} מקצבים)
                    </div>
                  )}
                </div>

                <ChevronLeft className="w-4 h-4 text-cyan-300 shrink-0" />
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
