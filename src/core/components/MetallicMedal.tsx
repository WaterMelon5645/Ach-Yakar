import React, { useId } from 'react';
import { Sparkles } from 'lucide-react';
import { TIER_LABELS_HE } from '../data/medalsRegistry';
import type { MedalTier, MedalUnlockEvent } from '../types/platform';

interface MetallicMedalProps {
  tier: MedalTier;
  emoji: string;
  size?: number;
  className?: string;
}

export const MetallicMedal: React.FC<MetallicMedalProps> = ({
  tier,
  emoji,
  size = 48,
  className = '',
}) => {
  const uid = useId();

  const palette =
    tier === 'gold'
      ? {
          rimLight: '#fef08a',
          rimMid: '#f59e0b',
          rimDark: '#92400e',
          faceTop: '#fde047',
          faceBot: '#d97706',
          ribbon: '#dc2626',
          ribbonEdge: '#fca5a5',
          glow: 'rgba(251, 191, 36, 0.55)',
        }
      : tier === 'silver'
        ? {
            rimLight: '#ffffff',
            rimMid: '#cbd5e1',
            rimDark: '#475569',
            faceTop: '#f1f5f9',
            faceBot: '#94a3b8',
            ribbon: '#0284c7',
            ribbonEdge: '#7dd3fc',
            glow: 'rgba(226, 232, 240, 0.4)',
          }
        : tier === 'bronze'
          ? {
              rimLight: '#fed7aa',
              rimMid: '#ea580c',
              rimDark: '#7c2d12',
              faceTop: '#fb923c',
              faceBot: '#9a3412',
              ribbon: '#059669',
              ribbonEdge: '#6ee7b7',
              glow: 'rgba(249, 115, 22, 0.35)',
            }
          : {
              rimLight: '#334155',
              rimMid: '#1e293b',
              rimDark: '#0f172a',
              faceTop: '#1e293b',
              faceBot: '#0f172a',
              ribbon: '#1e293b',
              ribbonEdge: '#334155',
              glow: 'none',
            };

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${className}`}
      style={{
        width: size,
        height: size,
        filter: tier !== 'none' ? `drop-shadow(0 0 8px ${palette.glow})` : undefined,
      }}
    >
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id={`rim-${uid}`} x1="8" y1="12" x2="56" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={palette.rimLight} />
            <stop offset="50%" stopColor={palette.rimMid} />
            <stop offset="100%" stopColor={palette.rimDark} />
          </linearGradient>
          <radialGradient id={`face-${uid}`} cx="35%" cy="28%" r="72%">
            <stop offset="0%" stopColor={palette.faceTop} />
            <stop offset="100%" stopColor={palette.faceBot} />
          </radialGradient>
        </defs>

        {tier === 'gold' && (
          <g stroke="#fde047" strokeWidth="1.6" strokeLinecap="round" strokeOpacity="0.65">
            <line x1="32" y1="2" x2="32" y2="7" />
            <line x1="55" y1="14" x2="51" y2="18" />
            <line x1="9" y1="14" x2="13" y2="18" />
            <line x1="60" y1="36" x2="55" y2="36" />
            <line x1="4" y1="36" x2="9" y2="36" />
          </g>
        )}

        <path d="M21 6H29L32 19H25L21 6Z" fill={palette.ribbon} stroke={palette.ribbonEdge} strokeWidth="0.7" />
        <path d="M43 6H35L32 19H39L43 6Z" fill={palette.ribbon} stroke={palette.ribbonEdge} strokeWidth="0.7" />

        <circle cx="32" cy="38" r="22" fill={`url(#rim-${uid})`} />
        <circle cx="32" cy="38" r="18" fill={`url(#face-${uid})`} stroke={palette.rimLight} strokeWidth="1" strokeOpacity="0.65" />

        {tier !== 'none' && (
          <path
            d="M21 26C25 22 31 20.5 38 22L22 44C19.5 39 19 31 21 26Z"
            fill="#ffffff"
            fillOpacity={tier === 'gold' ? '0.32' : '0.22'}
          />
        )}
      </svg>

      <span
        className={`absolute leading-none pointer-events-none ${tier === 'none' ? 'opacity-30 grayscale' : ''}`}
        style={{
          top: '59%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          fontSize: Math.round(size * 0.38),
        }}
      >
        {emoji}
      </span>
    </div>
  );
};

