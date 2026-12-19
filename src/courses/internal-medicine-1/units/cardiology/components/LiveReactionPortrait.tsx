import React from 'react';
import { Snowflake } from 'lucide-react';
import { AvatarConfig, AvatarExpression, DifficultyId } from '../types/game';
import { DifficultyIcon } from './DifficultyIcon';
import { UserAvatar } from './UserAvatar';

export interface MicroReactionBubble {
  id: number;
  text: string;
  tone: 'gold' | 'emerald' | 'rose';
}

interface LiveReactionPortraitProps {
  avatar: AvatarConfig;
  difficulty: DifficultyId;
  expression: AvatarExpression;
  coffeeActive: boolean;
  excelActive: boolean;
  frostActive: boolean;
  sosActive: boolean;
  littmannEquipped: boolean;
  microBubble: MicroReactionBubble | null;
}

/**
 * Compact 46x46 HUD Live Reaction Portrait:
 * - Reflects live ER state (calm / stressed / hyped / oops / happy) with natural blink & breathing
 * - Displays buff auras directly around frame (Coffee steam wisps, Excel energy aura, Frost ice rim)
 * - Subtle frame tremor on active SOS without obstructing any ECG trace pixels
 * - Peak-moment micro-reaction speech pill (1.2s) anchored cleanly below portrait above beds
 */
export const LiveReactionPortrait: React.FC<LiveReactionPortraitProps> = ({
  avatar,
  difficulty,
  expression,
  coffeeActive,
  excelActive,
  frostActive,
  sosActive,
  littmannEquipped,
  microBubble,
}) => {
  const auraClass = frostActive
    ? 'animate-frost-rim'
    : excelActive
      ? 'animate-excel-aura'
      : coffeeActive
        ? 'ring-2 ring-amber-400/85 shadow-[0_0_14px_rgba(251,191,36,0.55)]'
        : sosActive
          ? 'ring-2 ring-rose-500/90 shadow-[0_0_14px_rgba(244,63,94,0.6)] animate-patient-tremor'
          : expression === 'hyped'
            ? 'ring-2 ring-emerald-400/85 shadow-[0_0_12px_rgba(52,211,153,0.45)]'
            : expression === 'oops'
              ? 'ring-2 ring-rose-400/80'
              : 'ring-1 ring-slate-700/90';

  const bubbleToneClass =
    microBubble?.tone === 'gold'
      ? 'bg-gradient-to-l from-amber-950/95 to-slate-900/95 border-amber-400/85 text-amber-200'
      : microBubble?.tone === 'rose'
        ? 'bg-gradient-to-l from-rose-950/95 to-slate-900/95 border-rose-400/85 text-rose-100'
        : 'bg-gradient-to-l from-emerald-950/95 to-slate-900/95 border-emerald-400/85 text-emerald-100';

  return (
    <div className="relative shrink-0">
      {/* Warm rising coffee steam wisps around portrait when Coffee B10/B5 is active */}
      {coffeeActive && (
        <svg
          width="48"
          height="22"
          viewBox="0 0 48 22"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 z-30 overflow-visible"
        >
          <path
            d="M14 19C12 14 16 11 14 6"
            stroke="#fcd34d"
            strokeWidth="1.8"
            strokeLinecap="round"
            className="animate-coffee-steam"
          />
          <path
            d="M24 20C22 14 26 10 24 4"
            stroke="#fde68a"
            strokeWidth="2.1"
            strokeLinecap="round"
            style={{ animationDelay: '0.55s' }}
            className="animate-coffee-steam"
          />
          <path
            d="M34 19C32 14 36 11 34 6"
            stroke="#fbbf24"
            strokeWidth="1.8"
            strokeLinecap="round"
            style={{ animationDelay: '1.1s' }}
            className="animate-coffee-steam"
          />
        </svg>
      )}

      {/* Compact 46x46 Rounded Cel-Shaded Portrait Frame */}
      <div
        className={`relative w-[46px] h-[46px] rounded-[13px] overflow-visible transition-all duration-200 ${auraClass}`}
      >
        <UserAvatar
          config={avatar}
          size={46}
          shape="rounded"
          expression={expression}
          animated
          littmannEquipped={littmannEquipped}
          className="block rounded-[13px]"
        />

        {/* Clinical Freeze Frost Crystal Glint */}
        {frostActive && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-1 -right-1 w-4 h-4 rounded-full bg-sky-950/95 border border-sky-300 text-sky-200 flex items-center justify-center shadow"
          >
            <Snowflake className="w-2.5 h-2.5" />
          </span>
        )}

        {/* Difficulty Tier Mini Badge tucked cleanly on bottom-left corner */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-1 -left-1 rounded-full bg-[#070b10] p-[1.5px] ring-1 ring-slate-700/90 shadow"
        >
          <DifficultyIcon difficulty={difficulty} size={15} />
        </span>
      </div>

      {/* Peak-Moment Micro-Reaction Speech Pill (1.2s — stays in upper HUD strip, NEVER covers ECG!) */}
      {microBubble && (
        <div
          key={microBubble.id}
          className={`pointer-events-none absolute top-[49px] right-0 z-50 whitespace-nowrap px-2.5 py-0.5 rounded-full border text-[10.5px] font-black shadow-xl backdrop-blur-md animate-micro-bubble ${bubbleToneClass}`}
        >
          <span
            aria-hidden="true"
            className="absolute -top-1 right-4 w-2 h-2 rotate-45 bg-inherit border-t border-r border-inherit"
          />
          <span className="relative z-10">{microBubble.text}</span>
        </div>
      )}
    </div>
  );
};
