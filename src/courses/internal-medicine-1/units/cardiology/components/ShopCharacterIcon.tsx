import React, { useId } from 'react';
import { ShopItemId } from '../types/game';
import { DrYigalAvatar } from './DrYigalAvatar';

interface ShopCharacterIconProps {
  itemId: ShopItemId;
  size?: number;
}

export const ShopCharacterIcon: React.FC<ShopCharacterIconProps> = ({ itemId, size = 46 }) => {
  const uid = useId();
  if (itemId === 'coffee_b10') {
    // Classic college vending paper cup "10" — charmingly underwhelming but keeps you awake!
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <circle cx="32" cy="32" r="30" fill="#1e1b18" stroke="#d97706" strokeWidth="2.2" />
        {/* Faint lukewarm steam */}
        <path d="M27 16Q25 12 28 9" stroke="#a8a29e" strokeWidth="1.8" strokeLinecap="round" opacity="0.7" />
        <path d="M36 15Q38 11 35 8" stroke="#a8a29e" strokeWidth="1.8" strokeLinecap="round" opacity="0.55" />
        {/* Paper vending cup */}
        <path d="M21 22H43L40 50C39.8 51.8 38.3 53 36.5 53H27.5C25.7 53 24.2 51.8 24 50L21 22Z" fill="#e7e5e4" />
        {/* Slightly crooked lid */}
        <rect x="19" y="18" width="26" height="4.5" rx="2" fill="#78716c" transform="rotate(-2 32 20)" />
        {/* Cardboard sleeve with "10" */}
        <path d="M22.2 31H41.8L40.8 43H23.2L22.2 31Z" fill="#b45309" />
        <text
          x="32"
          y="40"
          textAnchor="middle"
          fill="#fef3c7"
          fontSize="11"
          fontWeight="800"
          fontFamily="JetBrains Mono, monospace"
        >
          10
        </text>
        {/* Sleepy deadpan face */}
        <line x1="27" y1="26.5" x2="30" y2="26.5" stroke="#44403c" strokeWidth="1.7" strokeLinecap="round" />
        <line x1="34" y1="26.5" x2="37" y2="26.5" stroke="#44403c" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
    );
  }

  if (itemId === 'coffee_b5') {
    // Legendary Building 5 specialty coffee — golden aura, sparkling stars, rich steam!
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <defs>
          <radialGradient id={`b5-${uid}`} cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#1c1917" stopOpacity="1" />
          </radialGradient>
        </defs>
        <circle cx="32" cy="32" r="30" fill={`url(#b5-${uid})`} stroke="#fbbf24" strokeWidth="2.4" />
        {/* Sparkles */}
        <path d="M14 19L16 14L18 19L23 21L18 23L16 28L14 23L9 21L14 19Z" fill="#fde047" />
        <path d="M48 13L49.2 10L50.4 13L53.4 14.2L50.4 15.4L49.2 18.4L48 15.4L45 14.2L48 13Z" fill="#fde047" />
        {/* Rich rising aroma steam */}
        <path d="M26 19Q23 14 27 10" stroke="#fde68a" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M32 18Q35 13 31 8" stroke="#fbbf24" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M38 19Q41 14 37 10" stroke="#fde68a" strokeWidth="2.2" strokeLinecap="round" />
        {/* Sleek dark specialty cup */}
        <path d="M20 24H44L40.5 51C40.2 52.8 38.7 54 36.9 54H27.1C25.3 54 23.8 52.8 23.5 51L20 24Z" fill="#292524" stroke="#f59e0b" strokeWidth="1.5" />
        {/* Crown dome lid */}
        <path d="M18 24C18 21 21 19.5 32 19.5C43 19.5 46 21 46 24H18Z" fill="#fbbf24" />
        {/* Golden badge "5" */}
        <circle cx="32" cy="38.5" r="8.5" fill="#f59e0b" stroke="#fef3c7" strokeWidth="1.5" />
        <text
          x="32"
          y="42.5"
          textAnchor="middle"
          fill="#1c1917"
          fontSize="12"
          fontWeight="900"
          fontFamily="JetBrains Mono, monospace"
        >
          5
        </text>
      </svg>
    );
  }

  if (itemId === 'excel') {
    // Ice-cold Energy Drink Can from the Hospital Vending Machine ("אקסל מהמכונה")!
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <defs>
          <radialGradient id={`xl-${uid}`} cx="50%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#0891b2" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#082f49" stopOpacity="1" />
          </radialGradient>
        </defs>
        <circle cx="32" cy="32" r="30" fill={`url(#xl-${uid})`} stroke="#22d3ee" strokeWidth="2.4" />
        {/* Frost sparkles */}
        <path d="M13 21L14.5 17L16 21L20 22.5L16 24L14.5 28L13 24L9 22.5L13 21Z" fill="#a5f3fc" />
        <circle cx="49" cy="17" r="2.2" fill="#67e8f9" />
        {/* Slim silver-cyan energy can */}
        <rect x="22" y="15" width="20" height="36" rx="4" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.8" />
        {/* Metallic can top & pull-tab */}
        <rect x="23" y="13" width="18" height="4" rx="2" fill="#cbd5e1" />
        <ellipse cx="32" cy="14" rx="4" ry="1.2" fill="#64748b" />
        {/* Electric XL Lightning Stripe */}
        <path d="M22 25L42 20V35L22 40V25Z" fill="#0284c7" fillOpacity="0.65" />
        <path
          d="M34 21L27 33H32L29.5 44L38 30.5H33L34 21Z"
          fill="#fde047"
          stroke="#fef9c3"
          strokeWidth="1"
          strokeLinejoin="round"
        />
        {/* Condensation drops */}
        <circle cx="25" cy="45" r="1.4" fill="#bae6fd" />
        <circle cx="39" cy="42" r="1.6" fill="#bae6fd" />
        {/* x1.5 Coin Badge */}
        <rect x="37" y="4" width="23" height="13" rx="6.5" fill="#f59e0b" stroke="#fef08a" strokeWidth="1.3" />
        <text
          x="48.5"
          y="13"
          textAnchor="middle"
          fill="#0f172a"
          fontSize="7.8"
          fontWeight="900"
          fontFamily="JetBrains Mono, monospace"
        >
          ×1.5
        </text>
      </svg>
    );
  }

  if (itemId === 'shift_nurse') {
    // Confident Israeli Head Shift Nurse (אחראית משמרת) with scrubs, stethoscope & 50/50 badge
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <circle cx="32" cy="32" r="30" fill="#0c2638" stroke="#38bdf8" strokeWidth="2.2" />
        {/* Teal ER Scrubs */}
        <path d="M12 58C14 46 21 42 32 42C43 42 50 46 52 58" fill="#0284c7" />
        <path d="M26 42L32 50L38 42" fill="#e0f2fe" fillOpacity="0.25" />
        {/* Stethoscope */}
        <path d="M23 44C23 50 27 53 32 53C37 53 41 50 41 44" stroke="#e2e8f0" strokeWidth="2" fill="none" />
        <circle cx="41" cy="48" r="2.4" fill="#bae6fd" />
        {/* Hair bun + head */}
        <circle cx="32" cy="11" r="6" fill="#451a03" />
        <rect x="20" y="15" width="24" height="25" rx="11" fill="#f3c6a5" />
        <path d="M19 24C19 15 25 12 32 12C39 12 45 15 45 24C42 19 37 18 32 18C27 18 22 19 19 24Z" fill="#451a03" />
        {/* Sharp glasses & confident smile */}
        <rect x="22.5" y="23.5" width="7.5" height="5.5" rx="2" stroke="#bae6fd" strokeWidth="1.4" />
        <rect x="34" y="23.5" width="7.5" height="5.5" rx="2" stroke="#bae6fd" strokeWidth="1.4" />
        <line x1="30" y1="26.2" x2="34" y2="26.2" stroke="#bae6fd" strokeWidth="1.4" />
        <circle cx="26.2" cy="26.2" r="1.5" fill="#0f172a" />
        <circle cx="37.8" cy="26.2" r="1.5" fill="#0f172a" />
        <path d="M28 34Q32 37 36 34" stroke="#9a3412" strokeWidth="1.8" strokeLinecap="round" />
        {/* Mini 50/50 badge */}
        <rect x="37" y="4" width="23" height="13" rx="6.5" fill="#0284c7" stroke="#bae6fd" strokeWidth="1.3" />
        <text
          x="48.5"
          y="13"
          textAnchor="middle"
          fill="#ffffff"
          fontSize="7.5"
          fontWeight="800"
          fontFamily="JetBrains Mono, monospace"
        >
          50/50
        </text>
      </svg>
    );
  }

  // Unified Dr. Yigal Attending Physician Joker!
  return <DrYigalAvatar size={size} mood="confident" showCrownBadge showNameTag />;
};