interface MedalCelebrationProps {
  medals: MedalUnlockEvent[];
  onClose?: () => void;
  variant?: 'modal' | 'inline';
}

const CONFETTI_PIECES = [
  { left: '10%', color: '#fbbf24', delay: '0ms' },
  { left: '22%', color: '#38bdf8', delay: '70ms' },
  { left: '36%', color: '#34d399', delay: '130ms' },
  { left: '50%', color: '#f472b6', delay: '40ms' },
  { left: '64%', color: '#fbbf24', delay: '110ms' },
  { left: '78%', color: '#a78bfa', delay: '60ms' },
  { left: '90%', color: '#fb923c', delay: '150ms' },
];

export const MedalCelebration: React.FC<MedalCelebrationProps> = ({
  medals,
  onClose,
  variant = 'modal',
}) => {
  if (medals.length === 0) return null;

  const topTier = medals.some((m) => m.tier === 'gold')
    ? 'gold'
    : medals.some((m) => m.tier === 'silver')
      ? 'silver'
      : 'bronze';

  const borderTone =
    topTier === 'gold'
      ? 'border-amber-400/70 bg-gradient-to-b from-amber-500/20 via-[#111927] to-[#0a1019]'
      : topTier === 'silver'
        ? 'border-slate-300/60 bg-gradient-to-b from-slate-400/15 via-[#111927] to-[#0a1019]'
        : 'border-orange-400/60 bg-gradient-to-b from-orange-500/15 via-[#111927] to-[#0a1019]';

  const content = (
    <div
      className={`relative overflow-hidden rounded-2xl border p-3.5 text-center shadow-2xl animate-medal-pop ${borderTone}`}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-16 overflow-hidden">
        {CONFETTI_PIECES.map((c, idx) => (
          <span
            key={idx}
            className="absolute top-1 w-1.5 h-2.5 rounded-sm animate-confetti-drop"
            style={{
              left: c.left,
              backgroundColor: c.color,
              animationDelay: c.delay,
            }}
          />
        ))}
      </div>

      <div className="relative z-10">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-200 text-[11px] font-black mb-2">
          <Sparkles className="w-3.5 h-3.5" />
          <span>{medals.length === 1 ? 'מדליה חדשה נפתחה!' : `${medals.length} מדליות חדשות נפתחו!`}</span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 my-1">
          {medals.map((m, i) => (
            <div
              key={`${m.medalId}-${m.tier}-${i}`}
              className="flex flex-col items-center bg-slate-900/80 border border-slate-700/70 rounded-xl px-3 py-2 min-w-[120px]"
            >
              <MetallicMedal tier={m.tier} emoji={m.emoji} size={52} />
              <div className="text-[12px] font-black text-white mt-1 leading-tight">{m.title}</div>
              <div
                className={`text-[10px] font-black mt-0.5 ${
                  m.tier === 'gold'
                    ? 'text-amber-300'
                    : m.tier === 'silver'
                      ? 'text-slate-200'
                      : 'text-orange-300'
                }`}
              >
                מדליית {TIER_LABELS_HE[m.tier]}{' '}
                {m.tier === 'gold' ? '🥇' : m.tier === 'silver' ? '🥈' : '🥉'}
              </div>
            </div>
          ))}
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="mt-2.5 w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 font-black text-sm shadow-lg active:scale-95 transition-transform"
          >
            יאללה, איזה כיף! ✨
          </button>
        )}
      </div>
    </div>
  );

  if (variant === 'inline') {
    return content;
  }

  return (
    <div className="fixed inset-0 z-[65] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-xs">{content}</div>
    </div>
  );
};
