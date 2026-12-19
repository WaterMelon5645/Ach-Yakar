import React, { useId } from 'react';
import { AvatarMood, PatientVisualProfile } from '../types/game';

interface PatientAvatarProps {
  mood: AvatarMood;
  profile: PatientVisualProfile;
  /** 0..100 stability — below 40% progressively escalates visual distress! */
  stability?: number;
  deteriorated?: boolean;
  critical?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  sm: 34,
  md: 46,
  lg: 56,
};

export const PatientAvatar: React.FC<PatientAvatarProps> = ({
  mood,
  profile,
  stability = 100,
  deteriorated = false,
  critical = false,
  size = 'md',
  className = '',
}) => {
  const gradId = useId();
  const px = SIZE_MAP[size];
  const isArrest = mood === 'arrest';
  const isLowStability = !isArrest && stability < 40;
  const isVeryLowStability = !isArrest && stability < 22;

  // Escalate facial expression dynamically below 40% stability!
  const effectiveMood: AvatarMood = isArrest
    ? 'arrest'
    : isVeryLowStability
      ? 'chest_pain'
      : isLowStability && mood === 'calm'
        ? 'sweaty'
        : mood;

  const showSweat =
    effectiveMood === 'sweaty' ||
    effectiveMood === 'chest_pain' ||
    isLowStability ||
    (deteriorated && !isArrest);
  const showHeavySweat = isLowStability || deteriorated;
  const showDizzy = effectiveMood === 'dizzy' || isLowStability;
  const showChestPain = effectiveMood === 'chest_pain';

  const bgGradient = isArrest
    ? ['#450a0a', '#1f0707']
    : isVeryLowStability || critical
      ? ['#5c1212', '#20090a']
      : isLowStability || deteriorated
        ? ['#451a03', '#1c0f07']
        : effectiveMood === 'calm'
          ? ['#064e3b', '#0b1e23']
          : ['#1e293b', '#0f172a'];

  // Subtle pallor when critically unstable (< 40%) or unconscious
  const skin = isArrest ? '#cbd5e1' : isVeryLowStability ? '#e2c4b4' : profile.skinTone;

  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 select-none ${className}`}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={gradId} cx="50%" cy="35%" r="70%">
          <stop offset="0%" stopColor={bgGradient[0]} />
          <stop offset="100%" stopColor={bgGradient[1]} />
        </radialGradient>
      </defs>

      {/* Circular portrait frame */}
      <circle
        cx="32"
        cy="32"
        r="30"
        fill={`url(#${gradId})`}
        stroke={
          isArrest || isVeryLowStability
            ? '#ef4444'
            : isLowStability || deteriorated || critical
              ? '#f59e0b'
              : effectiveMood === 'calm'
                ? '#22c55e'
                : '#38bdf8'
        }
        strokeWidth="2.5"
      />

      {/* Hospital gown / shoulders */}
      <path
        d="M12 58C14 47 21 43 32 43C43 43 50 47 52 58"
        fill={isArrest ? '#334155' : profile.shirtColor}
      />
      <path d="M26 43L32 51L38 43" fill="#e2e8f0" fillOpacity="0.22" />

      {/* Neck & Ears */}
      <rect x="28" y="37" width="8" height="8" rx="3" fill={skin} />
      <circle cx="18" cy="29" r="3.4" fill={skin} />
      <circle cx="46" cy="29" r="3.4" fill={skin} />

      {/* Head */}
      <rect x="19" y="14" width="26" height="27" rx="12" fill={skin} />

      {/* Distress flush / pallor tint under eyes below 40% */}
      {isLowStability && !isArrest && (
        <>
          <ellipse cx="24" cy="31" rx="3.2" ry="1.8" fill="#f43f5e" fillOpacity="0.34" />
          <ellipse cx="40" cy="31" rx="3.2" ry="1.8" fill="#f43f5e" fillOpacity="0.34" />
        </>
      )}

      {/* Hair styles */}
      {profile.hairStyle === 0 && (
        <path
          d="M18 24C18 14 25 10 32 10C39 10 46 14 46 24C44 19 39 17 32 17C25 17 20 19 18 24Z"
          fill={profile.hairColor}
        />
      )}
      {profile.hairStyle === 1 && (
        <path
          d="M17 26C17 13 24 9 32 9C40 9 47 13 47 26C47 30 46 33 45 34C44 25 43 18 32 18C21 18 20 25 19 34C18 33 17 30 17 26Z"
          fill={profile.hairColor}
        />
      )}
      {profile.hairStyle === 2 && (
        <g fill={profile.hairColor}>
          <circle cx="24" cy="14" r="5" />
          <circle cx="32" cy="12" r="5.5" />
          <circle cx="40" cy="14" r="5" />
          <circle cx="20" cy="19" r="3.8" />
          <circle cx="44" cy="19" r="3.8" />
        </g>
      )}
      {profile.hairStyle === 3 && (
        <path
          d="M19 22C20 13 26 11 32 11C38 11 44 13 45 22C42 18 36 16 28 17C24 17.5 21 19.5 19 22Z"
          fill={profile.hairColor}
        />
      )}

      {/* Eyes & Brows by effective clinical mood */}
      {effectiveMood === 'calm' && (
        <>
          <circle cx="26.5" cy="26.5" r="2.1" fill="#0f172a" />
          <circle cx="37.5" cy="26.5" r="2.1" fill="#0f172a" />
          <circle cx="27.2" cy="25.8" r="0.7" fill="#ffffff" />
          <circle cx="38.2" cy="25.8" r="0.7" fill="#ffffff" />
          <path d="M23.5 22.5Q26.5 21 29.5 22.5" stroke="#1e293b" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M34.5 22.5Q37.5 21 40.5 22.5" stroke="#1e293b" strokeWidth="1.5" strokeLinecap="round" />
          <path
            d="M27.5 33.5Q32 37 36.5 33.5"
            stroke="#7c2d12"
            strokeWidth="2"
            strokeLinecap="round"
            fill="none"
          />
          <circle cx="23.5" cy="31" r="2.1" fill="#fb7185" fillOpacity="0.28" />
          <circle cx="40.5" cy="31" r="2.1" fill="#fb7185" fillOpacity="0.28" />
        </>
      )}

      {effectiveMood === 'sweaty' && (
        <>
          <circle cx="26.5" cy="26.5" r="2.9" fill="#ffffff" />
          <circle cx="37.5" cy="26.5" r="2.9" fill="#ffffff" />
          <circle cx="26.5" cy="26.5" r="1.4" fill="#0f172a" />
          <circle cx="37.5" cy="26.5" r="1.4" fill="#0f172a" />
          <path d="M23 23L29.5 20.8" stroke="#1e293b" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M41 23L34.5 20.8" stroke="#1e293b" strokeWidth="1.7" strokeLinecap="round" />
          {isLowStability ? (
            <ellipse cx="32" cy="35" rx="3.4" ry="2.4" fill="#7c2d12" />
          ) : (
            <path
              d="M27 34.5Q29.5 32.5 32 34.5T37 34.5"
              stroke="#7c2d12"
              strokeWidth="1.8"
              strokeLinecap="round"
              fill="none"
            />
          )}
        </>
      )}

      {effectiveMood === 'dizzy' && (
        <>
          <circle cx="26.5" cy="26.5" r="2.8" stroke="#0f172a" strokeWidth="1.5" fill="#f8fafc" />
          <circle cx="26.5" cy="26.5" r="0.9" fill="#0f172a" />
          <circle cx="37.5" cy="26.5" r="2.8" stroke="#0f172a" strokeWidth="1.5" fill="#f8fafc" />
          <circle cx="37.5" cy="26.5" r="0.9" fill="#0f172a" />
          <path d="M23 22.5Q26.5 20.5 29.5 22.5" stroke="#1e293b" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M34.5 22.5Q37.5 20.5 41 22.5" stroke="#1e293b" strokeWidth="1.4" strokeLinecap="round" />
          <ellipse cx="32" cy="34.8" rx="3.2" ry="2.4" fill="#7c2d12" />
        </>
      )}

      {effectiveMood === 'chest_pain' && (
        <>
          <path d="M23.5 24.5L29 26.8L23.5 29" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M40.5 24.5L35 26.8L40.5 29" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <path
            d="M26.5 35.5Q32 31.2 37.5 35.5"
            stroke="#7c2d12"
            strokeWidth="2.2"
            strokeLinecap="round"
            fill="none"
          />
        </>
      )}

      {isArrest && (
        <>
          <path d="M24 24.5L28.5 28.5M28.5 24.5L24 28.5" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" />
          <path d="M35.5 24.5L40 28.5M40 24.5L35.5 28.5" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" />
          <path
            d="M24 31C24 29 27.5 28 32 28C36.5 28 40 29 40 31L38.5 38.5C38 40.5 35.5 41.5 32 41.5C28.5 41.5 26 40.5 25.5 38.5L24 31Z"
            fill="#38bdf8"
            fillOpacity="0.45"
            stroke="#bae6fd"
            strokeWidth="1.6"
          />
          <line x1="19" y1="33" x2="24.5" y2="33" stroke="#bae6fd" strokeWidth="1.3" />
          <line x1="39.5" y1="33" x2="45" y2="33" stroke="#bae6fd" strokeWidth="1.3" />
          <circle cx="32" cy="35" r="2.2" fill="#e0f2fe" />
          {/* Cardiac arrest mini red alert badge */}
          <circle cx="51" cy="14" r="7.5" fill="#ef4444" stroke="#fecaca" strokeWidth="1.5" />
          <path d="M47 14H49.5L50.5 11L52 17L53 14H55" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}

      {profile.hasGlasses && !isArrest && (
        <g stroke="#e2e8f0" strokeWidth="1.3" fill="none" opacity="0.85">
          <rect x="22.5" y="23.5" width="7.8" height="6" rx="2" />
          <rect x="33.7" y="23.5" width="7.8" height="6" rx="2" />
          <line x1="30.3" y1="26.5" x2="33.7" y2="26.5" />
        </g>
      )}

      {/* Primary sweat drop */}
      {showSweat && (
        <path
          d="M46.5 16.5C46.5 16.5 43.5 20.5 43.5 22.3C43.5 23.9 44.8 25.1 46.5 25.1C48.2 25.1 49.5 23.9 49.5 22.3C49.5 20.5 46.5 16.5 46.5 16.5Z"
          fill="#38bdf8"
          stroke="#e0f2fe"
          strokeWidth="0.9"
        />
      )}

      {/* Secondary heavy distress sweat drop (<40% stability!) */}
      {showHeavySweat && !isArrest && (
        <path
          d="M17.5 18.5C17.5 18.5 15.2 21.8 15.2 23.2C15.2 24.5 16.2 25.5 17.5 25.5C18.8 25.5 19.8 24.5 19.8 23.2C19.8 21.8 17.5 18.5 17.5 18.5Z"
          fill="#7dd3fc"
          stroke="#e0f2fe"
          strokeWidth="0.8"
        />
      )}

      {/* Dizzy stars/halo */}
      {showDizzy && !isArrest && (
        <g stroke="#fbbf24" strokeWidth="1.4" strokeLinecap="round" fill="none">
          <ellipse cx="32" cy="10" rx="11" ry="3" strokeDasharray="4 3" />
          <path d="M16 14L18 16M18 14L16 16" />
          <path d="M46 13L48 15M48 13L46 15" />
        </g>
      )}

      {/* Hand clutching chest + pain sparks */}
      {showChestPain && (
        <g>
          <circle cx="34" cy="51" r="4.5" fill={skin} stroke="#7c2d12" strokeWidth="1.1" />
          <path d="M41 47L45 44M42 51L47 50M23 47L19 44" stroke="#ef4444" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
};
