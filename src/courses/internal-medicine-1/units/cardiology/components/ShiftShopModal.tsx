import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Info,
  Sparkles,
  X,
} from 'lucide-react';
import { BOSS_DEFINITIONS } from '../data/bosses';
import { getCurrentShopItemPrice, PASSIVE_ITEM_IDS, SHOP_ITEMS_BY_ID } from '../data/shop';
import { hapticsEngine } from '../engine/haptics';
import { CLEAN_WAVE_BONUS_COINS } from '../engine/scoring';
import { soundEngine } from '../engine/sound';
import {
  AvatarConfig,
  AvatarExpression,
  BossType,
  Inventory,
  OwnedPassives,
  PassiveUpgradeId,
  ShopItemId,
} from '../types/game';
import { ItemIcon } from './ItemIcons';
import { UserAvatar } from './UserAvatar';

interface ShiftShopModalProps {
  avatar: AvatarConfig;
  waveCompleted: number;
  nextWave: number;
  cleanWaveAwarded: boolean;
  bossDefeatedTitle?: string | null;
  upcomingBoss: BossType | null;
  offerIds: ShopItemId[];
  coins: number;
  inventory: Inventory;
  ownedPassives: OwnedPassives;
  purchaseCounts: Partial<Record<ShopItemId, number>>;
  onBuy: (itemId: ShopItemId) => void;
  onContinue: () => void;
}

interface FlyingClone {
  id: number;
  itemId: ShopItemId;
  x: number;
  y: number;
  scale: number;
  rotate: number;
  opacity: number;
}

interface ImpactBurst {
  id: number;
  isPassive: boolean;
}

const IMPACT_PARTICLES: { px: number; py: number; delay: number; size: number }[] = [
  { px: -36, py: -26, delay: 0, size: 7 },
  { px: 0, py: -40, delay: 20, size: 6 },
  { px: 36, py: -26, delay: 10, size: 7 },
  { px: 42, py: 4, delay: 30, size: 5 },
  { px: 30, py: 32, delay: 15, size: 6 },
  { px: -4, py: 38, delay: 25, size: 5 },
  { px: -32, py: 30, delay: 10, size: 6 },
  { px: -42, py: 2, delay: 20, size: 5 },
];

/**
 * Tactile Scroll-Snap Carousel Shift Shop (v3.0):
 * - Keeps frozen ER beds visible above for tactical decisions!
 * - Hero Player Avatar (~64px) in the shop header + 3-slot Permanent Passives Build Strip
 * - Quadratic Bezier Arc flying SVG item clone on Buy (~480ms) -> Avatar Squash & Stretch,
 *   happy expression, gold/emerald particle burst, catch chime & visual Littmann donning!
 * - Smooth open/close animations on Shop & Info Popover + shimmer on Permanent Passive cards
 * - Info Popover shows ONLY item name + exact effect + limit (ZERO tactical tips!)
 */
