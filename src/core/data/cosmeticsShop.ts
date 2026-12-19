import type { AvatarConfig, CosmeticItem, CosmeticSlot } from '../types/platform';

/**
 * Unified Cosmetics Shop for the 3D Character & Podium Identity.
 * Coins earned across ALL courses buy pure visual cosmetics — keeping every game 100% fair!
 */
export const COSMETIC_SHOP_ITEMS: CosmeticItem[] = [
  // --- Outfits ---
  {
    id: 'outfit_doctor_coat',
    slot: 'outfit',
    value: 6,
    title: 'חלוק רופא לבן',
    subtitle: 'קלאסיקה חדה עם צווארון ודשים לפודיום',
    price: 120,
    emoji: '🥼',
    rarity: 'classic',
  },
  {
    id: 'outfit_burgundy_scrubs',
    slot: 'outfit',
    value: 3,
    title: 'מדי בורדו יוקרתיים',
    subtitle: 'מדי משמרת בגוון בורדו-יין בולט',
    price: 80,
    emoji: '🩺',
    rarity: 'classic',
  },
  {
    id: 'outfit_lilac_scrubs',
    slot: 'outfit',
    value: 4,
    title: 'מדי לילך פרמקולוגיה',
    subtitle: 'סטייל מרענן בסגול קליני',
    price: 90,
    emoji: '💜',
    rarity: 'classic',
  },
  {
    id: 'outfit_icu_ultra',
    slot: 'outfit',
    value: 11,
    title: 'מדי טיפול נמרץ אולטרה',
    subtitle: 'כחול-רויאל עמוק עם פסי תכלת זוהרים',
    price: 220,
    emoji: '⚡',
    rarity: 'rare',
  },
  {
    id: 'outfit_ach_yakar_gold',
    slot: 'outfit',
    value: 10,
    title: 'מדי VIP "אח יקר" זהב',
    subtitle: 'אובסידיאן שחור עם עיטורי זהב מלכותיים',
    price: 420,
    emoji: '✨',
    rarity: 'gold',
  },

  // --- Glasses ---
  {
    id: 'glasses_goggles',
    slot: 'glasses',
    value: 3,
    title: 'משקפי מגן קליניים',
    subtitle: 'מוכן/ה לפרוצדורה סטרילית בחדר ניתוח',
    price: 75,
    emoji: '🥽',
    rarity: 'classic',
  },
  {
    id: 'glasses_aviators',
    slot: 'glasses',
    value: 4,
    title: 'משקפי טייסים',
    subtitle: 'לוק קול במיוחד על פודיום המובילים',
    price: 130,
    emoji: '🕶️',
    rarity: 'rare',
  },
  {
    id: 'glasses_yigal',
    slot: 'glasses',
    value: 6,
    title: 'משקפי ד״ר יגאל',
    subtitle: 'מבט שבוחן כל מרווח PR מקילומטר',
    price: 160,
    emoji: '👨‍⚕️',
    rarity: 'rare',
  },
  {
    id: 'glasses_neon_pink',
    slot: 'glasses',
    value: 7,
    title: 'משקפי ורוד-ניאון',
    subtitle: 'סטייל בולט שגונב את ההצגה',
    price: 150,
    emoji: '💖',
    rarity: 'rare',
  },

  // --- Gear ---
  {
    id: 'gear_penlight',
    slot: 'gear',
    value: 3,
    title: 'עט-פנס אישונים',
    subtitle: 'תמיד מוכן לבדיקה נוירולוגית מהירה',
    price: 70,
    emoji: '🔦',
    rarity: 'classic',
  },
  {
    id: 'gear_er_coffee',
    slot: 'gear',
    value: 4,
    title: 'כוס קפה משמרת',
    subtitle: 'דלק חיוני לפני מבחן בפרמקולוגיה',
    price: 110,
    emoji: '☕',
    rarity: 'rare',
  },

  // --- Medallion Backgrounds ---
  {
    id: 'bg_night_violet',
    slot: 'bg',
    value: 3,
    title: 'רקע סגול לילה',
    subtitle: 'מדליון באווירת משמרת לילה',
    price: 90,
    emoji: '🌌',
    rarity: 'classic',
  },
  {
    id: 'bg_sunset',
    slot: 'bg',
    value: 4,
    title: 'רקע שקיעה חמה',
    subtitle: 'גרדיאנט כתום-אש זוהר',
    price: 110,
    emoji: '🌅',
    rarity: 'classic',
  },
  {
    id: 'bg_pink_lilac',
    slot: 'bg',
    value: 5,
    title: 'רקע ורוד-לילך',
    subtitle: 'זוהר רוז-לילך אסתטי',
    price: 120,
    emoji: '🌸',
    rarity: 'rare',
  },
  {
    id: 'bg_royal_gold',
    slot: 'bg',
    value: 6,
    title: 'רקע זהב קליני',
    subtitle: 'מדליון בגימור זהב מוברש',
    price: 200,
    emoji: '🏆',
    rarity: 'gold',
  },
  {
    id: 'bg_ach_yakar_aura',
    slot: 'bg',
    value: 8,
    title: 'הילת "אח יקר" קוסמית',
    subtitle: 'הרקע הנדיר ביותר — זהב וכחול-לילה נוצץ',
    price: 380,
    emoji: '🌟',
    rarity: 'gold',
  },

  // --- Signature Gold Accessory ---
  {
    id: 'acc_gold_steth_shop',
    slot: 'accessory',
    value: 'gold_steth',
    title: 'סטטוסקופ מוזהב ✨🩺',
    subtitle: 'סמל הדגל של "אח יקר" על צוואר הדמות ב-3D!',
    price: 350,
    emoji: '🩺',
    rarity: 'gold',
  },
];

export const COSMETIC_BY_ID = new Map<string, CosmeticItem>(
  COSMETIC_SHOP_ITEMS.map((item) => [item.id, item])
);

/** Find if a given (slot, value) requires a shop purchase */
export function findShopItemForSlotValue(
  slot: CosmeticSlot,
  value: number | string
): CosmeticItem | undefined {
  return COSMETIC_SHOP_ITEMS.find((item) => item.slot === slot && item.value === value);
}

/** Check whether a specific slot value is unlocked (free starter OR owned in shop OR achievement unlocked) */
export function isCosmeticValueUnlocked(
  slot: CosmeticSlot,
  value: number | string,
  ownedCosmeticIds: string[],
  achievementUnlockedIds: string[] = []
): boolean {
  if (slot === 'accessory') {
    if (value === 'none') return true;
    if (achievementUnlockedIds.includes(String(value))) return true;
    const shopItem = findShopItemForSlotValue('accessory', value);
    return shopItem ? ownedCosmeticIds.includes(shopItem.id) : false;
  }
  const shopItem = findShopItemForSlotValue(slot, value);
  if (!shopItem) return true; // Starter free item
  return ownedCosmeticIds.includes(shopItem.id);
}

export function applyCosmeticToAvatar(avatar: AvatarConfig, item: CosmeticItem): AvatarConfig {
  return {
    ...avatar,
    [item.slot]: item.value,
  } as AvatarConfig;
}
