import React, { useState } from 'react';
import {
  Award,
  BarChart3,
  Check,
  Dices,
  Edit3,
  Lock,
  Palette,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import {
  COSMETIC_SHOP_ITEMS,
  applyCosmeticToAvatar,
  findShopItemForSlotValue,
  isCosmeticValueUnlocked,
} from '../data/cosmeticsShop';
import {
  MEDALS,
  MEDAL_GROUP_META,
  TIER_LABELS_HE,
  computeDynamicPlayerTitle,
  countTotalMedalTiers,
  getMaxMedalTiers,
  getMedalProgress,
} from '../data/medalsRegistry';
import {
  ACHIEVEMENTS,
  createRandomAvatar,
  getCardiologySummary,
} from '../services/playerProfile';
import type {
  AchYakarProfile,
  AvatarAccessoryId,
  AvatarConfig,
  CosmeticItem,
  CosmeticSlot,
  RhythmId,
} from '../types/platform';
import { MetallicMedal } from './MetallicMedal';
import { PodiumCharacter3D } from './PodiumCharacter3D';
import {
  USER_BG_THEMES,
  USER_FACIAL_LABELS,
  USER_GEAR_LABELS,
  USER_GLASSES_LABELS,
  USER_HAIR_COLORS,
  USER_HAIR_LABELS,
  USER_LIPSTICK_COLORS,
  USER_OUTFITS,
  USER_SKIN_TONES,
  UserAvatar,
} from './UserAvatar';

export type ProfileTab = 'customize' | 'shop' | 'stats' | 'medals';

interface StaffBadgeModalProps {
  profile: AchYakarProfile;
  initialTab?: ProfileTab;
  rhythmNameLookup?: (id: RhythmId) => string;
  onUpdateAvatar: (avatar: AvatarConfig) => void;
  onRenameOnce: (newName: string) => void;
  onPurchaseCosmetic: (itemId: string) => boolean;
  onClose: () => void;
}

const SHOP_FILTER_TABS: { id: 'all' | CosmeticSlot; label: string }[] = [
  { id: 'all', label: 'הכול' },
  { id: 'outfit', label: '👕 מדים' },
  { id: 'glasses', label: '🕶️ משקפיים' },
  { id: 'gear', label: '🩺 ציוד' },
  { id: 'bg', label: '✨ רקעים' },
  { id: 'accessory', label: '👑 VIP' },
];

export const StaffBadgeModal: React.FC<StaffBadgeModalProps> = ({
  profile,
  initialTab = 'customize',
  rhythmNameLookup,
  onUpdateAvatar,
  onRenameOnce,
  onPurchaseCosmetic,
  onClose,
}) => {
  const [tab, setTab] = useState<ProfileTab>(initialTab);
  const [avatarSubTab, setAvatarSubTab] = useState<'face' | 'outfit' | 'gear' | 'bg'>('face');
  const [shopFilter, setShopFilter] = useState<'all' | CosmeticSlot>('all');
  const [previewItem, setPreviewItem] = useState<CosmeticItem | null>(null);
  const [buyFeedback, setBuyFeedback] = useState<string | null>(null);
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(profile.displayName);

  const { avatar } = profile;
  const cardioSummary = getCardiologySummary(profile.cardiology);
  const playerTitle = computeDynamicPlayerTitle(profile);
  const totalMedalTiers = countTotalMedalTiers(profile);
  const maxMedalTiers = getMaxMedalTiers();

  const unlockedAchievementAccessories: AvatarAccessoryId[] = [
    'none',
    ...ACHIEVEMENTS.filter((a) => a.isUnlocked(profile)).map((a) => a.id),
  ];

  const previewAvatar = previewItem ? applyCosmeticToAvatar(avatar, previewItem) : avatar;

  const setField = <K extends keyof AvatarConfig>(field: K, value: AvatarConfig[K]) => {
    setPreviewItem(null);
    onUpdateAvatar({ ...avatar, [field]: value });
  };

  const handleSlotPick = (slot: CosmeticSlot, value: number | AvatarAccessoryId) => {
    const unlocked = isCosmeticValueUnlocked(
      slot,
      value,
      profile.ownedCosmeticIds,
      unlockedAchievementAccessories
    );
    if (!unlocked) {
      const shopItem = findShopItemForSlotValue(slot, value);
      if (shopItem) {
        setPreviewItem(shopItem);
        setShopFilter(slot);
        setTab('shop');
      }
      return;
    }
    setField(slot as keyof AvatarConfig, value as never);
  };

  const handleRandomize = () => {
    setPreviewItem(null);
    onUpdateAvatar(createRandomAvatar(unlockedAchievementAccessories));
  };

  const handleConfirmRename = () => {
    const cleaned = draftName.trim().slice(0, 16);
    if (cleaned.length < 2) return;
    onRenameOnce(cleaned);
    setEditingName(false);
  };

  const handleBuy = (item: CosmeticItem) => {
    const ok = onPurchaseCosmetic(item.id);
    if (ok) {
      setPreviewItem(null);
      setBuyFeedback(`תתחדש/י! ${item.title} נלבש על הדמות ✨`);
      window.setTimeout(() => setBuyFeedback(null), 2400);
    } else {
      setBuyFeedback('חסרים מטבעות בקופה — עוד קצת תרגול וזה שלך! 🪙');
      window.setTimeout(() => setBuyFeedback(null), 2200);
    }
  };

  const filteredShopItems =
    shopFilter === 'all'
      ? COSMETIC_SHOP_ITEMS
      : COSMETIC_SHOP_ITEMS.filter((i) => i.slot === shopFilter);

  const cardioPharmAcc =
    profile.cardiology.pharmTotalAnswered > 0
      ? Math.round(
          (profile.cardiology.pharmTotalCorrect / profile.cardiology.pharmTotalAnswered) * 100
        )
      : null;

  const pharm1Acc =
    profile.pharmacology1.practiceTotalAnswered > 0
      ? Math.round(
          (profile.pharmacology1.practiceTotalCorrect /
            profile.pharmacology1.practiceTotalAnswered) *
            100
        )
      : null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-2.5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[385px] max-h-[92dvh] rounded-3xl bg-[#0c1421] border border-amber-400/35 shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Top Profile Identity Banner */}
        <div className="shrink-0 bg-gradient-to-l from-amber-950/45 via-[#111b2c] to-[#0b1220] border-b border-slate-800 px-3.5 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <UserAvatar config={previewAvatar} size={50} />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-[15.5px] font-black text-white truncate">
                    {profile.displayName || 'סטודנט/ית'}
                  </span>
                  {!profile.nameChangeUsed && !editingName && (
                    <button
                      type="button"
                      onClick={() => {
                        setDraftName(profile.displayName);
                        setEditingName(true);
                      }}
                      title="שינוי שם חד-פעמי"
                      className="p-1 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300"
                    >
                      <Edit3 className="w-3 h-3" />
                    </button>
                  )}
                </div>
                <div className="text-[10.5px] font-extrabold text-amber-300">{playerTitle}</div>
                <div className="flex items-center gap-2 mt-0.5 text-[10px] font-bold text-slate-300">
                  <span className="font-mono-num text-amber-300">
                    🪙 {profile.bankCoins.toLocaleString('en-US')}
                  </span>
                  <span className="text-slate-600">•</span>
                  <span className="font-mono-num text-emerald-300">
                    🏅 {totalMedalTiers}/{maxMedalTiers}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="סגור פרופיל"
              className="w-8 h-8 rounded-xl bg-slate-800/80 border border-slate-700 text-slate-300 hover:text-white flex items-center justify-center shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {editingName && (
            <div className="mt-2.5 rounded-xl bg-slate-900/95 border border-amber-400/40 p-2 space-y-1.5">
              <div className="text-[10.5px] font-bold text-amber-200">
                שינוי כינוי חד-פעמי (2–16 תווים):
              </div>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  maxLength={16}
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  className="flex-1 min-w-0 rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs font-bold text-white focus:border-amber-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleConfirmRename}
                  disabled={draftName.trim().length < 2}
                  className="px-2.5 py-1.5 rounded-lg bg-amber-400 text-slate-950 text-xs font-black disabled:opacity-40"
                >
                  שמור
                </button>
                <button
                  type="button"
                  onClick={() => setEditingName(false)}
                  className="px-2 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs font-bold"
                >
                  ביטול
                </button>
              </div>
            </div>
          )}

          {/* 4 Main Profile Tabs */}
          <div className="grid grid-cols-4 gap-1 mt-2.5 bg-slate-950/80 p-1 rounded-xl border border-slate-800/90">
            <button
              type="button"
              onClick={() => {
                setPreviewItem(null);
                setTab('customize');
              }}
              className={`py-1.5 rounded-lg text-[10.5px] font-black flex items-center justify-center gap-1 transition-all ${
                tab === 'customize'
                  ? 'bg-amber-500/20 text-amber-200 border border-amber-400/45'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Palette className="w-3.5 h-3.5" />
              <span>דמות</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('shop')}
              className={`py-1.5 rounded-lg text-[10.5px] font-black flex items-center justify-center gap-1 transition-all ${
                tab === 'shop'
                  ? 'bg-sky-500/20 text-sky-200 border border-sky-400/45'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>חנות</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setPreviewItem(null);
                setTab('medals');
              }}
              className={`py-1.5 rounded-lg text-[10.5px] font-black flex items-center justify-center gap-1 transition-all ${
                tab === 'medals'
                  ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/45'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              <span>מדליות</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setPreviewItem(null);
                setTab('stats');
              }}
              className={`py-1.5 rounded-lg text-[10.5px] font-black flex items-center justify-center gap-1 transition-all ${
                tab === 'stats'
                  ? 'bg-violet-500/20 text-violet-200 border border-violet-400/45'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>נתונים</span>
            </button>
          </div>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 min-h-0 overflow-y-auto custom-scroll p-3.5 space-y-3">
          {/* ================= TAB 1: CUSTOMIZE AVATAR ================= */}
          {tab === 'customize' && (
            <>
              <div className="rounded-2xl bg-slate-900/75 border border-slate-800 p-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <UserAvatar config={avatar} size={66} />
                  <PodiumCharacter3D config={avatar} rank={1} width={54} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={handleRandomize}
                    className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/45 text-amber-200 text-[11px] font-black flex items-center gap-1 active:scale-95"
                  >
                    <Dices className="w-3.5 h-3.5" />
                    <span>הגרל</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('shop')}
                    className="px-3 py-1.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/45 text-sky-200 text-[11px] font-black flex items-center gap-1 active:scale-95"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>חנות 🪙</span>
                  </button>
                </div>
              </div>

              {/* Avatar Sub-Tabs */}
              <div className="grid grid-cols-4 gap-1 bg-slate-950/75 p-1 rounded-xl border border-slate-800">
                {(
                  [
                    { id: 'face', label: 'פנים ושיער' },
                    { id: 'outfit', label: 'מדים' },
                    { id: 'gear', label: 'ציוד' },
                    { id: 'bg', label: 'רקע ותג' },
                  ] as const
                ).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setAvatarSubTab(st.id)}
                    className={`py-1.5 rounded-lg text-[10.5px] font-black transition-all ${
                      avatarSubTab === st.id
                        ? 'bg-slate-800 text-amber-200 border border-amber-400/35'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>

              {avatarSubTab === 'face' && (
                <div className="space-y-3">
                  <div>
                    <div className="text-[11px] font-black text-slate-300 mb-1.5">גוון עור</div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {USER_SKIN_TONES.map((tone, idx) => (
                        <button
                          key={tone}
                          type="button"
                          onClick={() => setField('skin', idx)}
                          className={`w-8 h-8 rounded-full border-2 transition-transform active:scale-90 ${
                            avatar.skin === idx ? 'border-amber-300 scale-110' : 'border-slate-700'
                          }`}
                          style={{ backgroundColor: tone }}
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-black text-slate-300 mb-1.5">תסרוקת / כיסוי ראש</div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {USER_HAIR_LABELS.map((label, idx) => (
                        <button
                          key={label}
                          type="button"
                          onClick={() => setField('hair', idx)}
                          className={`py-1.5 px-2 rounded-xl text-[11px] font-bold border transition-all ${
                            avatar.hair === idx
                              ? 'bg-amber-500/20 border-amber-400 text-amber-100'
                              : 'bg-slate-900 border-slate-800 text-slate-300'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-black text-slate-300 mb-1.5">צבע שיער / כיסוי</div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {USER_HAIR_COLORS.map((color, idx) => (
                        <button
                          key={color}
                          type="button"
                          onClick={() => setField('hairColor', idx)}
                          className={`w-7 h-7 rounded-full border-2 transition-transform active:scale-90 ${
                            avatar.hairColor === idx
                              ? 'border-amber-300 scale-110'
                              : 'border-slate-700'
                          }`}
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <div className="text-[11px] font-black text-slate-300 mb-1.5">פנים</div>
                      <div className="grid grid-cols-2 gap-1">
                        {USER_FACIAL_LABELS.map((label, idx) => (
                          <button
                            key={label}
                            type="button"
                            onClick={() => setField('facial', idx)}
                            className={`py-1 px-1.5 rounded-lg text-[10px] font-bold border ${
                              avatar.facial === idx
                                ? 'bg-amber-500/20 border-amber-400 text-amber-100'
                                : 'bg-slate-900 border-slate-800 text-slate-400'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="text-[11px] font-black text-slate-300 mb-1.5">שפתון</div>
                      <div className="grid grid-cols-2 gap-1">
                        {USER_LIPSTICK_COLORS.map((item, idx) => (
                          <button
                            key={item.label}
                            type="button"
                            onClick={() => setField('lipstick', idx)}
                            className={`py-1 px-1.5 rounded-lg text-[10px] font-bold border flex items-center justify-center gap-1 ${
                              avatar.lipstick === idx
                                ? 'bg-rose-500/20 border-rose-400 text-rose-100'
                                : 'bg-slate-900 border-slate-800 text-slate-400'
                            }`}
                          >
                            {item.color && (
                              <span
                                className="w-2.5 h-2.5 rounded-full"
                                style={{ backgroundColor: item.color }}
                              />
                            )}
                            <span>{item.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {avatarSubTab === 'outfit' && (
                <div className="grid grid-cols-2 gap-1.5">
                  {USER_OUTFITS.map((preset, idx) => {
                    const unlocked = isCosmeticValueUnlocked('outfit', idx, profile.ownedCosmeticIds);
                    const shopItem = findShopItemForSlotValue('outfit', idx);
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => handleSlotPick('outfit', idx)}
                        className={`p-2 rounded-xl border text-right flex items-center justify-between gap-2 transition-all ${
                          avatar.outfit === idx
                            ? 'bg-amber-500/20 border-amber-400 text-white'
                            : unlocked
                              ? 'bg-slate-900 border-slate-800 text-slate-300'
                              : 'bg-slate-900/50 border-slate-800/80 text-slate-400'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-4 h-4 rounded-md border border-white/30 shrink-0"
                            style={{ backgroundColor: preset.primary }}
                          />
                          <span className="text-[11px] font-bold truncate">{preset.label}</span>
                        </div>
                        {!unlocked && shopItem && (
                          <span className="shrink-0 text-[9.5px] font-mono-num font-black text-amber-300 flex items-center gap-0.5">
                            <Lock className="w-2.5 h-2.5" />
                            {shopItem.price}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {avatarSubTab === 'gear' && (
                <div className="space-y-3">
                  <div>
                    <div className="text-[11px] font-black text-slate-300 mb-1.5">משקפיים</div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {USER_GLASSES_LABELS.map((label, idx) => {
                        const unlocked = isCosmeticValueUnlocked(
                          'glasses',
                          idx,
                          profile.ownedCosmeticIds
                        );
                        const shopItem = findShopItemForSlotValue('glasses', idx);
                        return (
                          <button
                            key={label}
                            type="button"
                            onClick={() => handleSlotPick('glasses', idx)}
                            className={`py-1.5 px-2 rounded-xl border text-[11px] font-bold flex items-center justify-between gap-1 ${
                              avatar.glasses === idx
                                ? 'bg-amber-500/20 border-amber-400 text-amber-100'
                                : 'bg-slate-900 border-slate-800 text-slate-300'
                            }`}
                          >
                            <span className="truncate">{label}</span>
                            {!unlocked && shopItem && (
                              <span className="text-[9.5px] font-mono-num text-amber-300 flex items-center gap-0.5 shrink-0">
                                <Lock className="w-2.5 h-2.5" />
                                {shopItem.price}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-black text-slate-300 mb-1.5">ציוד משמרת</div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {USER_GEAR_LABELS.map((label, idx) => {
                        const unlocked = isCosmeticValueUnlocked(
                          'gear',
                          idx,
                          profile.ownedCosmeticIds
                        );
                        const shopItem = findShopItemForSlotValue('gear', idx);
                        return (
                          <button
                            key={label}
                            type="button"
                            onClick={() => handleSlotPick('gear', idx)}
                            className={`py-1.5 px-2 rounded-xl border text-[11px] font-bold flex items-center justify-between gap-1 ${
                              avatar.gear === idx
                                ? 'bg-amber-500/20 border-amber-400 text-amber-100'
                                : 'bg-slate-900 border-slate-800 text-slate-300'
                            }`}
                          >
                            <span className="truncate">{label}</span>
                            {!unlocked && shopItem && (
                              <span className="text-[9.5px] font-mono-num text-amber-300 flex items-center gap-0.5 shrink-0">
                                <Lock className="w-2.5 h-2.5" />
                                {shopItem.price}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {avatarSubTab === 'bg' && (
                <div className="space-y-3">
                  <div>
                    <div className="text-[11px] font-black text-slate-300 mb-1.5">רקע מדליון</div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {USER_BG_THEMES.map((theme, idx) => {
                        const unlocked = isCosmeticValueUnlocked(
                          'bg',
                          idx,
                          profile.ownedCosmeticIds
                        );
                        const shopItem = findShopItemForSlotValue('bg', idx);
                        return (
                          <button
                            key={theme.label}
                            type="button"
                            onClick={() => handleSlotPick('bg', idx)}
                            className={`p-2 rounded-xl border text-center flex flex-col items-center gap-1 ${
                              avatar.bg === idx
                                ? 'border-amber-400 bg-amber-500/15'
                                : 'border-slate-800 bg-slate-900'
                            }`}
                          >
                            <span
                              className="w-6 h-6 rounded-full border-2"
                              style={{
                                background: `linear-gradient(135deg, ${theme.from}, ${theme.to})`,
                                borderColor: theme.ring,
                              }}
                            />
                            <span className="text-[10px] font-bold text-slate-200 truncate w-full">
                              {theme.label}
                            </span>
                            {!unlocked && shopItem && (
                              <span className="text-[9px] font-mono-num text-amber-300">
                                🔒 {shopItem.price}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-black text-slate-300 mb-1.5">תגי יוקרה לפודיום</div>
                    <div className="space-y-1.5">
                      <button
                        type="button"
                        onClick={() => setField('accessory', 'none')}
                        className={`w-full px-3 py-2 rounded-xl border text-right text-[11px] font-bold ${
                          avatar.accessory === 'none'
                            ? 'bg-amber-500/20 border-amber-400 text-white'
                            : 'bg-slate-900 border-slate-800 text-slate-300'
                        }`}
                      >
                        ללא תג מיוחד
                      </button>
                      {ACHIEVEMENTS.map((ach) => {
                        const unlocked = ach.isUnlocked(profile);
                        return (
                          <button
                            key={ach.id}
                            type="button"
                            onClick={() => handleSlotPick('accessory', ach.id)}
                            className={`w-full px-3 py-2 rounded-xl border text-right flex items-center justify-between gap-2 ${
                              avatar.accessory === ach.id
                                ? 'bg-amber-500/20 border-amber-400 text-white'
                                : unlocked
                                  ? 'bg-slate-900 border-slate-800 text-slate-200'
                                  : 'bg-slate-900/50 border-slate-800/70 text-slate-400'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-[11.5px] font-black flex items-center gap-1.5">
                                <span>{ach.emoji}</span>
                                <span>{ach.title}</span>
                              </div>
                              <div className="text-[10px] text-slate-400 truncate">
                                {ach.requirement}
                              </div>
                            </div>
                            <span
                              className={`shrink-0 text-[10px] font-black px-2 py-0.5 rounded-full ${
                                unlocked
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : 'bg-slate-800 text-slate-400'
                              }`}
                            >
                              {ach.progressText(profile)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {/* ================= TAB 2: COSMETICS SHOP ================= */}
          {tab === 'shop' && (
            <>
              <div className="rounded-2xl bg-gradient-to-l from-amber-950/45 via-slate-900 to-slate-900 border border-amber-400/35 p-3 flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <PodiumCharacter3D config={previewAvatar} rank={1} width={58} />
                  <div className="min-w-0">
                    <div className="inline-flex items-center gap-1 text-[10px] font-black text-amber-300">
                      <Sparkles className="w-3 h-3" />
                      <span>חנות הקוסמטיקה המאוחדת</span>
                    </div>
                    <div className="text-[12.5px] font-black text-white mt-0.5">
                      {previewItem ? `תצוגה: ${previewItem.title}` : 'עצב/י לוק ייחודי לפודיום 3D'}
                    </div>
                    <p className="text-[10px] text-slate-400 mt-0.5 leading-snug">
                      מטבעות מכל 6 הקורסים קונים כאן סטייל — המשחקים עצמם 100% הוגנים ושווים לכולם.
                    </p>
                  </div>
                </div>
              </div>

              {buyFeedback && (
                <div className="rounded-xl bg-amber-500/20 border border-amber-400/50 px-3 py-2 text-center text-[11.5px] font-black text-amber-100 animate-medal-pop">
                  {buyFeedback}
                </div>
              )}

              {/* Shop Category Filter Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {SHOP_FILTER_TABS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setShopFilter(f.id)}
                    className={`shrink-0 px-2.5 py-1 rounded-xl text-[10.5px] font-black border transition-all ${
                      shopFilter === f.id
                        ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                        : 'bg-slate-900 border-slate-800 text-slate-400'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="space-y-2">
                {filteredShopItems.map((item) => {
                  const owned = profile.ownedCosmeticIds.includes(item.id);
                  const equipped = avatar[item.slot] === item.value;
                  const canAfford = profile.bankCoins >= item.price;
                  const rarityBorder =
                    item.rarity === 'gold'
                      ? 'border-amber-400/55 bg-gradient-to-l from-amber-950/35 to-slate-900/90'
                      : item.rarity === 'rare'
                        ? 'border-sky-400/40 bg-slate-900/90'
                        : 'border-slate-800 bg-slate-900/80';

                  return (
                    <div
                      key={item.id}
                      onClick={() => setPreviewItem(item)}
                      className={`rounded-2xl border p-2.5 flex items-center justify-between gap-2.5 cursor-pointer transition-all ${rarityBorder} ${
                        previewItem?.id === item.id ? 'ring-2 ring-amber-400/60' : ''
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-slate-950/90 border border-slate-700/80 flex items-center justify-center text-lg shrink-0">
                          {item.emoji}
                        </div>
                        <div className="min-w-0">
                          <div className="text-[12px] font-black text-white truncate">
                            {item.title}
                          </div>
                          <div className="text-[10px] text-slate-400 leading-snug">
                            {item.subtitle}
                          </div>
                        </div>
                      </div>

                      {owned ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPreviewItem(null);
                            onUpdateAvatar(applyCosmeticToAvatar(avatar, item));
                          }}
                          className={`shrink-0 px-2.5 py-1.5 rounded-xl text-[10.5px] font-black flex items-center gap-1 ${
                            equipped
                              ? 'bg-emerald-500/25 border border-emerald-400/60 text-emerald-200'
                              : 'bg-slate-800 border border-slate-700 text-slate-200 hover:border-amber-400/50'
                          }`}
                        >
                          {equipped ? (
                            <>
                              <Check className="w-3 h-3" />
                              <span>לבוש</span>
                            </>
                          ) : (
                            <span>לבש</span>
                          )}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleBuy(item);
                          }}
                          disabled={!canAfford}
                          className={`shrink-0 px-2.5 py-1.5 rounded-xl text-[11px] font-mono-num font-black transition-all active:scale-95 ${
                            canAfford
                              ? 'bg-gradient-to-l from-amber-500 to-yellow-400 text-slate-950 shadow-md'
                              : 'bg-slate-800/80 border border-slate-700 text-slate-500'
                          }`}
                        >
                          🪙 {item.price}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {/* ================= TAB 3: MEDALS ================= */}
          {tab === 'medals' && (
            <div className="space-y-4">
              {MEDAL_GROUP_META.map((group) => {
                const items = MEDALS.filter((m) => m.group === group.id);
                return (
                  <div key={group.id} className="space-y-2">
                    <div className="flex items-center justify-between px-0.5">
                      <h3 className="text-[12.5px] font-black text-white">{group.title}</h3>
                      <span className="text-[10px] font-bold text-slate-400">{group.subtitle}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {items.map((medal) => {
                        const prog = getMedalProgress(medal, profile);
                        return (
                          <div
                            key={medal.id}
                            className="rounded-2xl bg-slate-900/85 border border-slate-800 p-2.5 flex flex-col items-center text-center"
                          >
                            <MetallicMedal tier={prog.tier} emoji={medal.emoji} size={46} />
                            <div className="text-[11.5px] font-black text-white mt-1 leading-tight">
                              {medal.title}
                            </div>
                            <div className="text-[9.5px] text-slate-400 mt-0.5 leading-snug">
                              {medal.description}
                            </div>
                            <div className="w-full h-1.5 rounded-full bg-slate-950 mt-2 overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all ${
                                  prog.tier === 'gold'
                                    ? 'bg-amber-400'
                                    : prog.tier === 'silver'
                                      ? 'bg-slate-300'
                                      : prog.tier === 'bronze'
                                        ? 'bg-orange-400'
                                        : 'bg-emerald-500/70'
                                }`}
                                style={{ width: `${prog.progressPct}%` }}
                              />
                            </div>
                            <div className="mt-1 text-[9.5px] font-mono-num font-bold text-slate-300">
                              {prog.tier === 'gold'
                                ? `זהב מלא (${prog.value}) 🥇`
                                : `${prog.value}/${prog.nextThreshold} ${
                                    prog.tier !== 'none'
                                      ? `· ${TIER_LABELS_HE[prog.tier]}`
                                      : ''
                                  }`}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* ================= TAB 4: CAREER STATS ================= */}
          {tab === 'stats' && (
            <div className="space-y-3">
              {/* Pharmacology 1 Career Card */}
              <div className="rounded-2xl bg-violet-950/35 border border-violet-400/30 p-3 space-y-2">
                <div className="text-[12px] font-black text-violet-200 flex items-center justify-between">
                  <span>💊 פרמקולוגיה</span>
                  <span className="text-[10px] font-bold text-violet-300/80">
                    {profile.pharmacology1.examSimsCompleted} סימולציות מבחן
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  <div className="rounded-xl bg-slate-950/75 border border-slate-800 py-2 px-1.5 text-center">
                    <div className="font-mono-num text-[15px] font-black text-amber-300">
                      {profile.pharmacology1.bestOverallScore.toLocaleString('en-US')}
                    </div>
                    <div className="text-[9.5px] text-slate-400 font-bold">שיא חדר תרופות</div>
                  </div>
                  <div className="rounded-xl bg-slate-950/75 border border-slate-800 py-2 px-1.5 text-center">
                    <div className="font-mono-num text-[15px] font-black text-violet-300">
                      {pharm1Acc !== null ? `${pharm1Acc}%` : '—'}
                    </div>
                    <div className="text-[9.5px] text-slate-400 font-bold">דיוק תרגול</div>
                  </div>
                  <div className="rounded-xl bg-slate-950/75 border border-slate-800 py-2 px-1.5 text-center">
                    <div className="font-mono-num text-[15px] font-black text-emerald-300">
                      {profile.pharmacology1.bestExamSimScore > 0
                        ? `${profile.pharmacology1.bestExamSimScore}`
                        : '—'}
                    </div>
                    <div className="text-[9.5px] text-slate-400 font-bold">שיא מבחן (50)</div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-3 text-center">
                  <div className="text-[10.5px] font-bold text-slate-400">שיא קרדיולוגיה (מיון)</div>
                  <div className="font-mono-num text-xl font-black text-amber-300 mt-0.5">
                    {profile.cardiology.bestOverallScore.toLocaleString('en-US')}
                  </div>
                </div>
                <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-3 text-center">
                  <div className="text-[10.5px] font-bold text-slate-400">דיוק אק״ג מצטבר</div>
                  <div className="font-mono-num text-xl font-black text-emerald-300 mt-0.5">
                    {cardioSummary.accuracyPct !== null ? `${cardioSummary.accuracyPct}%` : '—'}
                  </div>
                </div>
                <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-3 text-center">
                  <div className="text-[10.5px] font-bold text-slate-400">מטופלים שפונו</div>
                  <div className="font-mono-num text-xl font-black text-sky-300 mt-0.5">
                    {profile.cardiology.totalPatientsCleared}
                  </div>
                </div>
                <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-3 text-center">
                  <div className="text-[10.5px] font-bold text-slate-400">תרופות קרדיו (דיוק)</div>
                  <div className="font-mono-num text-xl font-black text-violet-300 mt-0.5">
                    {cardioPharmAcc !== null ? `${cardioPharmAcc}%` : '—'}
                  </div>
                </div>
              </div>

              {(cardioSummary.strongestRhythm || cardioSummary.weakestRhythm) && rhythmNameLookup && (
                <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-3 space-y-2 text-[11.5px]">
                  {cardioSummary.strongestRhythm && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 font-bold">💪 הכי חזק/ה באק״ג:</span>
                      <span className="font-black text-emerald-300">
                        {rhythmNameLookup(cardioSummary.strongestRhythm)}
                      </span>
                    </div>
                  )}
                  {cardioSummary.weakestRhythm && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 font-bold">🎯 שווה חיזוק באק״ג:</span>
                      <span className="font-black text-rose-300">
                        {rhythmNameLookup(cardioSummary.weakestRhythm)}
                      </span>
                    </div>
                  )}
                </div>
              )}

              <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-3 space-y-2">
                <div className="text-[11.5px] font-black text-white">שליטה לפי משפחות מקצבים</div>
                {(
                  [
                    { label: 'סינוס ופעימות מוקדמות', val: cardioSummary.familyAccuracy.sinus },
                    { label: 'על-חדריות (AFib / Flutter / SVT)', val: cardioSummary.familyAccuracy.svt },
                    { label: 'חסמי הולכה (AV Blocks)', val: cardioSummary.familyAccuracy.avBlocks },
                    { label: 'חדריות ו-SOS', val: cardioSummary.familyAccuracy.ventricular },
                  ] as const
                ).map((row) => (
                  <div key={row.label} className="space-y-1">
                    <div className="flex items-center justify-between text-[10.5px]">
                      <span className="text-slate-300 font-bold">{row.label}</span>
                      <span className="font-mono-num font-black text-slate-200">
                        {row.val !== null ? `${row.val}%` : 'טרם תורגל'}
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-950 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-l from-emerald-400 to-sky-400"
                        style={{ width: `${row.val ?? 0}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
