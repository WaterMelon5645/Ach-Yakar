import React, { useId } from 'react';

interface DrYigalAvatarProps {
  size?: number;
  mood?: 'confident' | 'inspecting' | 'impressed';
  showCrownBadge?: boolean;
  showNameTag?: boolean;
  className?: string;
}

/**
 * Unified "Dr. Yigal" Senior ER Attending Physician portrait
 * Inspired by Professor Oak as a legendary senior hospital doctor:
 * crisp white attending coat over dark shirt, neat silver-gray hair,
 * thick wise eyebrows, warm authoritative smile, stethoscope, and "ד״ר יגאל" name tag.
 */
export const DrYigalAvatar: React.FC<DrYigalAvatarProps> = ({
  size = 48,
  mood = 'confident',
  showCrownBadge = false,
  showNameTag = true,
  className = '',
}) => {
  const uid = useId();
  const isImpressed = mood === 'impressed';
  const isInspecting = mood === 'inspecting';

  const ringColor = isImpressed ? '#4ade80' : isInspecting ? '#38bdf8' : '#fbbf24';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 select-none ${className}`}
      role="img"
      aria-label="ד״ר יגאל"
    >
      <title>ד״ר יגאל</title>
      <defs>
        <radialGradient id={`yigal-oak-${uid}`} cx="50%" cy="32%" r="70%">
          <stop offset="0%" stopColor={isImpressed ? '#065f46' : isInspecting ? '#0c4a6e' : '#1e293b'} />
          <stop offset="100%" stopColor="#090e17" />
        </radialGradient>
      </defs>

      {/* Portrait medallion frame */}
      <circle
        cx="40"
        cy="40"
        r="37.5"
        fill={`url(#yigal-oak-${uid})`}
        stroke={ringColor}
        strokeWidth="2.8"
      />

      {/* Crisp Long White Attending Doctor Coat */}
      <path
        d="M11 74C13 57 23 50 40 50C57 50 67 57 69 74"
        fill="#f8fafc"
      />
      {/* Dark navy polo/shirt underneath coat */}
      <path d="M31 50L40 68L49 50H31Z" fill="#1e293b" />
      {/* Shirt collar */}
      <path d="M32 50L38 56L40 52L42 56L48 50" fill="#334155" />
      {/* White coat lapels */}
      <path d="M31 50L25 56L34 67L38 64L31 50Z" fill="#e2e8f0" />
      <path d="M49 50L55 56L46 67L42 64L49 50Z" fill="#e2e8f0" />

      {/* Metallic Stethoscope draped over shoulders */}
      <path
        d="M27 52C26 60 31 64 40 64C49 64 54 60 53 52"
        stroke="#475569"
        strokeWidth="3.2"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M27 52C26 60 31 64 40 64C49 64 54 60 53 52"
        stroke="#cbd5e1"
        strokeWidth="1.2"
        strokeLinecap="round"
        fill="none"
      />
      {/* Stethoscope bell chestpiece */}
      <circle cx="53.5" cy="60.5" r="4.2" fill="#94a3b8" stroke="#f8fafc" strokeWidth="1.4" />
      <circle cx="53.5" cy="60.5" r="1.8" fill="#334155" />

      {/* Hospital Name Tag on coat pocket ("ד״ר יגאל") */}
      {showNameTag && (
        <g>
          <rect
            x="16.5"
            y="59.5"
            width="16.5"
            height="8.5"
            rx="2"
            fill="#ffffff"
            stroke="#0284c7"
            strokeWidth="1.1"
          />
          <rect x="16.5" y="59.5" width="16.5" height="2.4" rx="1" fill="#0284c7" />
          <text
            x="24.75"
            y="66.4"
            textAnchor="middle"
            fill="#0f172a"
            fontSize="4.2"
            fontWeight="900"
            fontFamily="Heebo, sans-serif"
          >
            ד״ר יגאל
          </text>
        </g>
      )}

      {/* Neck & Ears */}
      <rect x="35" y="44" width="10" height="8" rx="3" fill="#e5b38d" />
      <circle cx="23.5" cy="34.5" r="4.2" fill="#e5b38d" />
      <circle cx="56.5" cy="34.5" r="4.2" fill="#e5b38d" />

      {/* Distinguished Sculpted Face (warm senior physician) */}
      <path
        d="M25 27C25 18 31 15 40 15C49 15 55 18 55 27V36C55 43.5 48.5 48 40 48C31.5 48 25 43.5 25 36V27Z"
        fill="#eab996"
      />
      {/* Subtle mature cheek smile lines */}
      <path d="M29 38.5Q30 41 32 42" stroke="#c08863" strokeWidth="1.1" strokeLinecap="round" fill="none" />
      <path d="M51 38.5Q50 41 48 42" stroke="#c08863" strokeWidth="1.1" strokeLinecap="round" fill="none" />

      {/* Neat Silver-Gray Professor-Oak Swept Hair */}
      <path
        d="M22 32C21 20 26 11.5 38 11C49 10.5 57.5 16.5 58 29C58 32 57 34.5 55.5 35C54.5 28 53 23.5 47.5 22C42 20.5 34 21 28 24.5C25.5 26 24.5 29 24.5 34C23 34 22.3 33 22 32Z"
        fill="#cbd5e1"
      />
      {/* Hair silver highlights & swept lock */}
      <path
        d="M28 16C33 13 42 13 49 16.5"
        stroke="#f8fafc"
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity="0.85"
      />
      <path
        d="M36 12C39 15 42 17 47 18"
        stroke="#94a3b8"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {/* Sideburns */}
      <path d="M24.5 28V35" stroke="#94a3b8" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M55.5 28V35" stroke="#94a3b8" strokeWidth="2.4" strokeLinecap="round" />

      {/* Thick Wise Silver-Gray Eyebrows (expressive by mood!) */}
      {isInspecting ? (
        <>
          <path d="M28 28.5L36.5 26.5" stroke="#64748b" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M43.5 27.5L52 26" stroke="#64748b" strokeWidth="3.2" strokeLinecap="round" />
        </>
      ) : isImpressed ? (
        <>
          <path d="M28 26.5Q32.5 23.5 36.5 26.5" stroke="#64748b" strokeWidth="3.2" strokeLinecap="round" fill="none" />
          <path d="M43.5 26.5Q47.5 23.5 52 26.5" stroke="#64748b" strokeWidth="3.2" strokeLinecap="round" fill="none" />
        </>
      ) : (
        <>
          <path d="M28 27.8Q32.5 25.8 36.5 27.5" stroke="#64748b" strokeWidth="3.2" strokeLinecap="round" fill="none" />
          <path d="M43.5 27.5Q47.5 25.8 52 27.8" stroke="#64748b" strokeWidth="3.2" strokeLinecap="round" fill="none" />
        </>
      )}

      {/* Sharp Intelligent Eyes */}
      <circle cx="32.5" cy="33" r="2.7" fill="#0f172a" />
      <circle cx="47.5" cy="33" r="2.7" fill="#0f172a" />
      <circle cx="33.4" cy="32" r="0.9" fill="#ffffff" />
      <circle cx="48.4" cy="32" r="0.9" fill="#ffffff" />

      {/* Subtle Nose */}
      <path d="M40 33.5V37.2L38.2 38" stroke="#b87d56" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />

      {/* Warm Authoritative Smile / Focused Inspecting Expression */}
      {isInspecting ? (
        <path
          d="M34.5 42Q40 43.2 45.5 41.2"
          stroke="#7c2d12"
          strokeWidth="2.1"
          strokeLinecap="round"
          fill="none"
        />
      ) : isImpressed ? (
        <path
          d="M33.5 40.5Q40 46 46.5 40.5Z"
          fill="#ffffff"
          stroke="#7c2d12"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M33.5 41Q40 45.2 46.5 41"
          stroke="#7c2d12"
          strokeWidth="2.2"
          strokeLinecap="round"
          fill="none"
        />
      )}

      {/* Optional Golden Crown VIP Emblem */}
      {showCrownBadge && (
        <g>
          <circle cx="64.5" cy="15.5" r="9.5" fill="#f59e0b" stroke="#fef08a" strokeWidth="1.6" />
          <path
            d="M59 19L60.8 12.2L64.5 15.2L68.2 12.2L70 19H59Z"
            fill="#ffffff"
            strokeLinejoin="round"
          />
        </g>
      )}

      {/* Impressed sparkle when inspection is going well */}
      {isImpressed && !showCrownBadge && (
        <path
          d="M64 11L65.8 15.2L70 17L65.8 18.8L64 23L62.2 18.8L58 17L62.2 15.2L64 11Z"
          fill="#fde047"
        />
      )}
    </svg>
  );
};
