import React, { useId } from 'react';
import { AvatarConfig } from '../types/platform';
import {
  USER_HAIR_COLORS,
  USER_LIPSTICK_COLORS,
  USER_OUTFITS,
  USER_SKIN_TONES,
} from './UserAvatar';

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
  return toHex(r * k, g * (k * 0.96), b * (k * 0.94));
}

function lightenHex(hex: string, amount: number): string {
  const [r, g, b] = parseHex(hex);
  return toHex(r + (255 - r) * amount, g + (255 - g) * amount, b + (255 - b) * amount);
}

export interface PodiumCharacter3DProps {
  config: AvatarConfig;
  rank: 1 | 2 | 3;
  width?: number;
  className?: string;
}

/**
 * Full-Body 3D-Lit Cel-Shaded Standing Character for the Leaderboard Podium:
 * - Renders the exact player AvatarConfig (skin, all 11 hair/headwear, 8 glasses, facial,
 *   lipstick, 10 outfits, gear & prestige accessories) as a full standing character with
 *   cylindrical 3D lighting gradients, pants, hospital sneakers & floor contact shadow.
 * - Distinct victory poses per rank:
 *   #1 Gold: triumphant double-arms-raised champion pose + golden sparkles
 *   #2 Silver: confident hand-on-hip + raised thumbs-up
 *   #3 Bronze: cool relaxed wave pose
 */
