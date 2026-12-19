import React, { useId } from 'react';
import type { ShopItemId } from '../types/game';

interface ItemIconProps {
  id: ShopItemId;
  size?: number;
  className?: string;
}

/**
 * Custom layered vector SVG icon library for all 12 Shop Items
 * (9 Consumables + 3 Permanent Run Passives).
 * Designed with dark backing rims & crisp highlights to pop cleanly on both
 * Dark ICU Monitor and Classic Pink ECG Paper themes.
 */
export const ItemIcon: React.FC<ItemIconProps> = ({ id, size = 44, className = '' }) => {
  const uid = useId();

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 select-none ${className}`}
      aria-hidden="true"
    >
      {id === 'coffee_b10' && (
        <g>
          <defs>
            <linearGradient id={`cb10-${uid}`} x1="16" y1="20" x2="48" y2="56" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#fef3c7" />
              <stop offset="100%" stopColor="#d97706" />
            </linearGradient>
          </defs>
          <circle cx="32" cy="32" r="30" fill="#1c1510" stroke="#f59e0b" strokeWidth="1.8" strokeOpacity="0.6" />
          {/* Steam wisps */}
          <path d="M26 16C24.5 13 27.5 11.5 26 9" stroke="#fde68a" strokeWidth="1.8" strokeLinecap="round" opacity="0.7" />
          <path d="M35 15C33.5 12 36.5 10.5 35 8" stroke="#fde68a" strokeWidth="1.8" strokeLinecap="round" opacity="0.85" />
          {/* Paper cup body */}
          <path d="M18 22H46L42.5 53H21.5L18 22Z" fill={`url(#cb10-${uid})`} stroke="#78350f" strokeWidth="1.4" />
          {/* Cardboard sleeve */}
          <path d="M19.3 31H44.7L43.5 44H20.5L19.3 31Z" fill="#92400e" />
          {/* Lid */}
          <rect x="15.5" y="18.5" width="33" height="4.5" rx="2" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1" />
          <rect x="20" y="16" width="24" height="3" rx="1.2" fill="#e2e8f0" />
          {/* Building 10 badge */}
          <text
            x="32"
            y="41.5"
            textAnchor="middle"
            fill="#fef3c7"
            fontSize="12"
            fontWeight="900"
            fontFamily="JetBrains Mono, monospace"
          >
            10
          </text>
        </g>
      )}

      {id === 'coffee_b5' && (
        <g>
          <defs>
            <linearGradient id={`cb5-${uid}`} x1="16" y1="18" x2="48" y2="56" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="55%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#b45309" />
            </linearGradient>
          </defs>
          <circle cx="32" cy="32" r="30" fill="#231408" stroke="#fbbf24" strokeWidth="2.2" />
          {/* Golden sparkle stars */}
          <path d="M49 12L50.5 15.5L54 17L50.5 18.5L49 22L47.5 18.5L44 17L47.5 15.5L49 12Z" fill="#fef08a" />
          <path d="M25 15C23.5 12 26.5 10 25 7.5" stroke="#fef08a" strokeWidth="2" strokeLinecap="round" />
          <path d="M35 14C33.5 11 36.5 9.5 35 7" stroke="#fbbf24" strokeWidth="2" strokeLinecap="round" />
          {/* Premium cup */}
          <path d="M18 22H46L42.5 54H21.5L18 22Z" fill={`url(#cb5-${uid})`} stroke="#78350f" strokeWidth="1.4" />
          <path d="M19.5 31H44.5L43.2 45H20.8L19.5 31Z" fill="#1c1917" stroke="#fde047" strokeWidth="1" />
          <rect x="15" y="18" width="34" height="4.8" rx="2.2" fill="#fef9c3" stroke="#d97706" strokeWidth="1.2" />
          <text
            x="32"
            y="42.5"
            textAnchor="middle"
            fill="#fde047"
            fontSize="14"
            fontWeight="900"
            fontFamily="JetBrains Mono, monospace"
          >
            5
          </text>
        </g>
      )}

      {id === 'excel' && (
        <g>
          <defs>
            <linearGradient id={`xl-${uid}`} x1="20" y1="12" x2="46" y2="54" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#0ea5e9" />
              <stop offset="55%" stopColor="#0284c7" />
              <stop offset="100%" stopColor="#1e3a8a" />
            </linearGradient>
          </defs>
          <circle cx="32" cy="32" r="30" fill="#071926" stroke="#38bdf8" strokeWidth="2" />
          {/* Can body */}
          <rect x="20" y="14" width="24" height="38" rx="4.5" fill={`url(#xl-${uid})`} stroke="#7dd3fc" strokeWidth="1.4" />
          {/* Metallic top & bottom rims */}
          <rect x="21.5" y="11.5" width="21" height="3.8" rx="1.6" fill="#e2e8f0" stroke="#64748b" strokeWidth="0.9" />
          <ellipse cx="32" cy="52" rx="10.5" ry="2" fill="#94a3b8" />
          {/* Specular frost streak */}
          <rect x="23" y="17" width="3" height="31" rx="1.5" fill="#ffffff" fillOpacity="0.28" />
          {/* Lightning bolt + XL */}
          <path d="M35.5 21L28 33H33L30.5 45L39.5 31H34.2L35.5 21Z" fill="#fde047" stroke="#0c4a6e" strokeWidth="0.8" strokeLinejoin="round" />
          <text
            x="32"
            y="50"
            textAnchor="middle"
            fill="#e0f2fe"
            fontSize="7"
            fontWeight="900"
            fontFamily="JetBrains Mono, monospace"
          >
            XL
          </text>
        </g>
      )}

      {id === 'shift_nurse' && (
        <g>
          <circle cx="32" cy="32" r="30" fill="#0c1d30" stroke="#38bdf8" strokeWidth="2" />
          {/* Headset band */}
          <path d="M16 32C16 21 23 14 32 14C41 14 48 21 48 32" stroke="#e2e8f0" strokeWidth="4" strokeLinecap="round" fill="none" />
          {/* Ear cups */}
          <rect x="12.5" y="28" width="7.5" height="14" rx="3.5" fill="#0284c7" stroke="#7dd3fc" strokeWidth="1.3" />
          <rect x="44" y="28" width="7.5" height="14" rx="3.5" fill="#0284c7" stroke="#7dd3fc" strokeWidth="1.3" />
          {/* Mic boom */}
          <path d="M47 40C46 47 40 50 34 50" stroke="#cbd5e1" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          <ellipse cx="32" cy="50" rx="4" ry="2.5" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="1" />
          {/* 50/50 pill */}
          <rect x="21" y="27" width="22" height="13" rx="6.5" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.3" />
          <text
            x="32"
            y="36.2"
            textAnchor="middle"
            fill="#7dd3fc"
            fontSize="7.5"
            fontWeight="900"
            fontFamily="JetBrains Mono, monospace"
          >
            50/50
          </text>
        </g>
      )}

      {id === 'yigal' && (
        <g>
          <defs>
            <linearGradient id={`yg-${uid}`} x1="10" y1="10" x2="54" y2="54" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#064e3b" />
              <stop offset="100%" stopColor="#090e17" />
            </linearGradient>
          </defs>
          <circle cx="32" cy="32" r="30" fill={`url(#yg-${uid})`} stroke="#fbbf24" strokeWidth="2.4" />
          {/* White doctor coat hint below */}
          <path d="M16 55C19 46 25 43 32 43C39 43 45 46 48 55" fill="#f8fafc" />
          <path d="M27 43L32 54L37 43Z" fill="#0f172a" />
          {/* Signature Dr. Yigal Cool Shades */}
          <path d="M10 24H29L27.5 36.5C27 38.5 14 39 12 36L10 24Z" fill="#020617" stroke="#fbbf24" strokeWidth="2" />
          <path d="M35 24H54L52 36C50 39 37 38.5 36.5 36.5L35 24Z" fill="#020617" stroke="#fbbf24" strokeWidth="2" />
          <line x1="28.5" y1="26.5" x2="35.5" y2="26.5" stroke="#fbbf24" strokeWidth="2.4" />
          {/* Cyan specular glare */}
          <path d="M14 27L20 35" stroke="#38bdf8" strokeWidth="2.2" strokeLinecap="round" opacity="0.8" />
          <path d="M39 27L45 35" stroke="#38bdf8" strokeWidth="2.2" strokeLinecap="round" opacity="0.8" />
          {/* Crown glint above */}
          <path d="M24 18L26.5 11.5L30 15L32 10L34 15L37.5 11.5L40 18H24Z" fill="#fbbf24" stroke="#fef08a" strokeWidth="1" />
        </g>
      )}

      {id === 'pocket_note' && (
        <g>
          <circle cx="32" cy="32" r="30" fill="#0b1a29" stroke="#38bdf8" strokeWidth="1.9" />
          {/* Folded crisp white cheat-sheet card */}
          <path d="M17 13H41L48 20V51H17V13Z" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.4" />
          <path d="M41 13V20H48L41 13Z" fill="#cbd5e1" />
          {/* Header clinical bar */}
          <rect x="20" y="17" width="18" height="3.5" rx="1.5" fill="#0284c7" />
          {/* Mini ECG waveform drawn on pocket card */}
          <path
            d="M20 32H25L27 28L29.5 38L32.5 23L35 35L37.5 32H45"
            stroke="#16a34a"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Measurement caliper ticks */}
          <line x1="21" y1="43" x2="43" y2="43" stroke="#0284c7" strokeWidth="1.5" />
          <line x1="21" y1="40.5" x2="21" y2="45.5" stroke="#0284c7" strokeWidth="1.5" />
          <line x1="32" y1="41.5" x2="32" y2="44.5" stroke="#64748b" strokeWidth="1.2" />
          <line x1="43" y1="40.5" x2="43" y2="45.5" stroke="#0284c7" strokeWidth="1.5" />
        </g>
      )}

      {id === 'senior_backup' && (
        <g>
          <defs>
            <linearGradient id={`sb-${uid}`} x1="16" y1="12" x2="48" y2="54" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#34d399" />
              <stop offset="100%" stopColor="#047857" />
            </linearGradient>
          </defs>
          <circle cx="32" cy="32" r="30" fill="#07211a" stroke="#34d399" strokeWidth="2" />
          {/* Protective medical shield */}
          <path
            d="M32 11L49 17.5V31.5C49 43 41.5 50.5 32 54.5C22.5 50.5 15 43 15 31.5V17.5L32 11Z"
            fill={`url(#sb-${uid})`}
            stroke="#a7f3d0"
            strokeWidth="1.8"
          />
          {/* Bold white medical cross */}
          <rect x="29" y="21.5" width="6" height="19" rx="1.5" fill="#ffffff" />
          <rect x="22.5" y="28" width="19" height="6" rx="1.5" fill="#ffffff" />
          {/* Top star accent */}
          <circle cx="32" cy="15.5" r="2" fill="#fde047" />
        </g>
      )}

      {id === 'clinical_freeze' && (
        <g>
          <defs>
            <linearGradient id={`cf-${uid}`} x1="14" y1="14" x2="50" y2="50" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.92" />
              <stop offset="55%" stopColor="#38bdf8" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#0369a1" stopOpacity="0.88" />
            </linearGradient>
          </defs>
          <circle cx="32" cy="32" r="30" fill="#071b2b" stroke="#7dd3fc" strokeWidth="2.1" />
          {/* Ice cube container */}
          <rect
            x="14"
            y="14"
            width="36"
            height="36"
            rx="8"
            fill={`url(#cf-${uid})`}
            stroke="#bae6fd"
            strokeWidth="1.8"
          />
          {/* Ice facet highlights */}
          <path d="M18 19L26 17L19 25Z" fill="#ffffff" fillOpacity="0.55" />
          <path d="M46 44L38 46L45 38Z" fill="#0c4a6e" fillOpacity="0.35" />
          {/* Frozen ECG pulse inside the ice */}
          <path
            d="M17 34H24L27 29L30 42L34 21L37 37L40 34H47"
            stroke="#ffffff"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Tiny snowflake crystal corner */}
          <path d="M46 15V21M43 18H49" stroke="#fef08a" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      )}

      {id === 'close_doors' && (
        <g>
          <circle cx="32" cy="32" r="30" fill="#210d14" stroke="#fb7185" strokeWidth="2" />
          {/* ER Sliding Double Doors Frame */}
          <rect x="13" y="14" width="38" height="38" rx="4" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.6" />
          {/* Left & Right steel doors */}
          <rect x="15" y="16" width="16" height="34" rx="1.5" fill="#475569" stroke="#cbd5e1" strokeWidth="0.9" />
          <rect x="33" y="16" width="16" height="34" rx="1.5" fill="#475569" stroke="#cbd5e1" strokeWidth="0.9" />
          {/* Door porthole glass windows */}
          <rect x="18" y="20" width="10" height="12" rx="2" fill="#0ea5e9" fillOpacity="0.32" stroke="#7dd3fc" strokeWidth="1" />
          <rect x="36" y="20" width="10" height="12" rx="2" fill="#0ea5e9" fillOpacity="0.32" stroke="#7dd3fc" strokeWidth="1" />
          {/* Bold red lockdown bar across doors */}
          <rect x="11" y="34" width="42" height="9" rx="3" fill="#dc2626" stroke="#fecaca" strokeWidth="1.3" />
          {/* Padlock icon in center */}
          <rect x="28.5" y="36" width="7" height="5" rx="1" fill="#fef08a" />
          <path d="M30 36V34.2C30 33 34 33 34 34.2V36" stroke="#fef08a" strokeWidth="1.3" fill="none" />
        </g>
      )}

      {id === 'passive_littmann' && (
        <g>
          <circle cx="32" cy="32" r="30" fill="#181209" stroke="#fbbf24" strokeWidth="2.3" />
          {/* Binaurals & Ear tips */}
          <path d="M21 15C19 25 22 33 32 34C42 33 45 25 43 15" stroke="#e2e8f0" strokeWidth="2.8" strokeLinecap="round" fill="none" />
          <circle cx="21" cy="14.5" r="2.6" fill="#0f172a" stroke="#fbbf24" strokeWidth="1.2" />
          <circle cx="43" cy="14.5" r="2.6" fill="#0f172a" stroke="#fbbf24" strokeWidth="1.2" />
          {/* Black cardiology tubing */}
          <path d="M32 34V42C32 49 38 52 43 49C47 46 47 40 44 37" stroke="#0f172a" strokeWidth="4.6" strokeLinecap="round" fill="none" />
          <path d="M32 34V42C32 49 38 52 43 49C47 46 47 40 44 37" stroke="#475569" strokeWidth="1.6" strokeLinecap="round" fill="none" />
          {/* Brushed silver-gold Littmann chestpiece */}
          <circle cx="44" cy="37" r="6.8" fill="#e2e8f0" stroke="#fbbf24" strokeWidth="2" />
          <circle cx="44" cy="37" r="3.4" fill="#334155" />
          <circle cx="42.5" cy="35.5" r="1.1" fill="#ffffff" />
        </g>
      )}

      {id === 'passive_hoka' && (
        <g>
          <defs>
            <linearGradient id={`hk-${uid}`} x1="12" y1="22" x2="52" y2="48" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#a855f7" />
              <stop offset="100%" stopColor="#06b6d4" />
            </linearGradient>
          </defs>
          <circle cx="32" cy="32" r="30" fill="#170f28" stroke="#c084fc" strokeWidth="2.3" />
          {/* Speed trails */}
          <line x1="9" y1="26" x2="17" y2="26" stroke="#fde047" strokeWidth="2" strokeLinecap="round" />
          <line x1="11" y1="32" x2="18" y2="32" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" />
          {/* Athletic shoe upper */}
          <path
            d="M17 37L21 22L28 24C31 28 36 30 44 31C49 31.5 52 34 52 38H17Z"
            fill={`url(#hk-${uid})`}
            stroke="#f3e8ff"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          {/* Signature chunky cushioned Hoka midsole */}
          <path
            d="M15 38H53C53.5 42.5 50 45 45 45H19C15.5 45 14 42 15 38Z"
            fill="#f8fafc"
            stroke="#38bdf8"
            strokeWidth="1.4"
          />
          {/* Outsole accent + laces */}
          <path d="M18 44.8H48" stroke="#fbbf24" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M29 26L33 28M32 28.5L36 30.2" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )}

      {id === 'passive_defib' && (
        <g>
          <circle cx="32" cy="32" r="30" fill="#1b1407" stroke="#fbbf24" strokeWidth="2.3" />
          {/* Left Defib Paddle */}
          <g transform="rotate(-16 20 34)">
            <rect x="11" y="26" width="16" height="19" rx="4" fill="#ef4444" stroke="#fecaca" strokeWidth="1.4" />
            <rect x="14" y="21" width="10" height="6" rx="2" fill="#e2e8f0" />
            <rect x="14" y="42" width="10" height="4" rx="1" fill="#cbd5e1" />
          </g>
          {/* Right Defib Paddle */}
          <g transform="rotate(16 44 34)">
            <rect x="37" y="26" width="16" height="19" rx="4" fill="#ef4444" stroke="#fecaca" strokeWidth="1.4" />
            <rect x="40" y="21" width="10" height="6" rx="2" fill="#e2e8f0" />
            <rect x="40" y="42" width="10" height="4" rx="1" fill="#cbd5e1" />
          </g>
          {/* Crackling High-Voltage Biphasic Arc */}
          <path
            d="M34 14L27 29H33L29 48L40 27H33.5L34 14Z"
            fill="#fde047"
            stroke="#38bdf8"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </g>
      )}
    </svg>
  );
};
