import React, { useId } from 'react';

interface GoldenStethoscopeLogoProps {
  size?: number;
  className?: string;
}

/**
 * Flagship brand emblem of "אח יקר":
 * Brushed champagne-gold Stethoscope SVG with subtle specular reflection and twin sparkles.
 */
export const GoldenStethoscopeLogo: React.FC<GoldenStethoscopeLogoProps> = ({
  size = 52,
  className = '',
}) => {
  const uid = useId();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`steth-metal-${uid}`} x1="12" y1="8" x2="54" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fffbeb" />
          <stop offset="28%" stopColor="#fde68a" />
          <stop offset="60%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#92400e" />
        </linearGradient>
        <linearGradient id={`steth-tube-${uid}`} x1="20" y1="36" x2="56" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="50%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
        <radialGradient id={`steth-bell-${uid}`} cx="36%" cy="30%" r="68%">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="48%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#78350f" />
        </radialGradient>
        <radialGradient id={`steth-halo-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#fbbf24" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Soft warm aura */}
      <circle cx="34" cy="34" r="24" fill={`url(#steth-halo-${uid})`} />

      {/* Binaural ear tubes */}
      <path
        d="M17.5 14V25C17.5 32.8 23.4 38 30.5 38C37.6 38 43.5 32.8 43.5 25V14"
        stroke={`url(#steth-metal-${uid})`}
        strokeWidth="3.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Crisp inner specular rim on binaurals */}
      <path
        d="M17.5 16.5V24.5C17.5 29.8 21.2 34.2 26.2 35.8"
        stroke="#fffbeb"
        strokeOpacity="0.55"
        strokeWidth="1.1"
        strokeLinecap="round"
      />

      {/* Sculpted eartips */}
      <circle cx="17.5" cy="13" r="3" fill="#fef3c7" stroke="#b45309" strokeWidth="1.2" />
      <circle cx="43.5" cy="13" r="3" fill="#fef3c7" stroke="#b45309" strokeWidth="1.2" />

      {/* Y-junction collar */}
      <rect x="28.3" y="36.2" width="4.4" height="4.8" rx="2.2" fill="#fde68a" stroke="#92400e" strokeWidth="0.9" />

      {/* Flexible stem curving gracefully to chestpiece */}
      <path
        d="M30.5 40.5V44.2C30.5 50.4 35.4 54.4 41.5 54.4C47.5 54.4 51.8 49.8 51.8 44.2V40.5"
        stroke={`url(#steth-tube-${uid})`}
        strokeWidth="3.8"
        strokeLinecap="round"
      />

      {/* Diaphragm chestpiece */}
      <circle
        cx="51.8"
        cy="34.5"
        r="7.2"
        fill={`url(#steth-bell-${uid})`}
        stroke="#fef3c7"
        strokeWidth="1.4"
      />
      <circle cx="51.8" cy="34.5" r="3.9" fill="#0b1220" stroke="#fde68a" strokeWidth="1.1" />
      {/* Micro ECG pulse inside chestpiece */}
      <path
        d="M49.1 34.6H50.4L51.1 32.8L52.1 36.4L52.8 34.6H54.4"
        stroke="#fde047"
        strokeWidth="1.15"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Delicate 4-point Champagne Sparkles */}
      <path
        d="M12.5 41.5L13.7 44.7L16.9 45.9L13.7 47.1L12.5 50.3L11.3 47.1L8.1 45.9L11.3 44.7L12.5 41.5Z"
        fill="#fef3c7"
        className="animate-sparkle"
      />
      <path
        d="M52.5 10.5L53.3 12.6L55.4 13.4L53.3 14.2L52.5 16.3L51.7 14.2L49.6 13.4L51.7 12.6L52.5 10.5Z"
        fill="#fde047"
        className="animate-sparkle"
        style={{ animationDelay: '0.9s' }}
      />
    </svg>
  );
};