export const PodiumCharacter3D: React.FC<PodiumCharacter3DProps> = ({
  config,
  rank,
  width = 82,
  className = '',
}) => {
  const uid = useId();
  const height = Math.round(width * (156 / 110));

  const skin = USER_SKIN_TONES[config.skin] ?? USER_SKIN_TONES[1];
  const skinShadow = darkenHex(skin, 0.18);
  const skinStroke = darkenHex(skin, 0.38);

  const hairColor = USER_HAIR_COLORS[config.hairColor] ?? USER_HAIR_COLORS[1];
  const hairShadow = darkenHex(hairColor, 0.28);
  const hairHighlight = lightenHex(hairColor, 0.34);
  const hairStroke = darkenHex(hairColor, 0.44);
  const browColor = hairColor === '#cbd5e1' ? '#475569' : darkenHex(hairColor, 0.2);

  const outfit = USER_OUTFITS[config.outfit] ?? USER_OUTFITS[0];
  const outfitLight =
    outfit.kind === 'doctor_coat' ? '#ffffff' : lightenHex(outfit.primary, 0.18);
  const outfitShadow =
    outfit.kind === 'doctor_coat' ? '#cbd5e1' : darkenHex(outfit.primary, 0.28);
  const outfitStroke =
    outfit.kind === 'doctor_coat' ? '#64748b' : darkenHex(outfit.primary, 0.44);

  const isCasual =
    outfit.kind === 'hoodie' || outfit.kind === 'tshirt' || outfit.kind === 'sweater';
  const pantsBase = isCasual
    ? '#1e3a5f'
    : outfit.kind === 'doctor_coat'
      ? '#1e293b'
      : darkenHex(outfit.primary, 0.12);
  const pantsShadow = darkenHex(pantsBase, 0.32);
  const pantsStroke = darkenHex(pantsBase, 0.48);

  const lipstick = USER_LIPSTICK_COLORS[config.lipstick]?.color ?? null;
  const isGoldSteth = config.accessory === 'gold_steth';
  const hasCrown = config.accessory === 'crown';
  const hasLightning = config.accessory === 'lightning';
  const hasCoffee5 = config.accessory === 'coffee5';
  const showStethoscope = config.gear === 0 || isGoldSteth;
  const isHijab = config.hair === 10;

  const sneakerAccent =
    rank === 1 ? '#f59e0b' : rank === 2 ? '#38bdf8' : outfit.secondary;

  const bobDelay = rank === 1 ? '0s' : rank === 2 ? '0.45s' : '0.9s';

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 110 156"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 select-none overflow-visible ${className}`}
      aria-hidden="true"
    >
      <defs>
        {/* 3D Cylindrical Shading Gradients */}
        <linearGradient id={`p3d-torso-${uid}`} x1="15%" y1="0%" x2="88%" y2="15%">
          <stop offset="0%" stopColor={outfitLight} />
          <stop offset="52%" stopColor={outfit.primary} />
          <stop offset="100%" stopColor={outfitShadow} />
        </linearGradient>
        <linearGradient id={`p3d-pants-${uid}`} x1="15%" y1="0%" x2="90%" y2="0%">
          <stop offset="0%" stopColor={lightenHex(pantsBase, 0.14)} />
          <stop offset="55%" stopColor={pantsBase} />
          <stop offset="100%" stopColor={pantsShadow} />
        </linearGradient>
        <radialGradient id={`p3d-head-${uid}`} cx="36%" cy="30%" r="68%">
          <stop offset="0%" stopColor={lightenHex(skin, 0.08)} />
          <stop offset="65%" stopColor={skin} />
          <stop offset="100%" stopColor={skinShadow} />
        </radialGradient>
        <radialGradient id={`p3d-aura-${uid}`} cx="50%" cy="44%" r="50%">
          <stop offset="0%" stopColor="#fde047" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Contact Ground Shadow resting firmly on top of the 3D Pedestal */}
      <ellipse cx="55" cy="147" rx="28" ry="6.2" fill="#020617" fillOpacity="0.62" />
      <ellipse cx="55" cy="146.5" rx="20" ry="3.8" fill="#000000" fillOpacity="0.45" />

      {/* Champion #1 Soft Volumetric Golden Rim Aura */}
      {rank === 1 && <circle cx="55" cy="54" r="46" fill={`url(#p3d-aura-${uid})`} />}

      {/* Animated Standing Figure Group */}
      <g className="animate-podium-bob" style={{ animationDelay: bobDelay }}>
        {/* ================= BACK HAIR LAYERS ================= */}
        {config.hair === 3 && (
          <g>
            <circle cx="72" cy="24" r="6" fill={hairColor} stroke={hairStroke} strokeWidth="1.4" />
            <path
              d="M72 24.5C79.5 27.5 82 39 77.5 52C74.5 47.5 72.5 39 70 31.5Z"
              fill={hairColor}
              stroke={hairStroke}
              strokeWidth="1.4"
            />
          </g>
        )}
        {config.hair === 4 && (
          <circle cx="55" cy="18.5" r="7.5" fill={hairColor} stroke={hairStroke} strokeWidth="1.4" />
        )}
        {config.hair === 5 && (
          <path
            d="M34.5 38C34.5 20.5 42.5 17.5 55 17.5C67.5 17.5 75.5 20.5 75.5 38C75.5 49.5 73.5 58 71.5 64H38.5C36.5 58 34.5 49.5 34.5 38Z"
            fill={hairShadow}
            stroke={hairStroke}
            strokeWidth="1.5"
          />
        )}
        {config.hair === 6 && (
          <path
            d="M36 38C36 21.5 43 18 55 18C67 18 74 21.5 74 38C74 45.5 71.5 51.5 68.5 54H41.5C38.5 51.5 36 45.5 36 38Z"
            fill={hairShadow}
            stroke={hairStroke}
            strokeWidth="1.5"
          />
        )}
        {isHijab && (
          <path
            d="M33.5 38C33.5 21 42.5 17 55 17C67.5 17 76.5 21 76.5 38C76.5 50 74.5 60 72.5 67H37.5C35.5 60 33.5 50 33.5 38Z"
            fill={hairShadow}
            stroke={hairStroke}
            strokeWidth="1.5"
          />
        )}

        {/* ================= LEGS & PANTS (3D VOLUME) ================= */}
        {/* Left Leg */}
        <path
          d="M41.5 103H53.5L51.5 137H42.5L41.5 103Z"
          fill={`url(#p3d-pants-${uid})`}
          stroke={pantsStroke}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {/* Right Leg */}
        <path
          d="M56.5 103H68.5L67.5 137H58.5L56.5 103Z"
          fill={`url(#p3d-pants-${uid})`}
          stroke={pantsStroke}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {/* Subtle knee crease highlights */}
        <path d="M44 119H49" stroke="#ffffff" strokeOpacity="0.16" strokeWidth="1.3" strokeLinecap="round" />
        <path d="M60 119H65" stroke="#ffffff" strokeOpacity="0.14" strokeWidth="1.3" strokeLinecap="round" />

        {/* ================= 3D HOSPITAL SNEAKERS ================= */}
        {/* Left Sneaker */}
        <g>
          <path
            d="M36 142.5C36 137.5 41 135 46.5 135H52.5V144.5H37.5C36.6 144.5 36 143.6 36 142.5Z"
            fill="#f8fafc"
            stroke="#334155"
            strokeWidth="1.4"
          />
          <path d="M39.5 138.8C42.5 137.5 47 137.5 51.5 139.2" stroke={sneakerAccent} strokeWidth="2.4" strokeLinecap="round" />
          <rect x="35.8" y="143" width="17.2" height="3.2" rx="1.4" fill="#cbd5e1" stroke="#334155" strokeWidth="1.1" />
        </g>
        {/* Right Sneaker */}
        <g>
          <path
            d="M74 142.5C74 137.5 69 135 63.5 135H57.5V144.5H72.5C73.4 144.5 74 143.6 74 142.5Z"
            fill="#f8fafc"
            stroke="#334155"
            strokeWidth="1.4"
          />
          <path d="M70.5 138.8C67.5 137.5 63 137.5 58.5 139.2" stroke={sneakerAccent} strokeWidth="2.4" strokeLinecap="round" />
          <rect x="57" y="143" width="17.2" height="3.2" rx="1.4" fill="#cbd5e1" stroke="#334155" strokeWidth="1.1" />
        </g>

        {/* ================= ARMS (DISTINCT VICTORY POSE PER RANK) ================= */}
        {rank === 1 && (
          <g>
            {/* Left arm raised high in champion V-celebration */}
            <path
              d="M38 69L21 44"
              stroke={outfit.primary}
              strokeWidth="11.5"
              strokeLinecap="round"
            />
            <path
              d="M38 69L21 44"
              stroke={outfitStroke}
              strokeWidth="13.5"
              strokeLinecap="round"
              opacity="0.22"
            />
            <path
              d="M38 69L21 44"
              stroke={`url(#p3d-torso-${uid})`}
              strokeWidth="10.2"
              strokeLinecap="round"
            />
            <circle cx="19.5" cy="41.5" r="5.2" fill={skin} stroke={skinStroke} strokeWidth="1.4" />

            {/* Right arm raised high in champion V-celebration */}
            <path
              d="M72 69L89 44"
              stroke={outfitStroke}
              strokeWidth="13.5"
              strokeLinecap="round"
              opacity="0.22"
            />
            <path
              d="M72 69L89 44"
              stroke={`url(#p3d-torso-${uid})`}
              strokeWidth="10.2"
              strokeLinecap="round"
            />
            <circle cx="90.5" cy="41.5" r="5.2" fill={skin} stroke={skinStroke} strokeWidth="1.4" />
          </g>
        )}

        {rank === 2 && (
          <g>
            {/* Left arm confidently on hip */}
            <path
              d="M39 70L27 83L37 96"
              stroke={outfitStroke}
              strokeWidth="12.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.25"
            />
            <path
              d="M39 70L27 83L37 96"
              stroke={`url(#p3d-torso-${uid})`}
              strokeWidth="9.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="38" cy="96.5" r="4.8" fill={skin} stroke={skinStroke} strokeWidth="1.3" />

            {/* Right arm raised with confident thumbs-up */}
            <path
              d="M72 70L86 60L84 49"
              stroke={outfitStroke}
              strokeWidth="12.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.25"
            />
            <path
              d="M72 70L86 60L84 49"
              stroke={`url(#p3d-torso-${uid})`}
              strokeWidth="9.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="83.5" cy="46.5" r="5" fill={skin} stroke={skinStroke} strokeWidth="1.3" />
            <path d="M81 44.5V40.5" stroke={skin} strokeWidth="3.2" strokeLinecap="round" />
            <path d="M81 44.5V40.5" stroke={skinStroke} strokeWidth="1" strokeLinecap="round" />
          </g>
        )}

        {rank === 3 && (
          <g>
            {/* Left arm relaxed at side */}
            <path
              d="M39 70L31 95"
              stroke={outfitStroke}
              strokeWidth="12.5"
              strokeLinecap="round"
              opacity="0.25"
            />
            <path
              d="M39 70L31 95"
              stroke={`url(#p3d-torso-${uid})`}
              strokeWidth="9.8"
              strokeLinecap="round"
            />
            <circle cx="30.5" cy="98" r="4.8" fill={skin} stroke={skinStroke} strokeWidth="1.3" />

            {/* Right arm friendly wave */}
            <path
              d="M71 70L87 56"
              stroke={outfitStroke}
              strokeWidth="12.5"
              strokeLinecap="round"
              opacity="0.25"
            />
            <path
              d="M71 70L87 56"
              stroke={`url(#p3d-torso-${uid})`}
              strokeWidth="9.8"
              strokeLinecap="round"
            />
            <circle cx="89" cy="53.5" r="5" fill={skin} stroke={skinStroke} strokeWidth="1.3" />
          </g>
        )}

        {/* ================= FULL TORSO & OUTFIT (3D CYLINDRICAL SHADING) ================= */}
        <path
          d="M36.5 67C37.5 61.5 44 59.5 55 59.5C66 59.5 72.5 61.5 73.5 67L71.5 106.5C71.3 108 70 109 68.5 109H41.5C40 109 38.7 108 38.5 106.5L36.5 67Z"
          fill={`url(#p3d-torso-${uid})`}
          stroke={outfitStroke}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />

        {/* Outfit Details */}
        {outfit.kind === 'scrubs' && (
          <g>
            <path d="M46.5 60L55 72.5L63.5 60Z" fill={outfitShadow} fillOpacity="0.35" />
            <path d="M45.5 60.2L55 73.4L64.5 60.2" stroke={outfit.secondary} strokeWidth="2.1" fill="none" />
            {/* Scrubs chest pocket */}
            <rect x="59.5" y="76" width="9" height="8" rx="1.5" fill={outfitShadow} fillOpacity="0.32" stroke={outfitStroke} strokeWidth="0.9" />
            {/* Crisp chest ID tag */}
            {config.gear !== 1 && (
              <g>
                <rect x="60.5" y="68" width="9.5" height="6" rx="1.2" fill="#f8fafc" stroke={outfitStroke} strokeWidth="0.8" />
                <rect x="60.5" y="68" width="9.5" height="1.8" rx="0.6" fill="#0ea5e9" />
              </g>
            )}
          </g>
        )}

        {outfit.kind === 'doctor_coat' && (
          <g>
            {/* Dark inner shirt */}
            <path d="M47 60L55 88L63 60Z" fill={outfit.secondary} />
            {/* Open coat center split down to hips */}
            <line x1="55" y1="86" x2="55" y2="109" stroke="#94a3b8" strokeWidth="1.3" />
            {/* Crisp lapels */}
            <path d="M47 60L42 69L48 72L52.5 84" fill="#f1f5f9" stroke="#94a3b8" strokeWidth="1.3" strokeLinejoin="round" />
            <path d="M63 60L68 69L62 72L57.5 84" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1.3" strokeLinejoin="round" />
            <rect x="41.5" y="92" width="8.5" height="8" rx="1.4" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="0.9" />
            <rect x="60" y="92" width="8.5" height="8" rx="1.4" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="0.9" />
          </g>
        )}

        {outfit.kind === 'hoodie' && (
          <g>
            <path d="M43 61C46.5 67 51 69 55 69C59 69 63.5 67 67 61" stroke={outfit.secondary} strokeWidth="3.2" strokeLinecap="round" fill="none" />
            <line x1="51" y1="68" x2="50.5" y2="79" stroke={outfit.secondary} strokeWidth="1.6" strokeLinecap="round" />
            <line x1="59" y1="68" x2="59.5" y2="79" stroke={outfit.secondary} strokeWidth="1.6" strokeLinecap="round" />
            {/* Kangaroo pouch pocket */}
            <path d="M44 92H66L68 103H42L44 92Z" fill={outfitShadow} fillOpacity="0.45" stroke={outfitStroke} strokeWidth="1" strokeLinejoin="round" />
          </g>
        )}

        {outfit.kind === 'tshirt' && (
          <g>
            <path d="M46.5 60Q55 68 63.5 60" stroke={outfit.secondary} strokeWidth="2.8" strokeLinecap="round" fill="none" />
            <rect x="38.5" y="77" width="33" height="4.5" rx="1.2" fill={outfit.secondary} fillOpacity="0.65" />
          </g>
        )}

        {outfit.kind === 'sweater' && (
          <g>
            <path d="M45.5 60Q55 68.5 64.5 60" stroke={outfit.secondary} strokeWidth="3.2" strokeLinecap="round" fill="none" />
            <path d="M39 76L44 73L49 76L54 73L59 76L64 73L69 76" stroke={outfit.secondary} strokeWidth="1.6" strokeOpacity="0.6" fill="none" />
            <rect x="38.5" y="102" width="33" height="6.5" rx="1.5" fill={outfitShadow} fillOpacity="0.45" />
          </g>
        )}

        {/* Stethoscope on Torso */}
        {showStethoscope && (
          <g>
            <path
              d="M44 61.5C44 70.5 49 74.5 55 74.5C61 74.5 66 70.5 66 61.5"
              stroke={isGoldSteth ? '#f59e0b' : '#334155'}
              strokeWidth={isGoldSteth ? '3.1' : '2.5'}
              strokeLinecap="round"
              fill="none"
            />
            <circle
              cx="66"
              cy="68.5"
              r={isGoldSteth ? '3.8' : '2.8'}
              fill={isGoldSteth ? '#fde047' : '#e2e8f0'}
              stroke={isGoldSteth ? '#92400e' : '#475569'}
              strokeWidth="1.1"
            />
          </g>
        )}

        {/* Student ID Lanyard */}
        {config.gear === 1 && (
          <g>
            <path d="M51 61L55 75L59 61" stroke="#38bdf8" strokeWidth="1.5" fill="none" />
            <rect x="50.5" y="75" width="9" height="11" rx="1.6" fill="#f8fafc" stroke="#0284c7" strokeWidth="1.2" />
            <rect x="52.5" y="77.2" width="5" height="4" rx="0.8" fill="#0ea5e9" />
            <line x1="52.5" y1="83.5" x2="57.5" y2="83.5" stroke="#475569" strokeWidth="1" />
          </g>
        )}

        {/* Silver Penlight */}
        {config.gear === 3 && (
          <g>
            <rect x="62" y="72" width="2.8" height="10.5" rx="1.2" fill="#e2e8f0" stroke="#475569" strokeWidth="0.9" />
            <circle cx="63.4" cy="71.6" r="1.6" fill="#fef08a" />
          </g>
        )}

        {/* Prestige Lightning Pin */}
        {hasLightning && (
          <g>
            <circle cx="44.5" cy="73.5" r="5.2" fill="#0ea5e9" stroke="#e0f2fe" strokeWidth="1.2" />
            <path d="M45.3 69.8L42.5 74H44.6L43.8 77.2L47 73H44.8L45.3 69.8Z" fill="#fde047" />
          </g>
        )}

        {/* ER Coffee / Building 5 Golden Coffee held/badge */}
        {(config.gear === 4 || hasCoffee5) && (
          <g>
            <path
              d="M72.5 84H80.5L79.3 92.5H73.7L72.5 84Z"
              fill={hasCoffee5 ? '#f59e0b' : '#d97706'}
              stroke={hasCoffee5 ? '#fef08a' : '#78350f'}
              strokeWidth="1.1"
            />
            <rect x="71.7" y="82.2" width="9.6" height="2.1" rx="1" fill="#fef3c7" />
          </g>
        )}

        {/* ================= NECK + EARS + 3D SHADED HEAD ================= */}
        <path
          d="M50 52H60V61C60 63.2 57.8 64.8 55 64.8C52.2 64.8 50 63.2 50 61V52Z"
          fill={skin}
          stroke={skinStroke}
          strokeWidth="1.4"
        />
        <path d="M50.8 53.5C53 56.2 57 56.2 59.2 53.5V58C57 59.5 53 59.5 50.8 58V53.5Z" fill={skinShadow} fillOpacity="0.72" />

        {isHijab && (
          <path
            d="M39 48C41.5 59 48 63 55 63C62 63 68.5 59 71 48C66 53.5 60.5 56 55 56C49.5 56 44 53.5 39 48Z"
            fill={hairColor}
            stroke={hairStroke}
            strokeWidth="1.3"
          />
        )}

        {!isHijab && (
          <>
            <ellipse cx="38.5" cy="40.5" rx="3.7" ry="4.5" fill={skin} stroke={skinStroke} strokeWidth="1.4" />
            <ellipse cx="71.5" cy="40.5" rx="3.7" ry="4.5" fill={skinShadow} stroke={skinStroke} strokeWidth="1.4" />
          </>
        )}

        {/* Sculpted 3D Head */}
        <path
          d="M39.5 36.5C39.5 25 46 21 55 21C64 21 70.5 25 70.5 36.5C70.5 47.5 64.2 55 55 55C45.8 55 39.5 47.5 39.5 36.5Z"
          fill={`url(#p3d-head-${uid})`}
          stroke={skinStroke}
          strokeWidth="1.5"
        />

        {/* Bald Shine */}
        {config.hair === 7 && (
          <ellipse cx="49" cy="26" rx="4.2" ry="1.6" fill="#ffffff" fillOpacity="0.35" transform="rotate(-14 49 26)" />
        )}

        {/* ================= FRONT HAIR & HEADWEAR (ALL 11 STYLES) ================= */}
        {config.hair === 0 && (
          <g>
            <path d="M38.2 33.8C38.2 21.5 45.5 17.5 55 17.5C64.5 17.5 71.8 21.5 71.8 33.8C67.8 28 61.5 26 55 26.2C48.5 26 42.2 28 38.2 33.8Z" fill={hairColor} stroke={hairStroke} strokeWidth="1.5" />
            <path d="M44 24.5C48 21.5 54.5 21 60.5 22.8" stroke={hairHighlight} strokeWidth="2" strokeLinecap="round" strokeOpacity="0.36" />
          </g>
        )}
        {config.hair === 1 && (
          <path d="M38.2 33.5L42 19.5L48 24.8L55 15.5L62 24.8L68 19.5L71.8 33.5C67.8 28.5 61.5 26.5 55 26.5C48.5 26.5 42.2 28.5 38.2 33.5Z" fill={hairColor} stroke={hairStroke} strokeWidth="1.5" strokeLinejoin="round" />
        )}
        {config.hair === 2 && (
          <g fill={hairColor} stroke={hairStroke} strokeWidth="1.3">
            <circle cx="44.5" cy="22" r="5.8" />
            <circle cx="55" cy="19.5" r="6.5" />
            <circle cx="65.5" cy="22" r="5.8" />
            <circle cx="40" cy="28" r="4.3" />
            <circle cx="70" cy="28" r="4.3" />
          </g>
        )}
        {(config.hair === 3 || config.hair === 4 || config.hair === 5 || config.hair === 6) && (
          <g>
            <path d="M38.5 34C38.8 21.8 45.8 18 55 18C64.2 18 71.2 21.8 71.5 34C67.8 28 61.5 26.2 55 26.5C48.5 26.2 42.2 28 38.5 34Z" fill={hairColor} stroke={hairStroke} strokeWidth="1.5" />
            <path d="M44 24.5C48 21.8 54.5 21.4 60.5 23" stroke={hairHighlight} strokeWidth="1.9" strokeLinecap="round" strokeOpacity="0.35" />
          </g>
        )}
        {config.hair === 8 && (
          <g>
            <path d="M38 31.5C38.6 20.5 45.8 17 55 17C64.2 17 71.4 20.5 72 31.5Z" fill={hairColor} stroke={hairStroke} strokeWidth="1.5" />
            <rect x="37.6" y="28.2" width="34.8" height="4" rx="1.6" fill={lightenHex(hairColor, 0.2)} stroke={hairStroke} strokeWidth="1.1" />
            <path d="M53 22H57M55 20V24" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" />
          </g>
        )}
        {config.hair === 9 && (
          <g>
            <path d="M38.4 33.8C38.8 22.8 45.8 19 55 19C64.2 19 71.2 22.8 71.6 33.8C67.8 28.5 61.5 26.5 55 26.5C48.5 26.5 42.2 28.5 38.4 33.8Z" fill={hairColor} stroke={hairStroke} strokeWidth="1.4" />
            <path d="M44 23C46 17.2 64 17.2 66 23C60.2 20.8 49.8 20.8 44 23Z" fill="#f8fafc" stroke="#0284c7" strokeWidth="1.4" />
          </g>
        )}
        {isHijab && (
          <path d="M38 35.5C38 22.2 45 17.5 55 17.5C65 17.5 72 22.2 72 35.5C68.2 27.5 62.2 25 55 25C47.8 25 41.8 27.5 38 35.5Z" fill={hairColor} stroke={hairStroke} strokeWidth="1.5" />
        )}

        {/* ================= FACIAL DETAILS ================= */}
        {config.facial === 1 && (
          <path d="M40.8 44.5C40.8 51.2 47 55 55 55C63 55 69.2 51.2 69.2 44.5C66 49.4 61 51.4 55 51.4C49 51.4 44 49.4 40.8 44.5Z" fill={hairColor} fillOpacity="0.3" />
        )}
        {config.facial === 2 && (
          <path d="M40.2 42.2C40.2 52 47 56.2 55 56.2C63 56.2 69.8 52 69.8 42.2C66.6 48 61.4 50.8 55 50.8C48.6 50.8 43.4 48 40.2 42.2Z" fill={hairColor} fillOpacity="0.88" stroke={hairStroke} strokeWidth="1" />
        )}
        {config.facial === 3 && (
          <path d="M48 45.6Q51.5 42.8 55 44.6Q58.5 42.8 62 45.6" stroke={hairColor} strokeWidth="2.7" strokeLinecap="round" fill="none" />
        )}
        {config.facial === 4 && (
          <g fill="#9a3412" fillOpacity="0.52">
            <circle cx="44.5" cy="42.4" r="0.85" />
            <circle cx="47" cy="43.5" r="0.8" />
            <circle cx="65.5" cy="42.4" r="0.85" />
            <circle cx="63" cy="43.5" r="0.8" />
          </g>
        )}
        {(config.facial === 5 || rank === 1) && (
          <g fill="#fb7185" fillOpacity={config.facial === 5 ? '0.4' : '0.26'}>
            <ellipse cx="44.8" cy="42.8" rx="3.4" ry="1.8" />
            <ellipse cx="65.2" cy="42.8" rx="3.4" ry="1.8" />
          </g>
        )}

        {/* ================= EXPRESSIVE VICTORY EYES & SMILE ================= */}
        {rank === 1 ? (
          /* Champion radiant sparkling eyes */
          <g>
            <ellipse cx="48.2" cy="37.2" rx="3.2" ry="3.1" fill="#ffffff" stroke={skinStroke} strokeWidth="1" />
            <circle cx="48.2" cy="37.4" r="2.2" fill="#2d1e14" />
            <path d="M47.6 35.5L48.2 36.6L49.3 37.2L48.2 37.8L47.6 38.9L47 37.8L45.9 37.2L47 36.6Z" fill="#fde047" />

            <ellipse cx="61.8" cy="37.2" rx="3.2" ry="3.1" fill="#ffffff" stroke={skinStroke} strokeWidth="1" />
            <circle cx="61.8" cy="37.4" r="2.2" fill="#2d1e14" />
            <path d="M61.2 35.5L61.8 36.6L62.9 37.2L61.8 37.8L61.2 38.9L60.6 37.8L59.5 37.2L60.6 36.6Z" fill="#fde047" />
          </g>
        ) : (
          <g>
            <ellipse cx="48.2" cy="37.2" rx="3.1" ry="3.0" fill="#ffffff" stroke={skinStroke} strokeWidth="1" />
            <circle cx="48.2" cy="37.4" r="2.1" fill="#2d1e14" />
            <circle cx="47.3" cy="36.3" r="0.9" fill="#ffffff" />

            <ellipse cx="61.8" cy="37.2" rx="3.1" ry="3.0" fill="#ffffff" stroke={skinStroke} strokeWidth="1" />
            <circle cx="61.8" cy="37.4" r="2.1" fill="#2d1e14" />
            <circle cx="60.9" cy="36.3" r="0.9" fill="#ffffff" />
          </g>
        )}

        {/* Eyebrows */}
        <g stroke={browColor} strokeWidth="1.8" strokeLinecap="round" fill="none">
          <path d="M44.5 32.2Q48.2 30.2 51.8 32.2" />
          <path d="M58.2 32.2Q61.8 30.2 65.5 32.2" />
        </g>

        {/* Wide beaming victory smile */}
        <g>
          <path
            d="M49 46.2C51 51.4 59 51.4 61 46.2C58 47.2 52 47.2 49 46.2Z"
            fill={lipstick ?? '#9f1239'}
            stroke={darkenHex(skinStroke, 0.2)}
            strokeWidth="1.1"
          />
          <path d="M50.6 46.9C52.8 47.6 57.2 47.6 59.4 46.9C58.4 48.5 51.6 48.5 50.6 46.9Z" fill="#ffffff" />
        </g>

        {/* Chin Mask */}
        {config.gear === 2 && (
          <path d="M43 52.5Q55 59.5 67 52.5L65.4 58Q55 62.5 44.6 58Z" fill="#7dd3fc" stroke="#0284c7" strokeWidth="1.1" />
        )}

        {/* ================= GLASSES & SHADES (ALL 8 STYLES) ================= */}
        {config.glasses === 1 && (
          <g stroke="#e2e8f0" strokeWidth="1.5" fill="#ffffff" fillOpacity="0.08">
            <circle cx="48.2" cy="37.2" r="5.1" />
            <circle cx="61.8" cy="37.2" r="5.1" />
            <line x1="53.3" y1="37.2" x2="56.7" y2="37.2" />
          </g>
        )}
        {config.glasses === 2 && (
          <g stroke="#1e293b" strokeWidth="1.7" fill="#ffffff" fillOpacity="0.14">
            <rect x="42.4" y="33" width="11" height="7.8" rx="1.8" />
            <rect x="56.6" y="33" width="11" height="7.8" rx="1.8" />
            <line x1="53.4" y1="36.4" x2="56.6" y2="36.4" />
          </g>
        )}
        {config.glasses === 3 && (
          <rect x="40.8" y="32" width="28.4" height="9.8" rx="3.5" fill="#38bdf8" fillOpacity="0.22" stroke="#38bdf8" strokeWidth="1.6" />
        )}
        {config.glasses === 4 && (
          <g>
            <path d="M41.8 33.5H53.4L52.4 39.6C51.8 41.4 44.6 41.6 42.8 39.4Z" fill="#0f172a" stroke="#fbbf24" strokeWidth="1.4" />
            <path d="M56.6 33.5H68.2L67.2 39.4C65.4 41.6 58.2 41.4 57.6 39.6Z" fill="#0f172a" stroke="#fbbf24" strokeWidth="1.4" />
            <line x1="53.2" y1="34.2" x2="56.8" y2="34.2" stroke="#fbbf24" strokeWidth="1.5" />
          </g>
        )}
        {config.glasses === 5 && (
          <g>
            <circle cx="48.2" cy="37.2" r="5.2" fill="#b45309" fillOpacity="0.85" stroke="#fde68a" strokeWidth="1.4" />
            <circle cx="61.8" cy="37.2" r="5.2" fill="#b45309" fillOpacity="0.85" stroke="#fde68a" strokeWidth="1.4" />
            <line x1="53.4" y1="37.2" x2="56.6" y2="37.2" stroke="#fde68a" strokeWidth="1.5" />
          </g>
        )}
        {config.glasses === 6 && (
          <g>
            <rect x="41.8" y="33" width="11.6" height="7.4" rx="2.1" fill="#020617" stroke="#38bdf8" strokeWidth="1.5" />
            <rect x="56.6" y="33" width="11.6" height="7.4" rx="2.1" fill="#020617" stroke="#38bdf8" strokeWidth="1.5" />
            <line x1="53.4" y1="36.2" x2="56.6" y2="36.2" stroke="#38bdf8" strokeWidth="1.6" />
          </g>
        )}
        {config.glasses === 7 && (
          <g>
            <rect x="41.8" y="33.2" width="11.6" height="7.4" rx="2.8" fill="#831843" stroke="#f472b6" strokeWidth="1.6" />
            <rect x="56.6" y="33.2" width="11.6" height="7.4" rx="2.8" fill="#831843" stroke="#f472b6" strokeWidth="1.6" />
            <line x1="53.4" y1="36.4" x2="56.6" y2="36.4" stroke="#f472b6" strokeWidth="1.6" />
          </g>
        )}

        {/* Crown (Champion #1 gets floating crown if they don't already wear prestige crown!) */}
        {(hasCrown || rank === 1) && (
          <g>
            <path
              d="M42.5 19L45.6 9L51.2 14.4L55 7L58.8 14.4L64.4 9L67.5 19H42.5Z"
              fill="#fbbf24"
              stroke="#b45309"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            <path d="M45 17H65" stroke="#fef08a" strokeWidth="1.3" strokeLinecap="round" />
            <circle cx="55" cy="13.5" r="1.4" fill="#ef4444" />
          </g>
        )}
      </g>
    </svg>
  );
};
