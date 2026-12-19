import React from 'react';
import { Flame, Heart, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { getComboTier } from '../engine/scoring';
import { AvatarConfig, AvatarExpression, DifficultyId } from '../types/game';
import { LiveReactionPortrait, MicroReactionBubble } from './LiveReactionPortrait';

interface TopStatusBarProps {
  avatar: AvatarConfig;
  expression: AvatarExpression;
  coffeeActive: boolean;
  excelActive: boolean;
  frostActive: boolean;
  sosActive: boolean;
  littmannEquipped: boolean;
  microBubble: MicroReactionBubble | null;
  wave: number;
  isBossWave?: boolean;
  difficulty: DifficultyId;
  score: number;
  coins: number;
  comboStreak: number;
  hearts: number;
  maxHearts?: number;
  muted: boolean;
  paused?: boolean;
  onToggleMute: () => void;
  onTogglePause?: () => void;
}

export const TopStatusBar: React.FC<TopStatusBarProps> = ({
  avatar,
  expression,
  coffeeActive,
  excelActive,
  frostActive,
  sosActive,
  littmannEquipped,
  microBubble,
  wave,
  isBossWave = false,
  difficulty,
  score,
  coins,
  comboStreak,
  hearts,
  maxHearts = 3,
  muted,
  paused = false,
  onToggleMute,
  onTogglePause,
}) => {
  const tier = getComboTier(comboStreak);
  const heartSlots = Array.from({ length: maxHearts }, (_, i) => i);

  const comboStyle =
    tier.multiplier >= 4
      ? 'bg-gradient-to-l from-rose-500/30 to-amber-500/30 border-amber-400/70 text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.35)]'
      : tier.multiplier >= 3
        ? 'bg-amber-500/20 border-amber-400/60 text-amber-300'
        : tier.multiplier >= 2
          ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300'
          : tier.multiplier > 1
            ? 'bg-sky-500/20 border-sky-400/50 text-sky-300'
            : 'bg-slate-800/80 border-slate-700/70 text-slate-400';

  return (
    <header className="shrink-0 h-[56px] px-2 bg-[#0b111a]/95 border-b border-slate-800/90 flex items-center justify-between gap-1.5 z-40">
      {/* Right side (RTL start): Live Reaction Portrait + Compact 2-Row Metrics */}
      <div className="flex items-center gap-2 min-w-0">
        <LiveReactionPortrait
          avatar={avatar}
          difficulty={difficulty}
          expression={expression}
          coffeeActive={coffeeActive}
          excelActive={excelActive}
          frostActive={frostActive}
          sosActive={sosActive}
          littmannEquipped={littmannEquipped}
          microBubble={microBubble}
        />

        <div className="flex flex-col justify-center gap-1 min-w-0">
          {/* Sub-row 1: Wave / Boss Badge + Combo Pill */}
          <div className="flex items-center gap-1">
            <span
              className={`px-1.5 py-[1px] rounded-md border text-[10px] font-extrabold tracking-tight shrink-0 leading-tight ${
                isBossWave
                  ? 'bg-rose-500/20 border-rose-400/70 text-rose-200 animate-pulse'
                  : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
              }`}
            >
              {isBossWave ? `⚔️ בוס ${wave}` : `גל ${wave}`}
            </span>

            <div
              className={`flex items-center gap-0.5 px-1.5 py-[1px] rounded-full border text-[10px] font-extrabold font-mono-num leading-tight transition-all ${comboStyle}`}
              title={`רצף תשובות נכונות: ${comboStreak}`}
            >
              {tier.multiplier >= 2 && <Flame className="w-2.5 h-2.5 shrink-0" />}
              <span>{tier.label}</span>
            </div>
          </div>

          {/* Sub-row 2: Score + Coins */}
          <div className="flex items-center gap-1">
            <div className="flex items-baseline gap-0.5 bg-slate-900/90 border border-slate-800 rounded-md px-1.5 py-[2px]">
              <span className="font-mono-num text-[11.5px] font-bold text-slate-100 leading-none">
                {score.toLocaleString('en-US')}
              </span>
              <span className="text-[8.5px] text-slate-400 font-medium">נק׳</span>
            </div>

            <div className="flex items-center gap-0.5 bg-amber-950/50 border border-amber-500/35 rounded-md px-1.5 py-[2px]">
              <span className="text-[10px] leading-none" aria-hidden="true">
                🪙
              </span>
              <span className="font-mono-num text-[11.5px] font-bold text-amber-300 leading-none">
                {coins}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Left side (RTL end): 3 or 4 Hearts + Pause + Sound */}
      <div className="flex items-center gap-1.5 shrink-0">
        <div
          className={`flex items-center gap-0.5 transition-all ${
            hearts === 1
              ? 'px-1.5 py-0.5 rounded-full bg-rose-950/85 border border-rose-500/80 shadow-[0_0_10px_rgba(244,63,94,0.45)]'
              : ''
          }`}
          aria-label={`${hearts} מתוך ${maxHearts} לבבות`}
        >
          {heartSlots.map((i) => {
            const alive = i < hearts;
            const isClutchHeart = hearts === 1 && i === 0;
            const isFourthBonus = i === 3 && alive;
            return (
              <Heart
                key={i}
                className={`${maxHearts >= 4 ? 'w-3.5 h-3.5' : 'w-4 h-4'} transition-all duration-300 ${
                  isClutchHeart
                    ? 'fill-rose-500 text-rose-300 animate-clutch-heart'
                    : isFourthBonus
                      ? 'fill-amber-400 text-rose-300 drop-shadow-[0_0_6px_rgba(251,191,36,0.75)]'
                      : alive
                        ? 'fill-rose-500 text-rose-400 drop-shadow-[0_0_5px_rgba(244,63,94,0.55)]'
                        : 'fill-slate-800/80 text-slate-700 scale-90'
                }`}
              />
            );
          })}
        </div>

        {onTogglePause && (
          <button
            type="button"
            onClick={onTogglePause}
            aria-label={paused ? 'המשך משמרת' : 'הפסקה (מסתיר מוניטור)'}
            title="הפסקה (מטשטש ומסתיר מוניטור)"
            className={`w-7 h-7 rounded-lg border flex items-center justify-center transition-colors ${
              paused
                ? 'bg-amber-500 border-amber-300 text-slate-950'
                : 'bg-slate-800/90 border-slate-700/80 text-slate-200 hover:border-amber-400/60'
            }`}
          >
            {paused ? <Play className="w-3.5 h-3.5 fill-slate-950" /> : <Pause className="w-3.5 h-3.5" />}
          </button>
        )}

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'הפעל שמע' : 'השתק שמע'}
          className={`w-7 h-7 rounded-lg border flex items-center justify-center transition-colors ${
            muted
              ? 'bg-slate-900 border-slate-700 text-slate-500'
              : 'bg-slate-800/90 border-slate-700/80 text-emerald-400 hover:border-emerald-500/50'
          }`}
        >
          {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
        </button>
      </div>
    </header>
  );
};
