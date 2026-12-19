import React, { useEffect, useId, useState } from 'react';
import { AvatarConfig, AvatarExpression } from '../types/platform';

export const USER_SKIN_TONES = [
  '#fde1c8',
  '#f4c6a0',
  '#e0a87b',
  '#c18457',
  '#945c39',
  '#633b22',
];

export const USER_HAIR_COLORS = [
  '#0f172a',
  '#3f2305',
  '#78350f',
  '#c2410c',
  '#eab308',
  '#cbd5e1',
  '#0ea5e9',
  '#be185d',
];

export const USER_HAIR_LABELS = [
  'קצר',
  'קוצים',
  'תלתלים',
  'קוקו גבוה',
  'גולגול',
  'ארוך חלק',
  'קארה',
  'קרחת',
  'כובע ניתוח',
  'כיפה',
  'חיג׳אב',
];

export const USER_FACIAL_LABELS = [
  'נקי',
  'זיפים',
  'זקן מלא',
  'שפם',
  'נמשים',
  'סומק',
];

export const USER_LIPSTICK_COLORS: { label: string; color: string | null }[] = [
  { label: 'ללא', color: null },
  { label: 'ורוד', color: '#f472b6' },
  { label: 'אדום', color: '#dc2626' },
  { label: 'בורדו', color: '#881337' },
];

export const USER_GLASSES_LABELS = [
  'ללא',
  'עגולים',
  'מרובעים',
  'מגן קליני',
  'טייסים',
  'רטרו',
  'ד״ר יגאל',
  'ורוד-ניאון',
];

export interface OutfitPreset {
  label: string;
  kind: 'scrubs' | 'doctor_coat' | 'hoodie' | 'tshirt' | 'sweater';
  primary: string;
  secondary: string;
}

export const USER_OUTFITS: OutfitPreset[] = [
  { label: 'תכלת פנימית', kind: 'scrubs', primary: '#0284c7', secondary: '#7dd3fc' },
  { label: 'ירוק ניתוח', kind: 'scrubs', primary: '#059669', secondary: '#6ee7b7' },
  { label: 'כחול מיון', kind: 'scrubs', primary: '#1e3a8a', secondary: '#93c5fd' },
  { label: 'בורדו', kind: 'scrubs', primary: '#9f1239', secondary: '#fda4af' },
  { label: 'סגול לילך', kind: 'scrubs', primary: '#7c3aed', secondary: '#ddd6fe' },
  { label: 'שחור-אפור', kind: 'scrubs', primary: '#334155', secondary: '#94a3b8' },
  { label: 'חלוק רופא', kind: 'doctor_coat', primary: '#f8fafc', secondary: '#1e293b' },
  { label: 'קפוצ׳ון', kind: 'hoodie', primary: '#4f46e5', secondary: '#c7d2fe' },
  { label: 'טישירט', kind: 'tshirt', primary: '#ea580c', secondary: '#fed7aa' },
  { label: 'סוודר חמים', kind: 'sweater', primary: '#b45309', secondary: '#fde68a' },
  { label: 'אח יקר VIP', kind: 'scrubs', primary: '#111827', secondary: '#fbbf24' },
  { label: 'ט״נ אולטרה', kind: 'scrubs', primary: '#1e1b4b', secondary: '#38bdf8' },
];

export const USER_GEAR_LABELS = [
  'סטטוסקופ',
  'תג סטודנט',
  'מסכה סנטר',
  'עט-פנס',
  'קפה מיון',
  'ללא',
];

export const USER_BG_THEMES: { label: string; from: string; to: string; ring: string }[] = [
  { label: 'כהה קלאסי', from: '#1b2d44', to: '#080d16', ring: '#34d399' },
  { label: 'ירוק מוניטור', from: '#047857', to: '#022c22', ring: '#22c55e' },
  { label: 'תכלת מיון', from: '#0284c7', to: '#082f49', ring: '#38bdf8' },
  { label: 'סגול לילה', from: '#6d28d9', to: '#1e1b4b', ring: '#c084fc' },
  { label: 'שקיעה', from: '#ea580c', to: '#431407', ring: '#fb923c' },
  { label: 'ורוד-לילך', from: '#be185d', to: '#3b0764', ring: '#f472b6' },
  { label: 'זהב', from: '#b45309', to: '#291504', ring: '#fbbf24' },
  { label: 'שמיים', from: '#0ea5e9', to: '#1e3a8a', ring: '#7dd3fc' },
  { label: 'הילת אח יקר', from: '#d97706', to: '#0b1120', ring: '#fef08a' },
];

/** Pure cel-shading color helpers: soft colored outlines & shadows (zero harsh #000 strokes!) */
function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function toHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

function darkenHex(hex: string, amount: number): string {
  const [r, g, b] = parseHex(hex);
  const k = 1 - amount;
  // Slightly cool-warm shift keeps cel shadows vivid instead of muddy gray
  return toHex(r * k, g * (k * 0.96), b * (k * 0.94));
}

function lightenHex(hex: string, amount: number): string {
  const [r, g, b] = parseHex(hex);
  return toHex(r + (255 - r) * amount, g + (255 - g) * amount, b + (255 - b) * amount);
}

export interface UserAvatarProps {
  config: AvatarConfig;
  size?: number;
  className?: string;
  /** Emotional state rendered on brows, eyes, mouth & comic accents */
  expression?: AvatarExpression;
  /** Subtle idle breathing + natural random 3–5s blink (respects prefers-reduced-motion) */
  animated?: boolean;
  /** Visually equips luxury Littmann stethoscope around neck during run */
  littmannEquipped?: boolean;
  /** Circle medallion (default) or rounded square (compact HUD portrait) */
  shape?: 'circle' | 'rounded';
}

/**
 * v3.0 Cel-Shaded Modular ER Character Avatar:
 * - Full half-body proportions (head, neck, shoulders, V-neck collar, cloth folds & chest name tag)
 * - Soft color-matched cel-shaded strokes, under-chin shadow, hairline shadow & hair/lens specular sheen
 * - Expressive eyes with iris, pupil, dual catchlights & separate eyebrows across 5 moods
 * - Natural randomized 3–5s blink + gentle breathing (honors prefers-reduced-motion)
 * - 100% backwards-compatible with all existing v1/v2 localStorage & Firestore AvatarConfig profiles
 */
