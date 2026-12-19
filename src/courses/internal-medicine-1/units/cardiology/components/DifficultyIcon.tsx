import React from 'react';
import { DIFFICULTIES } from '../data/difficulties';
import { DifficultyId } from '../types/game';
import { DrYigalAvatar } from './DrYigalAvatar';

interface DifficultyIconProps {
  difficulty: DifficultyId;
  size?: number;
  className?: string;
}

/**
 * Custom stylized SVG difficulty character badges:
 *  - beginner: Slightly overwhelmed/lost medical student (messy hair, wide eyes, floating '?')
 *  - advanced: Sharp, confident ER nurse (scrubs, bun, stethoscope)
 *  - yigal:    Legendary senior medical specialist (white coat, glowing ECG glasses, golden aura)
 */
export const DifficultyIcon: React.FC<DifficultyIconProps> = ({
  difficulty,
  size = 32,
  className = '',
}) => {
  const label = DIFFICULTIES[difficulty].label;

  if (difficulty === 'beginner') {
    // "סטודנט אבוד" — messy hair, wide slightly bewildered eyes, crooked stethoscope, floating '?'
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        className={`shrink-0 select-none ${className}`}
        role="img"
        aria-label={`דרגת ${label}`}
      >
        <title>{`דרגת ${label}`}</title>
        <circle cx="32" cy="32" r="30" fill="#172033" stroke="#38bdf8" strokeWidth="2.4" />
        {/* Student hoodie / scrubs */}
        <path d="M12 58C14 47 21 43 32 43C43 43 50 47 52 58" fill="#3b82f6" />
        <path d="M26 43L32 50L38 43" fill="#dbeafe" fillOpacity="0.3" />
        {/* Slightly tangled stethoscope */}
        <path d="M23 45C22 51 28 54 33 52C38 50 41 48 40 44" stroke="#cbd5e1" strokeWidth="1.9" fill="none" />
        <circle cx="40" cy="48" r="2.2" fill="#93c5fd" />
        {/* Head */}
        <rect x="20" y="16" width="24" height="25" rx="11" fill="#f3c6a5" />
        {/* Messy tufts of hair */}
        <path
          d="M19 25C18 15 24 10 31 11C34 8 39 10 40 13C44 13 46 18 45 25C42 20 37 18 31 19C26 19.5 22 21 19 25Z"
          fill="#451a03"
        />
        {/* Wide bewildered eyes (one slightly bigger!) */}
        <circle cx="26.5" cy="27" r="3.1" fill="#ffffff" />
        <circle cx="37.5" cy="27" r="2.6" fill="#ffffff" />
        <circle cx="27" cy="27.2" r="1.4" fill="#0f172a" />
        <circle cx="37" cy="26.8" r="1.3" fill="#0f172a" />
        {/* Confused asymmetric brows */}
        <path d="M23 22.5L29 21" stroke="#451a03" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M35 22.5L41 23.5" stroke="#451a03" strokeWidth="1.6" strokeLinecap="round" />
        {/* Tiny nervous "uhhh" mouth */}
        <path d="M28.5 34.5Q32 33 35.5 35" stroke="#9a3412" strokeWidth="1.8" strokeLinecap="round" />
        {/* Sweat drop */}
        <path
          d="M46 21C46 21 43.8 24.2 43.8 25.5C43.8 26.7 44.8 27.6 46 27.6C47.2 27.6 48.2 26.7 48.2 25.5C48.2 24.2 46 21 46 21Z"
          fill="#38bdf8"
        />
        {/* Floating golden '?' bubble */}
        <circle cx="51" cy="13" r="8" fill="#0ea5e9" stroke="#e0f2fe" strokeWidth="1.5" />
        <text
          x="51"
          y="17"
          textAnchor="middle"
          fill="#ffffff"
          fontSize="12"
          fontWeight="900"
          fontFamily="Heebo, sans-serif"
        >
          ?
        </text>
      </svg>
    );
  }

  if (difficulty === 'advanced') {
    // "אחות מיון" — sharp confident nurse with scrubs, bun, glasses & emerald-sky medical badge
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        className={`shrink-0 select-none ${className}`}
        role="img"
        aria-label={`דרגת ${label}`}
      >
        <title>{`דרגת ${label}`}</title>
        <circle cx="32" cy="32" r="30" fill="#0c2638" stroke="#22c55e" strokeWidth="2.4" />
        {/* Teal/Emerald ER Scrubs */}
        <path d="M12 58C14 46 21 42 32 42C43 42 50 46 52 58" fill="#0d9488" />
        <path d="M26 42L32 50L38 42" fill="#ccfbf1" fillOpacity="0.28" />
        {/* Crisp Stethoscope */}
        <path d="M23 44C23 50 27 53 32 53C37 53 41 50 41 44" stroke="#e2e8f0" strokeWidth="2" fill="none" />
        <circle cx="41" cy="48.5" r="2.5" fill="#5eead4" />
        {/* Hair bun + head */}
        <circle cx="32" cy="11" r="6" fill="#29150b" />
        <rect x="20" y="15" width="24" height="25" rx="11" fill="#eab896" />
        <path
          d="M19 24C19 15 25 12 32 12C39 12 45 15 45 24C42 19 37 18 32 18C27 18 22 19 19 24Z"
          fill="#29150b"
        />
        {/* Confident eyes & brows */}
        <circle cx="26.5" cy="26.5" r="2.1" fill="#0f172a" />
        <circle cx="37.5" cy="26.5" r="2.1" fill="#0f172a" />
        <circle cx="27.2" cy="25.8" r="0.7" fill="#ffffff" />
        <circle cx="38.2" cy="25.8" r="0.7" fill="#ffffff" />
        <path d="M23 22.8Q26.5 21.5 29.5 22.8" stroke="#29150b" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M34.5 22.8Q37.5 21.5 41 22.8" stroke="#29150b" strokeWidth="1.5" strokeLinecap="round" />
        {/* Confident warm smile */}
        <path d="M27.5 34Q32 37.2 36.5 34" stroke="#9a3412" strokeWidth="2" strokeLinecap="round" />
        {/* Medical Cross Pin */}
        <circle cx="51" cy="13" r="8" fill="#10b981" stroke="#d1fae5" strokeWidth="1.5" />
        <path d="M51 9V17M47 13H55" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }

  // "יגאל" — Unified Dr. Yigal (Professor-Oak senior ER attending physician)
  return (
    <DrYigalAvatar
      size={size}
      mood="confident"
      showCrownBadge
      showNameTag={size >= 34}
      className={className}
    />
  );
};