export const ShiftShopModal: React.FC<ShiftShopModalProps> = ({
  avatar,
  waveCompleted,
  nextWave,
  cleanWaveAwarded,
  bossDefeatedTitle,
  upcomingBoss,
  offerIds,
  coins,
  inventory,
  ownedPassives,
  purchaseCounts,
  onBuy,
  onContinue,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const avatarTargetRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const iconRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const [activeIndex, setActiveIndex] = useState(Math.min(2, Math.max(0, offerIds.length - 1)));
  const [infoItemId, setInfoItemId] = useState<ShopItemId | null>(null);
  const [popoverClosing, setPopoverClosing] = useState(false);
  const [shopExiting, setShopExiting] = useState(false);
  const [shopMood, setShopMood] = useState<AvatarExpression>('calm');
  const [squashTick, setSquashTick] = useState(0);
  const [impactBurst, setImpactBurst] = useState<ImpactBurst | null>(null);
  const [flyingClones, setFlyingClones] = useState<FlyingClone[]>([]);
  const [justLandedPassive, setJustLandedPassive] = useState<PassiveUpgradeId | null>(null);
  // Defer visual equipping of newly bought passives until the flying item impacts the avatar!
  const [pendingPassiveIds, setPendingPassiveIds] = useState<PassiveUpgradeId[]>([]);

  const prevIdxRef = useRef(activeIndex);
  const moodTimerRef = useRef<number | null>(null);
  const burstTimerRef = useRef<number | null>(null);
  const landTimerRef = useRef<number | null>(null);
  const exitTimerRef = useRef<number | null>(null);
  const popoverTimerRef = useRef<number | null>(null);
  const rafHandlesRef = useRef<Set<number>>(new Set());

  const bossDef = upcomingBoss ? BOSS_DEFINITIONS[upcomingBoss] : null;

  // Cleanup all pending animation frames & timers cleanly on unmount
  useEffect(() => {
    const handles = rafHandlesRef.current;
    return () => {
      handles.forEach((h) => cancelAnimationFrame(h));
      handles.clear();
      if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
      if (burstTimerRef.current) window.clearTimeout(burstTimerRef.current);
      if (landTimerRef.current) window.clearTimeout(landTimerRef.current);
      if (exitTimerRef.current) window.clearTimeout(exitTimerRef.current);
      if (popoverTimerRef.current) window.clearTimeout(popoverTimerRef.current);
    };
  }, []);

  // Center initial card (index 2) cleanly on mount
  useEffect(() => {
    const startIdx = Math.min(2, Math.max(0, offerIds.length - 1));
    setActiveIndex(startIdx);
    prevIdxRef.current = startIdx;
    window.requestAnimationFrame(() => {
      const target = cardRefs.current[startIdx];
      target?.scrollIntoView({ behavior: 'auto', inline: 'center', block: 'nearest' });
    });
  }, [offerIds]);

  const handleScroll = () => {
    const track = trackRef.current;
    if (!track) return;
    const trackRect = track.getBoundingClientRect();
    const trackCenter = trackRect.left + trackRect.width / 2;

    let closestIdx = 0;
    let minDist = Infinity;
    cardRefs.current.forEach((el, idx) => {
      if (!el) return;
      const r = el.getBoundingClientRect();
      const cardCenter = r.left + r.width / 2;
      const d = Math.abs(cardCenter - trackCenter);
      if (d < minDist) {
        minDist = d;
        closestIdx = idx;
      }
    });

    if (closestIdx !== prevIdxRef.current) {
      prevIdxRef.current = closestIdx;
      setActiveIndex(closestIdx);
      hapticsEngine.vibrateCarouselSnap();
    }
  };

  const scrollToCard = (idx: number) => {
    const clamped = Math.max(0, Math.min(offerIds.length - 1, idx));
    const el = cardRefs.current[clamped];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
    if (clamped !== prevIdxRef.current) {
      prevIdxRef.current = clamped;
      setActiveIndex(clamped);
      hapticsEngine.vibrateCarouselSnap();
    }
  };

  const triggerAvatarCatchEffect = (itemId: ShopItemId, isPassive: boolean) => {
    setSquashTick((t) => t + 1);
    setShopMood('happy');
    if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
    moodTimerRef.current = window.setTimeout(() => setShopMood('calm'), 1200);

    setImpactBurst({ id: Date.now() + Math.random(), isPassive });
    if (burstTimerRef.current) window.clearTimeout(burstTimerRef.current);
    burstTimerRef.current = window.setTimeout(() => setImpactBurst(null), 560);

    soundEngine.playItemCatch(isPassive);
    if (isPassive) {
      hapticsEngine.vibratePositiveEvent();
      const pId = itemId as PassiveUpgradeId;
      setPendingPassiveIds((prev) => prev.filter((id) => id !== pId));
      setJustLandedPassive(pId);
      if (landTimerRef.current) window.clearTimeout(landTimerRef.current);
      landTimerRef.current = window.setTimeout(() => setJustLandedPassive(null), 650);
    } else {
      hapticsEngine.vibrateCarouselSnap();
    }
  };

  const handleBuyWithFlight = (itemId: ShopItemId, cardIdx: number) => {
    const def = SHOP_ITEMS_BY_ID[itemId];
    if (!def) return;
    const isPassive = def.kind === 'passive';

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const sectionEl = sectionRef.current;
    const startEl = iconRefs.current[cardIdx];
    const endEl = avatarTargetRef.current;

    // Immediately deduct coins & update run state in App
    onBuy(itemId);

    if (prefersReduced || !sectionEl || !startEl || !endEl) {
      triggerAvatarCatchEffect(itemId, isPassive);
      return;
    }

    if (isPassive) {
      setPendingPassiveIds((prev) => [...prev, itemId as PassiveUpgradeId]);
    }

    const secRect = sectionEl.getBoundingClientRect();
    const sRect = startEl.getBoundingClientRect();
    const eRect = endEl.getBoundingClientRect();

    const startX = sRect.left + sRect.width / 2 - secRect.left;
    const startY = sRect.top + sRect.height / 2 - secRect.top;
    const endX = eRect.left + eRect.width / 2 - secRect.left;
    const endY = eRect.top + eRect.height / 2 - secRect.top;

    // Curved Quadratic Bezier control point arching gracefully upward & sideways
    const ctrlX = (startX + endX) / 2 + (startX >= endX ? -46 : 46);
    const ctrlY = Math.min(startY, endY) - 62;

    const cloneId = Date.now() + Math.random();
    const durationMs = 480;
    const tStart = performance.now();

    setFlyingClones((prev) => [
      ...prev,
      { id: cloneId, itemId, x: startX, y: startY, scale: 1, rotate: 0, opacity: 1 },
    ]);

    const animateFlight = (now: number) => {
      const raw = Math.min(1, (now - tStart) / durationMs);
      // Smooth cubic ease-in-out for a snappy magnetic launch & catch
      const t = raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2;
      const inv = 1 - t;

      const x = inv * inv * startX + 2 * inv * t * ctrlX + t * t * endX;
      const y = inv * inv * startY + 2 * inv * t * ctrlY + t * t * endY;
      // Pop slightly larger mid-arc, then tuck cleanly into avatar on impact
      const scale = raw < 0.4 ? 1 + raw * 0.45 : 1.18 - ((raw - 0.4) / 0.6) * 0.72;
      const rotate = Math.sin(raw * Math.PI) * (startX >= endX ? -18 : 18);
      const opacity = raw > 0.88 ? Math.max(0.15, 1 - (raw - 0.88) / 0.12) : 1;

      if (raw < 1) {
        setFlyingClones((prev) =>
          prev.map((c) => (c.id === cloneId ? { ...c, x, y, scale, rotate, opacity } : c))
        );
        const h = requestAnimationFrame(animateFlight);
        rafHandlesRef.current.add(h);
      } else {
        setFlyingClones((prev) => prev.filter((c) => c.id !== cloneId));
        triggerAvatarCatchEffect(itemId, isPassive);
      }
    };

    const firstHandle = requestAnimationFrame(animateFlight);
    rafHandlesRef.current.add(firstHandle);
  };

  const handleClosePopover = () => {
    if (popoverClosing) return;
    setPopoverClosing(true);
    popoverTimerRef.current = window.setTimeout(() => {
      setInfoItemId(null);
      setPopoverClosing(false);
    }, 135);
  };

  const handleSmoothContinue = () => {
    if (shopExiting) return;
    setShopExiting(true);
    exitTimerRef.current = window.setTimeout(() => {
      onContinue();
    }, 165);
  };

  const isPassiveVisuallyOwned = (pid: PassiveUpgradeId) =>
    ownedPassives[pid] && !pendingPassiveIds.includes(pid);

  const infoDef = infoItemId ? SHOP_ITEMS_BY_ID[infoItemId] : null;

  return (
    <section
      ref={sectionRef}
      aria-label="חנות חדר הצוות"
      className={`relative flex-1 min-h-0 flex flex-col overflow-hidden bg-gradient-to-b from-[#0d1624] via-[#0a111d] to-[#070b10] ${
        shopExiting ? 'animate-shop-exit' : 'animate-shop-enter'
      }`}
    >
      {/* Hero Avatar + Passive Build Strip + Coins Header */}
      <div className="shrink-0 px-3 pt-2 pb-2 border-b border-slate-800/90 flex items-center justify-between gap-2.5 bg-[#0c1422]/85">
        <div className="flex items-center gap-2.5 min-w-0">
          {/* Avatar Drop Target for Flying Purchases! */}
          <div
            ref={avatarTargetRef}
            className="relative shrink-0 w-[64px] h-[64px] flex items-center justify-center"
          >
            {/* Expanding Halo Ring on Item Catch */}
            {impactBurst && (
              <div
                key={`halo-${impactBurst.id}`}
                className={`pointer-events-none absolute inset-0 rounded-full border-2 animate-impact-halo ${
                  impactBurst.isPassive
                    ? 'border-amber-300 shadow-[0_0_24px_rgba(251,191,36,0.9)]'
                    : 'border-emerald-300 shadow-[0_0_22px_rgba(52,211,153,0.85)]'
                }`}
              />
            )}

            {/* 8 Sparkle Particles on Item Catch */}
            {impactBurst && (
              <div key={`burst-${impactBurst.id}`} className="pointer-events-none absolute inset-0 z-30">
                {IMPACT_PARTICLES.map((p, idx) => (
                  <span
                    key={idx}
                    style={
                      {
                        left: '50%',
                        top: '50%',
                        width: `${p.size}px`,
                        height: `${p.size}px`,
                        animationDelay: `${p.delay}ms`,
                        '--px': `${p.px}px`,
                        '--py': `${p.py}px`,
                      } as React.CSSProperties
                    }
                    className={`absolute rounded-full animate-impact-particle ${
                      impactBurst.isPassive
                        ? idx % 2 === 0
                          ? 'bg-amber-300 shadow-[0_0_8px_#fbbf24]'
                          : 'bg-yellow-100'
                        : idx % 2 === 0
                          ? 'bg-emerald-300 shadow-[0_0_8px_#34d399]'
                          : 'bg-sky-300'
                    }`}
                  />
                ))}
              </div>
            )}

            {/* Squash & Stretch Cel-Shaded Player Avatar (64px) */}
            <div
              key={squashTick > 0 ? `sq-${squashTick}` : 'sq-idle'}
              className={squashTick > 0 ? 'animate-avatar-squash' : ''}
            >
              <UserAvatar
                config={avatar}
                size={64}
                expression={shopMood}
                animated
                littmannEquipped={isPassiveVisuallyOwned('passive_littmann')}
              />
            </div>
          </div>

          <div className="min-w-0 flex flex-col gap-1">
            <h2 className="text-[13.5px] font-black text-white leading-tight truncate">
              חדר הצוות • גל {waveCompleted} הושלם
            </h2>

            {/* Clean Wave / Boss Victory Subtitle */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {bossDefeatedTitle && (
                <span className="text-[10px] font-black text-amber-300">
                  🏆 {bossDefeatedTitle} נוצח!
                </span>
              )}
              {cleanWaveAwarded && (
                <span className="text-[10px] font-black text-emerald-300">
                  ✨ גל נקי +{CLEAN_WAVE_BONUS_COINS} 🪙
                </span>
              )}
              {!bossDefeatedTitle && !cleanWaveAwarded && (
                <span className="text-[9.5px] text-slate-400 font-semibold">
                  החלק בקרוסלה • לחץ על האייקון להסבר
                </span>
              )}
            </div>

            {/* Compact 3-Slot Permanent Run Passives Build Strip */}
            <div className="flex items-center gap-1.5 pt-0.5" aria-label="שדרוגים קבועים בריצה">
              <span className="text-[9px] font-bold text-slate-400">קבועים:</span>
              {PASSIVE_ITEM_IDS.map((pid) => {
                const owned = isPassiveVisuallyOwned(pid);
                const landed = justLandedPassive === pid;
                const pDef = SHOP_ITEMS_BY_ID[pid];
                return (
                  <div
                    key={pid}
                    title={owned ? `${pDef.title} (פעיל למשמרת)` : `${pDef.title} (טרם נרכש)`}
                    className={`w-[24px] h-[24px] rounded-full flex items-center justify-center transition-all ${
                      owned
                        ? 'bg-amber-500/20 ring-1 ring-amber-400/85 shadow-[0_0_10px_rgba(251,191,36,0.35)]'
                        : 'bg-slate-900/90 border border-dashed border-slate-700/85 opacity-35 grayscale'
                    } ${landed ? 'animate-slot-land' : ''}`}
                  >
                    <ItemIcon id={pid} size={20} />
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Coin Balance Pill */}
        <div className="shrink-0 px-2.5 py-1.5 rounded-xl bg-amber-950/75 border border-amber-400/55 flex items-center gap-1 shadow-md">
          <span className="text-xs">🪙</span>
          <span className="font-mono-num text-[14.5px] font-black text-amber-300 leading-none">
            {coins}
          </span>
        </div>
      </div>

      {/* Prominent Pre-Boss Early Warning Banner (Tactical Shopping!) */}
      {bossDef && (
        <div className="shrink-0 mx-3 mt-1.5 rounded-xl bg-gradient-to-l from-rose-950/90 via-amber-950/80 to-rose-950/90 border border-amber-400/75 px-2.5 py-1.5 shadow-[0_0_18px_rgba(245,158,11,0.22)]">
          <div className="flex items-center gap-1.5 text-[11.5px] font-black text-amber-200 leading-tight">
            <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0 animate-pulse" />
            <span>
              ⚠️ הבוס הבא בגל {nextWave}: {bossDef.emoji} {bossDef.title}
            </span>
          </div>
          <p className="text-[10px] text-amber-100/90 font-semibold mt-0.5 leading-snug">
            {bossDef.shopWarning}
          </p>
        </div>
      )}

      {/* Tactile Horizontal Scroll-Snap Carousel */}
      <div className="relative flex-1 min-h-0 flex flex-col justify-center overflow-hidden py-1">
        {/* Carousel Scroll Track */}
        <div
          ref={trackRef}
          onScroll={handleScroll}
          dir="ltr"
          className="flex items-center gap-2.5 overflow-x-auto snap-x snap-mandatory no-scrollbar px-[calc(50%-118px)] py-2"
        >
          {offerIds.map((itemId, idx) => {
            const def = SHOP_ITEMS_BY_ID[itemId];
            if (!def) return null;

            const isCenter = idx === activeIndex;
            const isPassive = def.kind === 'passive';
            const currentPrice = getCurrentShopItemPrice(itemId, purchaseCounts);
            const priceIncreased = currentPrice > def.baseCost;

            const ownedCount = isPassive
              ? ownedPassives[itemId as PassiveUpgradeId]
                ? 1
                : 0
              : inventory[itemId as keyof Inventory];

            const isMaxed = ownedCount >= def.maxOwned;
            const canAfford = coins >= currentPrice && !isMaxed;

            const cardFrame = isPassive
              ? isCenter
                ? 'border-amber-400 bg-gradient-to-b from-violet-950/75 via-[#171832] to-[#0c1120] shadow-[0_0_28px_rgba(251,191,36,0.32)]'
                : 'border-amber-500/45 bg-[#121426]'
              : def.featured
                ? isCenter
                  ? 'border-emerald-400 bg-gradient-to-b from-emerald-950/65 via-[#101c2a] to-[#0a111c] shadow-[0_0_24px_rgba(52,211,153,0.25)]'
                  : 'border-emerald-500/40 bg-[#0f1924]'
                : isCenter
                  ? 'border-sky-400/80 bg-gradient-to-b from-[#132236] via-[#0f1a2b] to-[#0a121f] shadow-[0_0_20px_rgba(56,189,248,0.22)]'
                  : 'border-slate-700/70 bg-[#0e1624]';

            return (
              <div
                key={itemId}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                dir="rtl"
                onClick={() => {
                  if (!isCenter) scrollToCard(idx);
                }}
                className={`relative overflow-hidden snap-center shrink-0 w-[236px] rounded-3xl border-2 p-3 flex flex-col justify-between transition-all duration-200 ${cardFrame} ${
                  isCenter ? 'scale-100 opacity-100' : 'scale-[0.87] opacity-55 cursor-pointer'
                }`}
              >
                {/* Periodic Luminous Gold Shimmer on Permanent Run Passive Cards */}
                {isPassive && !isMaxed && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 -left-16 w-20 bg-gradient-to-r from-transparent via-amber-200/30 to-transparent animate-passive-shimmer"
                  />
                )}

                {/* Top Card Badge Row: Passive vs Consumable Stock */}
                <div className="relative z-10 flex items-center justify-between gap-1 mb-1.5">
                  {isPassive ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gradient-to-l from-amber-500/25 to-violet-500/25 border border-amber-400/65 text-amber-200 text-[9.5px] font-black">
                      <Sparkles className="w-2.5 h-2.5" />
                      <span>קבוע למשמרת</span>
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full bg-slate-900/90 border border-slate-700 text-slate-300 text-[9.5px] font-bold font-mono-num">
                      בתיק: {ownedCount}/{def.maxOwned}
                    </span>
                  )}

                  {priceIncreased && (
                    <span className="px-1.5 py-0.5 rounded-full bg-rose-500/20 border border-rose-400/40 text-rose-200 text-[9px] font-bold">
                      התייקר
                    </span>
                  )}
                </div>

                {/* Center Tappable SVG Icon -> Opens Clean Neutral Info Popover */}
                <div className="relative z-10 flex flex-col items-center text-center my-1">
                  <button
                    ref={(el) => {
                      iconRefs.current[idx] = el;
                    }}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!isCenter) {
                        scrollToCard(idx);
                        return;
                      }
                      setPopoverClosing(false);
                      setInfoItemId(itemId);
                    }}
                    aria-label={`הסבר על ${def.title}`}
                    className="relative group p-1 rounded-full focus:outline-none active:scale-95 transition-transform"
                  >
                    <ItemIcon id={itemId} size={64} />
                    <span className="absolute -bottom-0.5 -left-0.5 w-5 h-5 rounded-full bg-slate-950 border border-sky-400/80 text-sky-300 flex items-center justify-center shadow">
                      <Info className="w-3 h-3" />
                    </span>
                  </button>

                  <h3 className="text-[14.5px] font-black text-white leading-tight mt-2">
                    {def.title}
                  </h3>
                  <p className="text-[11px] text-slate-300 font-medium leading-snug mt-1 min-h-[30px]">
                    {def.shortDesc}
                  </p>
                </div>

                {/* Separated Bottom Buy Button (zero accidental clicks while swiping!) */}
                <button
                  type="button"
                  disabled={!canAfford || !isCenter}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (isCenter && canAfford) handleBuyWithFlight(itemId, idx);
                  }}
                  className={`relative z-10 mt-2 w-full py-2.5 rounded-2xl font-black text-[13px] flex items-center justify-center gap-1.5 transition-all ${
                    isMaxed
                      ? 'bg-emerald-950/60 border border-emerald-500/45 text-emerald-300 cursor-default'
                      : canAfford
                        ? isPassive
                          ? 'bg-gradient-to-l from-amber-400 via-yellow-400 to-amber-500 text-slate-950 shadow-lg active:scale-95'
                          : 'bg-gradient-to-l from-emerald-500 to-green-400 text-slate-950 shadow-lg active:scale-95'
                        : 'bg-slate-900 border border-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {isMaxed ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>{isPassive ? 'נרכש למשמרת' : 'מלא בתיק'}</span>
                    </>
                  ) : (
                    <>
                      <span>קנה</span>
                      <span>•</span>
                      <span className="font-mono-num">{currentPrice} 🪙</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>

        {/* Navigation Arrows + Dots Indicator */}
        <div className="shrink-0 flex items-center justify-center gap-3 mt-1">
          <button
            type="button"
            disabled={activeIndex >= offerIds.length - 1}
            onClick={() => scrollToCard(activeIndex + 1)}
            aria-label="הכרטיס הבא"
            className="w-7 h-7 rounded-full bg-slate-900 border border-slate-700 disabled:opacity-30 text-slate-200 flex items-center justify-center active:scale-90"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <div dir="ltr" className="flex items-center gap-1.5">
            {offerIds.map((id, idx) => (
              <button
                key={id}
                type="button"
                onClick={() => scrollToCard(idx)}
                aria-label={`פריט ${idx + 1}`}
                className={`h-2 rounded-full transition-all ${
                  idx === activeIndex ? 'w-5 bg-amber-400' : 'w-2 bg-slate-700 hover:bg-slate-500'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            disabled={activeIndex <= 0}
            onClick={() => scrollToCard(activeIndex - 1)}
            aria-label="הכרטיס הקודם"
            className="w-7 h-7 rounded-full bg-slate-900 border border-slate-700 disabled:opacity-30 text-slate-200 flex items-center justify-center active:scale-90"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Bottom Continue to Next Wave / Boss CTA */}
      <div className="shrink-0 px-3 py-2.5 bg-[#080d16] border-t border-slate-800/90">
        <button
          type="button"
          onClick={handleSmoothContinue}
          className={`w-full py-3 rounded-2xl font-black text-[15px] flex items-center justify-center gap-2 shadow-xl active:scale-[0.98] transition-transform ${
            bossDef
              ? 'bg-gradient-to-l from-rose-500 via-amber-500 to-amber-400 text-slate-950'
              : 'bg-gradient-to-l from-emerald-500 to-green-400 text-slate-950'
          }`}
        >
          <span>
            {bossDef
              ? `⚔️ היכנס לבוס גל ${nextWave} (${bossDef.title})`
              : `המשך למשמרת (גל ${nextWave})`}
          </span>
          <ArrowLeft className="w-4 h-4" />
        </button>
      </div>

      {/* Flying SVG Clones Arcing Along Quadratic Bezier Path Straight Into the Avatar! */}
      {flyingClones.map((clone) => (
        <div
          key={clone.id}
          aria-hidden="true"
          style={{
            left: `${clone.x}px`,
            top: `${clone.y}px`,
            opacity: clone.opacity,
            transform: `translate(-50%, -50%) scale(${clone.scale}) rotate(${clone.rotate}deg)`,
          }}
          className="pointer-events-none absolute z-50 drop-shadow-[0_6px_16px_rgba(251,191,36,0.55)] will-change-transform"
        >
          <ItemIcon id={clone.itemId} size={58} />
        </div>
      ))}

      {/* Clean Neutral Item Info Popover (Name + Exact Effect + Limit ONLY — NO tactical tips!) */}
      {infoDef && (
        <div
          onClick={handleClosePopover}
          className={`absolute inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4 transition-opacity duration-150 ${
            popoverClosing ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-[320px] rounded-3xl bg-[#0f1929] border border-sky-400/50 p-4 shadow-2xl space-y-3 text-right ${
              popoverClosing ? 'animate-popover-out' : 'animate-popover-in'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <ItemIcon id={infoDef.id} size={48} />
                <div className="min-w-0">
                  <h3 className="text-[15px] font-black text-white leading-tight">
                    {infoDef.title}
                  </h3>
                  <span className="text-[10.5px] font-bold text-amber-300">
                    {infoDef.kind === 'passive' ? 'שדרוג קבוע למשמרת' : 'פריט מתכלה'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClosePopover}
                aria-label="סגור הסבר"
                className="p-1.5 rounded-xl bg-slate-800 text-slate-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-2.5 text-[12px] text-slate-100 leading-relaxed font-medium">
              {infoDef.effectDescription}
            </div>

            <div className="rounded-xl bg-slate-950/80 border border-slate-800 px-2.5 py-2 text-[11px] font-bold text-sky-300">
              מגבלה: <span className="text-slate-200 font-semibold">{infoDef.limitLabel}</span>
            </div>

            <button
              type="button"
              onClick={handleClosePopover}
              className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs"
            >
              סגור
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