export const UserAvatar: React.FC<UserAvatarProps> = ({
  config,
  size = 44,
  className = '',
  expression = 'calm',
  animated = true,
  littmannEquipped = false,
  shape = 'circle',
}) => {
  const uid = useId();
  const [blinking, setBlinking] = useState(false);

  // Natural randomized eye blink every 3–5s (paused if prefers-reduced-motion or expression === 'happy')
  useEffect(() => {
    if (!animated || expression === 'happy') {
      setBlinking(false);
      return;
    }
    if (
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    let blinkStartTimer: number | null = null;
    let blinkEndTimer: number | null = null;
    let alive = true;

    const scheduleNextBlink = () => {
      const delay = 3000 + Math.random() * 2000;
      blinkStartTimer = window.setTimeout(() => {
        if (!alive) return;
        setBlinking(true);
        blinkEndTimer = window.setTimeout(() => {
          if (!alive) return;
          setBlinking(false);
          scheduleNextBlink();
        }, 140);
      }, delay);
    };

    scheduleNextBlink();
    return () => {
      alive = false;
      if (blinkStartTimer) window.clearTimeout(blinkStartTimer);
      if (blinkEndTimer) window.clearTimeout(blinkEndTimer);
    };
  }, [animated, expression]);

  const skin = USER_SKIN_TONES[config.skin] ?? USER_SKIN_TONES[1];
  const skinShadow = darkenHex(skin, 0.16);
  const skinDeepShadow = darkenHex(skin, 0.25);
  const skinStroke = darkenHex(skin, 0.38);

  const hairColor = USER_HAIR_COLORS[config.hairColor] ?? USER_HAIR_COLORS[1];
  const hairShadow = darkenHex(hairColor, 0.26);
  const hairHighlight = lightenHex(hairColor, 0.36);
  const hairStroke = darkenHex(hairColor, 0.44);
  const browColor = hairColor === '#cbd5e1' ? '#475569' : darkenHex(hairColor, 0.18);

  const outfit = USER_OUTFITS[config.outfit] ?? USER_OUTFITS[0];
  const outfitShadow =
    outfit.kind === 'doctor_coat' ? '#cbd5e1' : darkenHex(outfit.primary, 0.24);
  const outfitStroke =
    outfit.kind === 'doctor_coat' ? '#64748b' : darkenHex(outfit.primary, 0.42);
  const outfitHighlight =
    outfit.kind === 'doctor_coat' ? '#ffffff' : lightenHex(outfit.primary, 0.22);

  const bg = USER_BG_THEMES[config.bg] ?? USER_BG_THEMES[0];
  const lipstick = USER_LIPSTICK_COLORS[config.lipstick]?.color ?? null;

  const isGoldSteth = config.accessory === 'gold_steth';
  const hasCrown = config.accessory === 'crown';
  const hasLightning = config.accessory === 'lightning';
  const hasCoffee5 = config.accessory === 'coffee5';

  const ringStroke = hasCrown
    ? '#fbbf24'
    : isGoldSteth || littmannEquipped
      ? '#f59e0b'
      : hasLightning
        ? '#38bdf8'
        : hasCoffee5
          ? '#fb923c'
          : bg.ring;

  const showStethoscope = config.gear === 0 || isGoldSteth || littmannEquipped;
  const isHijab = config.hair === 10;
  const isRounded = shape === 'rounded';

  // Eye rendering helpers for all 5 expressions
  const irisColor = config.skin >= 4 ? '#1e130c' : '#2d1e14';
  const showSparkleEyes = expression === 'hyped';
  const isHappySquint = expression === 'happy';
  const isStressed = expression === 'stressed';
  const isOops = expression === 'oops';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 select-none ${className}`}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`uav-bg-${uid}`} cx="38%" cy="24%" r="76%">
          <stop offset="0%" stopColor={lightenHex(bg.from, 0.14)} />
          <stop offset="55%" stopColor={bg.from} />
          <stop offset="100%" stopColor={bg.to} />
        </radialGradient>
        <linearGradient id={`uav-rim-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={lightenHex(ringStroke, 0.35)} />
          <stop offset="55%" stopColor={ringStroke} />
          <stop offset="100%" stopColor={darkenHex(ringStroke, 0.25)} />
        </linearGradient>
        <linearGradient id={`uav-littmann-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="50%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
        <clipPath id={`uav-clip-${uid}`}>
          {isRounded ? (
            <rect x="3" y="3" width="74" height="74" rx="16" />
          ) : (
            <circle cx="40" cy="40" r="36.4" />
          )}
        </clipPath>
      </defs>

      {/* Portrait Frame Background */}
      {isRounded ? (
        <rect x="2.5" y="2.5" width="75" height="75" rx="16.5" fill={`url(#uav-bg-${uid})`} />
      ) : (
        <circle cx="40" cy="40" r="37.2" fill={`url(#uav-bg-${uid})`} />
      )}

      {/* Soft top-left ambient studio highlight */}
      <g clipPath={`url(#uav-clip-${uid})`}>
        <ellipse
          cx="22"
          cy="14"
          rx="26"
          ry="16"
          fill="#ffffff"
          fillOpacity="0.08"
          transform="rotate(-18 22 14)"
        />

        {/* Subtle animated breathing wrapper for torso + head */}
        <g className={animated ? 'avatar-idle-breathe' : ''}>
          {/* ================= BACK HAIR LAYERS ================= */}
          {config.hair === 3 && (
            <g>
              <circle
                cx="56.5"
                cy="19"
                r="6.2"
                fill={hairColor}
                stroke={hairStroke}
                strokeWidth="1.4"
              />
              <path
                d="M56 19.5C64 22.5 67 34.5 62.5 49C59 44 57 35 54 27Z"
                fill={hairColor}
                stroke={hairStroke}
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
              <path
                d="M58 23C62 28 63 36 61 44"
                stroke={hairHighlight}
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeOpacity="0.4"
              />
            </g>
          )}
          {config.hair === 4 && (
            <g>
              <circle
                cx="40"
                cy="13"
                r="7.8"
                fill={hairColor}
                stroke={hairStroke}
                strokeWidth="1.4"
              />
              <path
                d="M35.5 10.5C37.5 8.5 41.5 8.5 43.5 10.2"
                stroke={hairHighlight}
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeOpacity="0.45"
              />
            </g>
          )}
          {config.hair === 5 && (
            <g>
              <path
                d="M19.5 34C19.5 15.5 27.5 12 40 12C52.5 12 60.5 15.5 60.5 34C60.5 46 58.5 55.5 56.5 63H23.5C21.5 55.5 19.5 46 19.5 34Z"
                fill={hairShadow}
                stroke={hairStroke}
                strokeWidth="1.5"
              />
            </g>
          )}
          {config.hair === 6 && (
            <path
              d="M21 34C21 16.5 28 12.5 40 12.5C52 12.5 59 16.5 59 34C59 42 56.5 48 53.5 51H26.5C23.5 48 21 42 21 34Z"
              fill={hairShadow}
              stroke={hairStroke}
              strokeWidth="1.5"
            />
          )}
          {isHijab && (
            <path
              d="M18.5 34C18.5 16 27.5 11.5 40 11.5C52.5 11.5 61.5 16 61.5 34C61.5 46.5 59.5 57 57.5 66H22.5C20.5 57 18.5 46.5 18.5 34Z"
              fill={hairShadow}
              stroke={hairStroke}
              strokeWidth="1.5"
            />
          )}

          {/* ================= HALF-BODY SHOULDERS & OUTFIT ================= */}
          {outfit.kind === 'scrubs' && (
            <g>
              {/* Main torso silhouette */}
              <path
                d="M10 80C12.5 62.5 21.5 55 40 55C58.5 55 67.5 62.5 70 80Z"
                fill={outfit.primary}
                stroke={outfitStroke}
                strokeWidth="1.6"
              />
              {/* Cel shading right-side shoulder & torso shadow */}
              <path
                d="M52 56.5C61.5 59 66.8 66 69 79.2H57C56.2 69 54.8 61.5 52 56.5Z"
                fill={outfitShadow}
                fillOpacity="0.65"
              />
              {/* Subtle left shoulder rim light */}
              <path
                d="M16 67C19 60.5 24 57.5 30 56.8"
                stroke={outfitHighlight}
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeOpacity="0.42"
              />
              {/* Crisp Scrubs V-neck inner trim & overlap */}
              <path d="M31.5 55L40 66.8L48.5 55Z" fill={outfitShadow} fillOpacity="0.35" />
              <path
                d="M30.2 55.2L40 67.8L49.8 55.2"
                stroke={outfit.secondary}
                strokeWidth="2.1"
                strokeLinejoin="round"
                fill="none"
              />
              <path
                d="M36.5 63.3L43 56"
                stroke={outfitStroke}
                strokeWidth="1.1"
                strokeOpacity="0.45"
              />
              {/* Subtle cloth fold creases */}
              <path
                d="M21 68.5C22.5 71.5 24.5 73.5 26 76"
                stroke={outfitStroke}
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeOpacity="0.4"
              />
              <path
                d="M58.5 68.5C57 71.5 55.5 73.5 54 76"
                stroke={outfitStroke}
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeOpacity="0.45"
              />
            </g>
          )}

          {outfit.kind === 'doctor_coat' && (
            <g>
              <path
                d="M10 80C12.5 62.5 21.5 55 40 55C58.5 55 67.5 62.5 70 80Z"
                fill={outfit.primary}
                stroke={outfitStroke}
                strokeWidth="1.6"
              />
              {/* Cel shadow on right side of white coat */}
              <path
                d="M52 56.5C61.5 59 66.8 66 69 79.2H57C56.2 69 54.8 61.5 52 56.5Z"
                fill={outfitShadow}
                fillOpacity="0.52"
              />
              {/* Dark inner shirt V */}
              <path d="M32 55L40 74.5L48 55Z" fill={outfit.secondary} />
              <path d="M35.5 55L40 64L44.5 55" fill="#334155" fillOpacity="0.55" />
              {/* Structured Doctor Coat Lapels */}
              <path
                d="M32 55L26 63.5L32.2 66L36.5 74.5"
                fill="#f1f5f9"
                stroke="#94a3b8"
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
              <path
                d="M48 55L54 63.5L47.8 66L43.5 74.5"
                fill="#e2e8f0"
                stroke="#94a3b8"
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
            </g>
          )}

          {outfit.kind === 'hoodie' && (
            <g>
              <path
                d="M10 80C12.5 62.5 21.5 55 40 55C58.5 55 67.5 62.5 70 80Z"
                fill={outfit.primary}
                stroke={outfitStroke}
                strokeWidth="1.6"
              />
              <path
                d="M52 56.5C61.5 59 66.8 66 69 79.2H57C56.2 69 54.8 61.5 52 56.5Z"
                fill={outfitShadow}
                fillOpacity="0.6"
              />
              {/* Layered cozy hood cowl */}
              <path
                d="M25.5 56C29.5 62.5 34.5 64.5 40 64.5C45.5 64.5 50.5 62.5 54.5 56"
                stroke={outfitShadow}
                strokeWidth="5.2"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M26.5 55.6C30 61.5 35 63.5 40 63.5C45 63.5 50 61.5 53.5 55.6"
                stroke={outfit.secondary}
                strokeWidth="2.8"
                strokeLinecap="round"
                fill="none"
              />
              {/* Hoodie drawstrings */}
              <line x1="35.5" y1="62.8" x2="34.8" y2="73" stroke={outfit.secondary} strokeWidth="1.7" strokeLinecap="round" />
              <line x1="44.5" y1="62.8" x2="45.2" y2="73" stroke={outfit.secondary} strokeWidth="1.7" strokeLinecap="round" />
              <circle cx="34.8" cy="73.5" r="1.2" fill="#ffffff" />
              <circle cx="45.2" cy="73.5" r="1.2" fill="#ffffff" />
            </g>
          )}

          {outfit.kind === 'tshirt' && (
            <g>
              <path
                d="M10 80C12.5 62.5 21.5 55 40 55C58.5 55 67.5 62.5 70 80Z"
                fill={outfit.primary}
                stroke={outfitStroke}
                strokeWidth="1.6"
              />
              <path
                d="M52 56.5C61.5 59 66.8 66 69 79.2H57C56.2 69 54.8 61.5 52 56.5Z"
                fill={outfitShadow}
                fillOpacity="0.6"
              />
              <path
                d="M31.5 55.2Q40 63.2 48.5 55.2"
                stroke={outfit.secondary}
                strokeWidth="2.8"
                strokeLinecap="round"
                fill="none"
              />
              <rect x="20" y="68.5" width="40" height="3.2" rx="1.2" fill={outfit.secondary} fillOpacity="0.6" />
            </g>
          )}

          {outfit.kind === 'sweater' && (
            <g>
              <path
                d="M10 80C12.5 62.5 21.5 55 40 55C58.5 55 67.5 62.5 70 80Z"
                fill={outfit.primary}
                stroke={outfitStroke}
                strokeWidth="1.6"
              />
              <path
                d="M52 56.5C61.5 59 66.8 66 69 79.2H57C56.2 69 54.8 61.5 52 56.5Z"
                fill={outfitShadow}
                fillOpacity="0.6"
              />
              <path
                d="M30.5 55.2Q40 64 49.5 55.2"
                stroke={outfit.secondary}
                strokeWidth="3.2"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M20 67L25 63.8L30 67L35 63.8L40 67L45 63.8L50 67L55 63.8L60 67"
                stroke={outfit.secondary}
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeOpacity="0.58"
                fill="none"
              />
            </g>
          )}

          {/* Small Crisp Chest Name Tag (standard on scrubs/coat unless full Student ID lanyard is worn) */}
          {config.gear !== 1 && (outfit.kind === 'scrubs' || outfit.kind === 'doctor_coat') && (
            <g>
              <rect
                x="49.5"
                y="63.5"
                width="10.2"
                height="6.4"
                rx="1.5"
                fill="#f8fafc"
                stroke={outfitStroke}
                strokeWidth="0.9"
              />
              <rect x="49.5" y="63.5" width="10.2" height="1.9" rx="0.8" fill="#0ea5e9" />
              <line x1="51.3" y1="67.1" x2="57.9" y2="67.1" stroke="#334155" strokeWidth="1" strokeLinecap="round" />
              <line x1="52.4" y1="68.8" x2="57.1" y2="68.8" stroke="#94a3b8" strokeWidth="0.8" strokeLinecap="round" />
            </g>
          )}

          {/* ================= STETHOSCOPE (Classic, Prestige Gold, OR Run-Equipped Luxury Littmann!) ================= */}
          {showStethoscope && (
            <g>
              {/* Soft shadow beneath tubing */}
              <path
                d="M27.8 57.5C27.8 65.5 33.4 69.4 40 69.4C46.6 69.4 52.2 65.5 52.2 57.5"
                stroke="#0f172a"
                strokeOpacity="0.24"
                strokeWidth="4.2"
                strokeLinecap="round"
                fill="none"
              />
              {/* Acoustic tubing */}
              <path
                d="M27.8 56.5C27.8 64.5 33.4 68.4 40 68.4C46.6 68.4 52.2 64.5 52.2 56.5"
                stroke={
                  littmannEquipped
                    ? isGoldSteth
                      ? '#f59e0b'
                      : '#9f1239'
                    : isGoldSteth
                      ? '#f59e0b'
                      : '#334155'
                }
                strokeWidth={littmannEquipped || isGoldSteth ? '3.3' : '2.6'}
                strokeLinecap="round"
                fill="none"
              />
              {/* Highlight strand on tubing */}
              <path
                d="M29.4 60.5C31.2 64.8 35.2 67 40 67"
                stroke={littmannEquipped ? '#fda4af' : isGoldSteth ? '#fef08a' : '#94a3b8'}
                strokeWidth="0.95"
                strokeLinecap="round"
                strokeOpacity="0.7"
                fill="none"
              />
              {/* Binaural stem tip on left chest */}
              <circle cx="28" cy="60.5" r="1.4" fill="#e2e8f0" stroke="#475569" strokeWidth="0.7" />
              {/* Chestpiece Diaphragm (Gold/Champagne Littmann Cardiology head!) */}
              <circle
                cx="52.2"
                cy="62.6"
                r={littmannEquipped || isGoldSteth ? '4.1' : '3.0'}
                fill={
                  littmannEquipped || isGoldSteth ? `url(#uav-littmann-${uid})` : '#e2e8f0'
                }
                stroke={littmannEquipped || isGoldSteth ? '#78350f' : '#475569'}
                strokeWidth="1.2"
              />
              <circle
                cx="52.2"
                cy="62.6"
                r={littmannEquipped || isGoldSteth ? '2.0' : '1.35'}
                fill={littmannEquipped ? '#fffbeb' : isGoldSteth ? '#fef9c3' : '#94a3b8'}
              />
              {/* Specular gleam on Littmann / Gold chestpiece */}
              {(littmannEquipped || isGoldSteth) && (
                <path
                  d="M50.3 60.4L51 59.1L51.7 60.4L53 61.1L51.7 61.8L51 63.1L50.3 61.8L49 61.1Z"
                  fill="#ffffff"
                  fillOpacity="0.95"
                />
              )}
            </g>
          )}

          {/* Clinical Gear 1: Student ID Lanyard Badge */}
          {config.gear === 1 && (
            <g>
              <path d="M46.5 55.5L51.5 62" stroke="#38bdf8" strokeWidth="1.4" />
              <rect
                x="47.2"
                y="61.5"
                width="10.8"
                height="8.2"
                rx="1.6"
                fill="#f8fafc"
                stroke="#0284c7"
                strokeWidth="1.2"
              />
              <rect x="49" y="63.4" width="3.2" height="3.6" rx="0.7" fill="#0ea5e9" />
              <line x1="53.4" y1="64.5" x2="56.4" y2="64.5" stroke="#334155" strokeWidth="1" strokeLinecap="round" />
              <line x1="53.4" y1="66.6" x2="56.2" y2="66.6" stroke="#94a3b8" strokeWidth="0.9" strokeLinecap="round" />
            </g>
          )}

          {/* Clinical Gear 3: Silver Penlight in pocket */}
          {config.gear === 3 && (
            <g>
              <rect
                x="49.5"
                y="60"
                width="3.2"
                height="11.5"
                rx="1.4"
                fill="#e2e8f0"
                stroke="#475569"
                strokeWidth="0.9"
              />
              <circle cx="51.1" cy="59.6" r="1.8" fill="#fef08a" stroke="#ca8a04" strokeWidth="0.6" />
            </g>
          )}

          {/* Prestige Accessory: Lightning Pin on Chest */}
          {hasLightning && (
            <g>
              <circle cx="25.5" cy="65.5" r="6" fill="#0ea5e9" stroke="#e0f2fe" strokeWidth="1.3" />
              <path
                d="M26.5 61.2L23.1 66.2H25.7L24.7 69.8L28.4 64.8H25.8L26.5 61.2Z"
                fill="#fde047"
              />
            </g>
          )}

          {/* ================= NECK + CAST UNDER-CHIN SHADOW ================= */}
          <path
            d="M34.5 48H45.5V56.8C45.5 59.5 43 61.4 40 61.4C37 61.4 34.5 59.5 34.5 56.8V48Z"
            fill={skin}
            stroke={skinStroke}
            strokeWidth="1.4"
          />
          {/* Rich cel cast shadow from chin onto neck */}
          <path
            d="M35.2 49.5C37.5 52.8 42.5 52.8 44.8 49.5V54.6C42.2 56.4 37.8 56.4 35.2 54.6V49.5Z"
            fill={skinDeepShadow}
            fillOpacity="0.68"
          />

          {/* Hijab front neck drape with fold shadow */}
          {isHijab && (
            <g>
              <path
                d="M23.5 45C26 56.5 33 60.5 40 60.5C47 60.5 54 56.5 56.5 45C51.5 51 46 53.5 40 53.5C34 53.5 28.5 51 23.5 45Z"
                fill={hairColor}
                stroke={hairStroke}
                strokeWidth="1.4"
              />
              <path
                d="M29 52.5C33.5 56.2 46.5 56.2 51 52.5"
                stroke={hairHighlight}
                strokeWidth="1.2"
                strokeOpacity="0.32"
                fill="none"
              />
            </g>
          )}

          {/* ================= EARS (with inner ear fold) ================= */}
          {!isHijab && (
            <>
              <g>
                <ellipse cx="23.4" cy="37.5" rx="3.9" ry="4.8" fill={skin} stroke={skinStroke} strokeWidth="1.4" />
                <path d="M23.6 35.5C22.2 36.2 22.2 38.8 23.6 39.4" stroke={skinDeepShadow} strokeWidth="1.1" strokeLinecap="round" />
              </g>
              <g>
                <ellipse cx="56.6" cy="37.5" rx="3.9" ry="4.8" fill={skinShadow} stroke={skinStroke} strokeWidth="1.4" />
                <path d="M56.4 35.5C57.8 36.2 57.8 38.8 56.4 39.4" stroke={skinDeepShadow} strokeWidth="1.1" strokeLinecap="round" />
              </g>
            </>
          )}

          {/* ================= SCULPTED CEL-SHADED HEAD ================= */}
          <path
            d="M24.2 33.5C24.2 21.8 30.8 18 40 18C49.2 18 55.8 21.8 55.8 33.5C55.8 44.5 49.4 52 40 52C30.6 52 24.2 44.5 24.2 33.5Z"
            fill={skin}
            stroke={skinStroke}
            strokeWidth="1.5"
          />

          {/* Soft right-side cheek/jaw cel shadow */}
          <path
            d="M52 25.5C54.6 29.5 55.2 36.2 53.5 42.4C51.6 47.8 46.5 51.1 40 51.2C45.2 50 49.2 46.5 50.8 41.2C52.1 36.6 52.3 30.5 52 25.5Z"
            fill={skinShadow}
            fillOpacity="0.65"
          />

          {/* Subtle forehead hairline cast shadow */}
          {config.hair !== 7 && (
            <path
              d="M25.5 29.2C30 25.2 35 24.2 40 24.4C45 24.2 50 25.2 54.5 29.2C51.5 26.8 45.8 25.9 40 26C34.2 25.9 28.5 26.8 25.5 29.2Z"
              fill={skinDeepShadow}
              fillOpacity="0.34"
            />
          )}

          {/* Subtle warm cel nose */}
          <path
            d="M39.3 37.8C38.6 39.2 39 40.3 40.4 40.3"
            stroke={skinDeepShadow}
            strokeWidth="1.35"
            strokeLinecap="round"
            fill="none"
          />

          {/* Bald scalp specular shine */}
          {config.hair === 7 && (
            <ellipse
              cx="34.5"
              cy="22.8"
              rx="4.4"
              ry="1.7"
              fill="#ffffff"
              fillOpacity="0.34"
              transform="rotate(-14 34.5 22.8)"
            />
          )}

          {/* ================= FRONT HAIR & HEADWEAR (CEL-SHADED + HIGHLIGHT) ================= */}
          {config.hair === 0 && (
            <g>
              <path
                d="M23 30.8C23 18.2 30.5 14 40 14C49.5 14 57 18.2 57 30.8C53 25 46.8 23 40 23.2C33.2 23 27 25 23 30.8Z"
                fill={hairColor}
                stroke={hairStroke}
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
              <path
                d="M28.5 21.5C32.5 18.4 39.5 17.8 45.5 19.6"
                stroke={hairHighlight}
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeOpacity="0.36"
              />
            </g>
          )}
          {config.hair === 1 && (
            <g>
              <path
                d="M23 30.5L26.8 16.5L33 21.8L40 12.2L47 21.8L53.2 16.5L57 30.5C53 25.5 46.8 23.5 40 23.5C33.2 23.5 27 25.5 23 30.5Z"
                fill={hairColor}
                stroke={hairStroke}
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
              <path
                d="M35.5 21.5L39.6 15.6L42.5 21.2"
                stroke={hairHighlight}
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeOpacity="0.38"
              />
            </g>
          )}
          {config.hair === 2 && (
            <g fill={hairColor} stroke={hairStroke} strokeWidth="1.35">
              <circle cx="29.5" cy="18.8" r="6" />
              <circle cx="40" cy="16.2" r="6.8" />
              <circle cx="50.5" cy="18.8" r="6" />
              <circle cx="24.8" cy="25.2" r="4.5" />
              <circle cx="55.2" cy="25.2" r="4.5" />
              <path
                d="M36.5 14C38.5 12.4 41.8 12.4 43.8 14"
                stroke={hairHighlight}
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeOpacity="0.4"
                fill="none"
              />
            </g>
          )}
          {config.hair === 3 && (
            <g>
              <path
                d="M23.5 30.5C24 18.8 31 14.8 40 14.8C49 14.8 56 18.8 56.5 30.5C52.5 25 46.5 23.2 40 23.2C33.5 23.2 27.5 25 23.5 30.5Z"
                fill={hairColor}
                stroke={hairStroke}
                strokeWidth="1.5"
              />
              <path
                d="M29 21.6C33 18.8 39 18.2 45.5 20"
                stroke={hairHighlight}
                strokeWidth="2"
                strokeLinecap="round"
                strokeOpacity="0.35"
              />
            </g>
          )}
          {config.hair === 4 && (
            <g>
              <path
                d="M23.5 30.2C24 19.2 31 15.2 40 15.2C49 15.2 56 19.2 56.5 30.2C52.5 24.8 46.5 23.2 40 23.2C33.5 23.2 27.5 24.8 23.5 30.2Z"
                fill={hairColor}
                stroke={hairStroke}
                strokeWidth="1.5"
              />
              <path
                d="M29.5 21.8C33.5 19.2 40 18.6 46 20.4"
                stroke={hairHighlight}
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeOpacity="0.35"
              />
            </g>
          )}
          {config.hair === 5 && (
            <g>
              <path
                d="M23 31C23 18.5 30.5 14 40 14C49.5 14 57 18.5 57 31C53 24.8 46.8 22.8 40 23.4C33.2 22.8 27 24.8 23 31Z"
                fill={hairColor}
                stroke={hairStroke}
                strokeWidth="1.5"
              />
              <path
                d="M28.5 21.2C32.5 18.4 39.5 18 45.8 19.8"
                stroke={hairHighlight}
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeOpacity="0.38"
              />
            </g>
          )}
          {config.hair === 6 && (
            <g>
              <path
                d="M23 32.5C23 18.5 30.5 14.2 40 14.2C49.5 14.2 57 18.5 57 32.5C53.5 25.8 47 23.5 40 23.8C33 23.5 26.5 25.8 23 32.5Z"
                fill={hairColor}
                stroke={hairStroke}
                strokeWidth="1.5"
              />
              <path
                d="M28.5 21.8C32.5 19 39.5 18.5 45.8 20.2"
                stroke={hairHighlight}
                strokeWidth="2"
                strokeLinecap="round"
                strokeOpacity="0.35"
              />
            </g>
          )}
          {config.hair === 8 && (
            <g>
              <path
                d="M22.8 28.5C23.4 17.5 30.8 13.8 40 13.8C49.2 13.8 56.6 17.5 57.2 28.5Z"
                fill={hairColor}
                stroke={hairStroke}
                strokeWidth="1.5"
              />
              <rect
                x="22.4"
                y="25.2"
                width="35.2"
                height="4.2"
                rx="1.8"
                fill={lightenHex(hairColor, 0.2)}
                stroke={hairStroke}
                strokeWidth="1.1"
              />
              <path
                d="M38 19H42M40 17V21"
                stroke="#ffffff"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeOpacity="0.92"
              />
            </g>
          )}
          {config.hair === 9 && (
            <g>
              <path
                d="M23.2 30.8C23.6 19.5 30.8 15.8 40 15.8C49.2 15.8 56.4 19.5 56.8 30.8C53 25.5 46.8 23.5 40 23.5C33.2 23.5 27 25.5 23.2 30.8Z"
                fill={hairColor}
                stroke={hairStroke}
                strokeWidth="1.4"
              />
              <path
                d="M29 19.8C31 14 49 14 51 19.8C45.2 17.6 34.8 17.6 29 19.8Z"
                fill="#f8fafc"
                stroke="#0284c7"
                strokeWidth="1.4"
              />
            </g>
          )}
          {isHijab && (
            <g>
              <path
                d="M23 32.5C23 19.2 30 14.5 40 14.5C50 14.5 57 19.2 57 32.5C53.2 24.5 47.2 22 40 22C32.8 22 26.8 24.5 23 32.5Z"
                fill={hairColor}
                stroke={hairStroke}
                strokeWidth="1.5"
              />
              <path
                d="M28.5 21C32.8 18.2 40 17.6 46.5 19.6"
                stroke={hairHighlight}
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeOpacity="0.32"
              />
            </g>
          )}

          {/* ================= FACIAL DETAILS (Beard, Stubble, Mustache, Freckles, Blush) ================= */}
          {config.facial === 1 && (
            <path
              d="M25.5 41.2C25.5 48.2 32 52 40 52C48 52 54.5 48.2 54.5 41.2C51.2 46.2 46 48.3 40 48.3C34 48.3 28.8 46.2 25.5 41.2Z"
              fill={hairColor}
              fillOpacity="0.3"
            />
          )}
          {config.facial === 2 && (
            <path
              d="M24.8 39C24.8 48.8 31.8 53.4 40 53.4C48.2 53.4 55.2 48.8 55.2 39C52 44.8 46.5 47.8 40 47.8C33.5 47.8 28 44.8 24.8 39Z"
              fill={hairColor}
              fillOpacity="0.88"
              stroke={hairStroke}
              strokeWidth="1.1"
            />
          )}
          {config.facial === 3 && (
            <path
              d="M32.8 42.6Q36.5 39.6 40 41.5Q43.5 39.6 47.2 42.6"
              stroke={hairColor}
              strokeWidth="2.9"
              strokeLinecap="round"
              fill="none"
            />
          )}
          {config.facial === 4 && (
            <g fill="#9a3412" fillOpacity="0.54">
              <circle cx="29.5" cy="39.2" r="0.9" />
              <circle cx="32" cy="40.4" r="0.85" />
              <circle cx="30.6" cy="41.7" r="0.8" />
              <circle cx="50.5" cy="39.2" r="0.9" />
              <circle cx="48" cy="40.4" r="0.85" />
              <circle cx="49.4" cy="41.7" r="0.8" />
            </g>
          )}
          {(config.facial === 5 || expression === 'happy' || expression === 'hyped') && (
            <g fill="#fb7185" fillOpacity={config.facial === 5 ? '0.42' : '0.3'}>
              <ellipse cx="29.8" cy="39.8" rx="3.5" ry="1.9" />
              <ellipse cx="50.2" cy="39.8" rx="3.5" ry="1.9" />
            </g>
          )}

          {/* ================= ALIVE EYES + BLINK + SEPARATE BROWS (5 EXPRESSIONS!) ================= */}
          {isHappySquint ? (
            <g stroke="#1e293b" strokeWidth="2.2" strokeLinecap="round" fill="none">
              <path d="M29.8 34.8Q33.2 30.8 36.6 34.8" />
              <path d="M43.4 34.8Q46.8 30.8 50.2 34.8" />
            </g>
          ) : (
            <g
              style={{
                transformOrigin: '40px 34.2px',
                transform: blinking ? 'scaleY(0.08)' : 'scaleY(1)',
                transition: 'transform 75ms ease-in-out',
              }}
            >
              {/* Left Eye */}
              <ellipse
                cx="33.2"
                cy="34.2"
                rx={isOops ? '3.5' : '3.3'}
                ry={isOops ? '3.7' : isStressed ? '3.3' : '3.1'}
                fill="#ffffff"
                stroke={skinStroke}
                strokeWidth="1.05"
              />
              <circle
                cx={isStressed ? '33.5' : '33.2'}
                cy="34.4"
                r={isOops ? '1.85' : '2.25'}
                fill={irisColor}
              />
              <circle cx={isStressed ? '33.5' : '33.2'} cy="34.4" r={isOops ? '1.0' : '1.25'} fill="#090d16" />
              {showSparkleEyes ? (
                <path
                  d="M32.4 32.3L33 33.4L34.1 34L33 34.6L32.4 35.7L31.8 34.6L30.7 34L31.8 33.4Z"
                  fill="#fde047"
                />
              ) : (
                <>
                  <circle cx="32.2" cy="33.2" r="0.95" fill="#ffffff" />
                  <circle cx="34.2" cy="35.3" r="0.45" fill="#ffffff" fillOpacity="0.85" />
                </>
              )}
              {/* Upper eyelid crease */}
              <path
                d="M29.8 32.6Q33.2 30.4 36.6 32.6"
                stroke={skinStroke}
                strokeWidth="1.25"
                strokeLinecap="round"
                fill="none"
              />

              {/* Right Eye */}
              <ellipse
                cx="46.8"
                cy="34.2"
                rx={isOops ? '3.5' : '3.3'}
                ry={isOops ? '3.7' : isStressed ? '3.3' : '3.1'}
                fill="#ffffff"
                stroke={skinStroke}
                strokeWidth="1.05"
              />
              <circle
                cx={isStressed ? '46.5' : '46.8'}
                cy="34.4"
                r={isOops ? '1.85' : '2.25'}
                fill={irisColor}
              />
              <circle cx={isStressed ? '46.5' : '46.8'} cy="34.4" r={isOops ? '1.0' : '1.25'} fill="#090d16" />
              {showSparkleEyes ? (
                <path
                  d="M46 32.3L46.6 33.4L47.7 34L46.6 34.6L46 35.7L45.4 34.6L44.3 34L45.4 33.4Z"
                  fill="#fde047"
                />
              ) : (
                <>
                  <circle cx="45.8" cy="33.2" r="0.95" fill="#ffffff" />
                  <circle cx="47.8" cy="35.3" r="0.45" fill="#ffffff" fillOpacity="0.85" />
                </>
              )}
              {/* Upper eyelid crease */}
              <path
                d="M43.4 32.6Q46.8 30.4 50.2 32.6"
                stroke={skinStroke}
                strokeWidth="1.25"
                strokeLinecap="round"
                fill="none"
              />

              {/* Subtle tense lower lid lines when stressed */}
              {isStressed && (
                <g stroke={skinDeepShadow} strokeWidth="0.85" strokeLinecap="round" fill="none">
                  <path d="M30.8 38.2Q33.2 37.6 35.6 38.2" />
                  <path d="M44.4 38.2Q46.8 37.6 49.2 38.2" />
                </g>
              )}
            </g>
          )}

          {/* Expressive Separate Eyebrows */}
          {expression === 'calm' && (
            <g stroke={browColor} strokeWidth="1.9" strokeLinecap="round" fill="none">
              <path d="M29.4 29.4Q33.2 27.6 37 29.3" />
              <path d="M43 29.3Q46.8 27.6 50.6 29.4" />
            </g>
          )}
          {expression === 'stressed' && (
            <g stroke={browColor} strokeWidth="2.0" strokeLinecap="round" fill="none">
              <path d="M29.2 29.9L36.8 27.8" />
              <path d="M50.8 29.9L43.2 27.8" />
            </g>
          )}
          {expression === 'hyped' && (
            <g stroke={browColor} strokeWidth="2.0" strokeLinecap="round" fill="none">
              <path d="M29.2 28.4Q33.2 25.8 37 28.4" />
              <path d="M43 28.8Q46.8 25.4 50.8 27.6" />
            </g>
          )}
          {expression === 'oops' && (
            <g stroke={browColor} strokeWidth="1.9" strokeLinecap="round" fill="none">
              <path d="M29.2 27.8Q33.2 25.4 36.8 28.1" />
              <path d="M43.2 28.8Q46.8 26.2 50.8 27.4" />
            </g>
          )}
          {expression === 'happy' && (
            <g stroke={browColor} strokeWidth="1.9" strokeLinecap="round" fill="none">
              <path d="M29.5 28.2Q33.2 26.2 36.8 28.2" />
              <path d="M43.2 28.2Q46.8 26.2 50.5 28.2" />
            </g>
          )}

          {/* ================= MOUTH / OPTIONAL LIPSTICK (5 EXPRESSIONS!) ================= */}
          {expression === 'calm' && (
            lipstick ? (
              <g>
                <path d="M34.6 44Q40 48.6 45.4 44Q40 45.2 34.6 44Z" fill={lipstick} />
                <path d="M35 44Q40 47.6 45 44" stroke={darkenHex(lipstick, 0.25)} strokeWidth="1.1" strokeLinecap="round" fill="none" />
              </g>
            ) : (
              <path d="M35 44.2Q40 48 45 44.2" stroke={darkenHex(skinStroke, 0.15)} strokeWidth="2.05" strokeLinecap="round" fill="none" />
            )
          )}
          {expression === 'stressed' && (
            <path
              d="M35.5 46.2Q37.8 44.2 40 45.2Q42.2 46.2 44.5 44.6"
              stroke={lipstick ?? darkenHex(skinStroke, 0.2)}
              strokeWidth="2.0"
              strokeLinecap="round"
              fill="none"
            />
          )}
          {(expression === 'hyped' || expression === 'happy') && (
            <g>
              <path
                d="M34 43.2C36 48.8 44 48.8 46 43.2C43 44.2 37 44.2 34 43.2Z"
                fill={lipstick ?? '#9f1239'}
                stroke={darkenHex(skinStroke, 0.22)}
                strokeWidth="1.15"
                strokeLinejoin="round"
              />
              {/* Bright teeth gleam */}
              <path
                d="M35.5 43.9C37.8 44.6 42.2 44.6 44.5 43.9C43.5 45.6 36.5 45.6 35.5 43.9Z"
                fill="#ffffff"
              />
            </g>
          )}
          {expression === 'oops' && (
            <ellipse
              cx="40"
              cy="45.6"
              rx="2.6"
              ry="3.1"
              fill={lipstick ?? '#881337'}
              stroke={darkenHex(skinStroke, 0.2)}
              strokeWidth="1.2"
            />
          )}

          {/* Cel-Shaded Sweat Drop (stressed) or Comic Surprise Accent (oops) */}
          {isStressed && (
            <g>
              <path
                d="M52.8 25.5C52.8 25.5 55.6 29.2 55.6 31.1C55.6 32.7 54.4 33.9 52.8 33.9C51.2 33.9 50 32.7 50 31.1C50 29.2 52.8 25.5 52.8 25.5Z"
                fill="#38bdf8"
                stroke="#0369a1"
                strokeWidth="1.05"
              />
              <circle cx="51.9" cy="30.6" r="0.85" fill="#e0f2fe" />
            </g>
          )}
          {isOops && (
            <g stroke="#fbbf24" strokeWidth="1.4" strokeLinecap="round">
              <line x1="56.5" y1="22.5" x2="59.5" y2="20.5" />
              <line x1="57.8" y1="25.8" x2="61.2" y2="25.4" />
            </g>
          )}

          {/* Clinical Gear 2: Surgical Mask resting under chin */}
          {config.gear === 2 && (
            <g>
              <path
                d="M27.8 49.5Q40 56.5 52.2 49.5L50.5 55.2Q40 59.8 29.5 55.2Z"
                fill="#7dd3fc"
                stroke="#0284c7"
                strokeWidth="1.15"
              />
              <line x1="31.5" y1="52.8" x2="48.5" y2="52.8" stroke="#e0f2fe" strokeWidth="0.95" strokeLinecap="round" />
            </g>
          )}

          {/* ================= GLASSES & SHADES (8 STYLES + SPECULAR SHEEN) ================= */}
          {config.glasses === 1 && (
            <g stroke="#e2e8f0" strokeWidth="1.6" fill="#ffffff" fillOpacity="0.08">
              <circle cx="33.2" cy="34.2" r="5.3" />
              <circle cx="46.8" cy="34.2" r="5.3" />
              <line x1="38.5" y1="34.2" x2="41.5" y2="34.2" />
              <line x1="30.4" y1="31.5" x2="32.4" y2="33.5" stroke="#ffffff" strokeWidth="1" strokeOpacity="0.65" />
              <line x1="44" y1="31.5" x2="46" y2="33.5" stroke="#ffffff" strokeWidth="1" strokeOpacity="0.65" />
            </g>
          )}
          {config.glasses === 2 && (
            <g stroke="#1e293b" strokeWidth="1.8" fill="#ffffff" fillOpacity="0.14">
              <rect x="27.2" y="29.8" width="11.2" height="8.2" rx="2" />
              <rect x="41.6" y="29.8" width="11.2" height="8.2" rx="2" />
              <line x1="38.4" y1="33.4" x2="41.6" y2="33.4" />
              <line x1="29.2" y1="31.5" x2="32" y2="35.8" stroke="#ffffff" strokeWidth="1.1" strokeOpacity="0.55" />
              <line x1="43.6" y1="31.5" x2="46.4" y2="35.8" stroke="#ffffff" strokeWidth="1.1" strokeOpacity="0.55" />
            </g>
          )}
          {config.glasses === 3 && (
            <g>
              <rect
                x="25.5"
                y="29"
                width="29"
                height="10.2"
                rx="3.8"
                fill="#38bdf8"
                fillOpacity="0.22"
                stroke="#38bdf8"
                strokeWidth="1.7"
              />
              <line x1="29.5" y1="31" x2="33.5" y2="37" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="1.6" strokeLinecap="round" />
              <line x1="43.5" y1="31" x2="47.5" y2="37" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="1.6" strokeLinecap="round" />
            </g>
          )}
          {config.glasses === 4 && (
            <g>
              <path d="M26.6 30.5H38.4L37.4 36.8C36.8 38.6 29.5 38.9 27.6 36.5Z" fill="#0f172a" stroke="#fbbf24" strokeWidth="1.5" />
              <path d="M41.6 30.5H53.4L52.4 36.5C50.5 38.9 43.2 38.6 42.6 36.8Z" fill="#0f172a" stroke="#fbbf24" strokeWidth="1.5" />
              <line x1="38.2" y1="31.2" x2="41.8" y2="31.2" stroke="#fbbf24" strokeWidth="1.6" />
              <line x1="29.2" y1="32.2" x2="32.4" y2="36.2" stroke="#fef08a" strokeOpacity="0.5" strokeWidth="1.2" strokeLinecap="round" />
              <line x1="44.2" y1="32.2" x2="47.4" y2="36.2" stroke="#fef08a" strokeOpacity="0.5" strokeWidth="1.2" strokeLinecap="round" />
            </g>
          )}
          {config.glasses === 5 && (
            <g>
              <circle cx="33.2" cy="34.2" r="5.4" fill="#b45309" fillOpacity="0.85" stroke="#fde68a" strokeWidth="1.5" />
              <circle cx="46.8" cy="34.2" r="5.4" fill="#b45309" fillOpacity="0.85" stroke="#fde68a" strokeWidth="1.5" />
              <line x1="38.6" y1="34.2" x2="41.4" y2="34.2" stroke="#fde68a" strokeWidth="1.6" />
              <path d="M30.2 31.8Q32 30.6 33.8 31.6" stroke="#fef9c3" strokeOpacity="0.65" strokeWidth="1.2" strokeLinecap="round" />
              <path d="M43.8 31.8Q45.6 30.6 47.4 31.6" stroke="#fef9c3" strokeOpacity="0.65" strokeWidth="1.2" strokeLinecap="round" />
            </g>
          )}
          {config.glasses === 6 && (
            <g>
              <rect x="26.6" y="29.8" width="11.8" height="7.6" rx="2.2" fill="#020617" stroke="#38bdf8" strokeWidth="1.6" />
              <rect x="41.6" y="29.8" width="11.8" height="7.6" rx="2.2" fill="#020617" stroke="#38bdf8" strokeWidth="1.6" />
              <line x1="38.4" y1="33" x2="41.6" y2="33" stroke="#38bdf8" strokeWidth="1.7" />
              <line x1="28.8" y1="31.5" x2="32.2" y2="35.6" stroke="#7dd3fc" strokeWidth="1.35" strokeOpacity="0.72" strokeLinecap="round" />
              <line x1="43.8" y1="31.5" x2="47.2" y2="35.6" stroke="#7dd3fc" strokeWidth="1.35" strokeOpacity="0.72" strokeLinecap="round" />
            </g>
          )}
          {config.glasses === 7 && (
            <g>
              <rect x="26.6" y="30" width="11.8" height="7.6" rx="3" fill="#831843" stroke="#f472b6" strokeWidth="1.75" />
              <rect x="41.6" y="30" width="11.8" height="7.6" rx="3" fill="#831843" stroke="#f472b6" strokeWidth="1.75" />
              <line x1="38.4" y1="33.4" x2="41.6" y2="33.4" stroke="#f472b6" strokeWidth="1.8" />
              <line x1="29" y1="31.8" x2="32" y2="35.6" stroke="#fbcfe8" strokeWidth="1.2" strokeOpacity="0.7" strokeLinecap="round" />
              <line x1="44" y1="31.8" x2="47" y2="35.6" stroke="#fbcfe8" strokeWidth="1.2" strokeOpacity="0.7" strokeLinecap="round" />
            </g>
          )}
        </g>
      </g>

      {/* Outer Cel-Shaded Medallion / Portrait Ring */}
      {isRounded ? (
        <rect
          x="2.5"
          y="2.5"
          width="75"
          height="75"
          rx="16.5"
          fill="none"
          stroke={`url(#uav-rim-${uid})`}
          strokeWidth="2.8"
        />
      ) : (
        <circle
          cx="40"
          cy="40"
          r="37.2"
          fill="none"
          stroke={`url(#uav-rim-${uid})`}
          strokeWidth="2.8"
        />
      )}

      {/* Clinical Gear 4: Regular ER Coffee Cup */}
      {config.gear === 4 && !hasCoffee5 && (
        <g>
          <circle cx="64.5" cy="62" r="9.2" fill="#0f172a" stroke="#cbd5e1" strokeWidth="1.4" />
          <path d="M60.4 58.8H68.6L67.4 67.2H61.6L60.4 58.8Z" fill="#d97706" stroke="#78350f" strokeWidth="0.9" />
          <rect x="59.5" y="57.1" width="10" height="2.2" rx="1.1" fill="#f8fafc" />
        </g>
      )}

      {/* Prestige Accessory: Building 5 Golden Coffee Cup */}
      {hasCoffee5 && (
        <g>
          <circle cx="64.5" cy="62" r="10.2" fill="#1c1917" stroke="#fbbf24" strokeWidth="1.65" />
          <path d="M59.6 58.3H69.4L67.9 68.1H61.1L59.6 58.3Z" fill="#f59e0b" stroke="#92400e" strokeWidth="0.9" />
          <rect x="58.8" y="56.5" width="11.4" height="2.5" rx="1.2" fill="#fef3c7" />
          <text
            x="64.5"
            y="66.1"
            textAnchor="middle"
            fill="#1c1917"
            fontSize="6.8"
            fontWeight="900"
            fontFamily="JetBrains Mono, monospace"
          >
            5
          </text>
        </g>
      )}

      {/* Prestige Accessory: ECG King Golden Crown atop head */}
      {hasCrown && (
        <g>
          <path
            d="M27.5 17.5L30.6 7L36.2 12.6L40 5L43.8 12.6L49.4 7L52.5 17.5H27.5Z"
            fill="#fbbf24"
            stroke="#b45309"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path
            d="M30 15.5H50"
            stroke="#fef08a"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <circle cx="40" cy="11.8" r="1.4" fill="#ef4444" />
        </g>
      )}
    </svg>
  );
};
