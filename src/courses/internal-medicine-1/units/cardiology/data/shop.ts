import type {
  ConsumableItemId,
  OwnedPassives,
  PassiveUpgradeId,
  ShopItemId,
} from '../types/game';

export interface ShopItemDefinition {
  id: ShopItemId;
  kind: 'consumable' | 'passive';
  title: string;
  shortLabel: string;
  baseCost: number;
  /** Additional coin cost added per previous purchase of this item in the same Endless run */
  priceStepPerBuy: number;
  /** Concise card caption */
  shortDesc: string;
  /** Clean neutral info popover explanation: EXACTLY what the item does (NO tactical tips!) */
  effectDescription: string;
  /** Clear neutral limit / cooldown line shown in info popover */
  limitLabel: string;
  toastText: string;
  maxOwned: number;
  cooldownSec?: number;
  isEmergency?: boolean;
  isStaple?: boolean;
  featured?: boolean;
  accentColor: 'amber' | 'orange' | 'cyan' | 'sky' | 'emerald' | 'violet' | 'rose' | 'gold';
}

/**
 * Approved balanced Endless ER Shop catalog (9 Consumables + 3 Permanent Run Passives = 12 items).
 * Prices, escalation steps, bag caps & cooldowns calibrated to prevent Wave 4+ inflation/spam.
 */
export const SHOP_ITEMS: ShopItemDefinition[] = [
  // ================= CONSUMABLES (9) =================
  {
    id: 'coffee_b10',
    kind: 'consumable',
    title: 'הקפה של בניין 10',
    shortLabel: 'קפה 10',
    baseCost: 35,
    priceStepPerBuy: 0,
    shortDesc: 'מאט ירידת יציבות ב-40% ל-9 שנ׳',
    effectDescription: 'מאט את קצב ירידת היציבות בכל המיטות הפעילות ב-40% למשך 9 שניות.',
    limitLabel: 'מקס׳ 2 בתיק · לא נערם עם קפה אחר בו-זמנית',
    toastText: 'לא להיט, אבל משאיר אותך ער...',
    maxOwned: 2,
    isStaple: true,
    accentColor: 'amber',
  },
  {
    id: 'coffee_b5',
    kind: 'consumable',
    title: 'הקפה של בניין 5',
    shortLabel: 'קפה 5',
    baseCost: 55,
    priceStepPerBuy: 0,
    shortDesc: 'מאט ירידת יציבות ב-60% ל-13 שנ׳',
    effectDescription: 'מאט את קצב ירידת היציבות בכל המיטות הפעילות ב-60% למשך 13 שניות.',
    limitLabel: 'מקס׳ 2 בתיק · לא נערם עם קפה אחר בו-זמנית',
    toastText: 'הדבר האמיתי! המיון בהילוך איטי',
    maxOwned: 2,
    isEmergency: true,
    accentColor: 'orange',
  },
  {
    id: 'pocket_note',
    kind: 'consumable',
    title: 'פתק מהכיס',
    shortLabel: 'פתק',
    baseCost: 25,
    priceStepPerBuy: 0,
    shortDesc: 'מציג מדידת אק״ג אובייקטיבית על המוניטור',
    effectDescription:
      'מקפיץ על המוניטור תגית מדידה אובייקטיבית (PR, רוחב QRS, סדירות או גלי P) עבור המטופל הפעיל מבלי לחשוף את שם הקצב.',
    limitLabel: 'מקס׳ 2 בתיק · שימוש אחד לכל מטופל',
    toastText: 'הצצת בפתק מהכיס — המדדים האובייקטיביים על המסך!',
    maxOwned: 2,
    isStaple: true,
    accentColor: 'sky',
  },
  {
    id: 'excel',
    kind: 'consumable',
    title: 'אקסל מהמכונה',
    shortLabel: 'אקסל',
    baseCost: 35,
    priceStepPerBuy: 0,
    shortDesc: '×1.5 מטבעות באבחון מהיר/בזק ל-12 שנ׳',
    effectDescription:
      'למשך 12 שניות, כל אבחון נקי מעל 50% יציבות מעניק ×1.5 מטבעות (מעוגל למעלה).',
    limitLabel: 'מקס׳ 2 בתיק · לא ניתן להפעיל כפול בו-זמנית',
    toastText: 'אקסל קר מהמכונה — המטבעות רצים!',
    maxOwned: 2,
    accentColor: 'cyan',
  },
  {
    id: 'senior_backup',
    kind: 'consumable',
    title: 'גיבוי של אח בכיר',
    shortLabel: 'גיבוי',
    baseCost: 40,
    priceStepPerBuy: 0,
    shortDesc: 'סופג את הטעות הראשונה הבאה בלי ענישה',
    effectDescription:
      'מפעיל מגן חד-פעמי שסופג את הטעות הבאה שלך — המטופל אינו מידרדר, לא יורד לב, ומכפיל הרצף נשמר.',
    limitLabel: 'מקס׳ 1 בתיק / פעיל בכל רגע',
    toastText: 'אח בכיר עומד מאחוריך — הטעות הבאה מכוסה!',
    maxOwned: 1,
    isEmergency: true,
    accentColor: 'emerald',
  },
  {
    id: 'close_doors',
    kind: 'consumable',
    title: 'סוגרים דלתות',
    shortLabel: 'דלתות',
    baseCost: 45,
    priceStepPerBuy: 10,
    shortDesc: 'חוסם כניסת מטופלים חדשים ל-15 שנ׳',
    effectDescription:
      'עוצר הגעת מטופלים חדשים למיטות הפנויות למשך 15 שניות. המטופלים שכבר במיטות ממשיכים כרגיל.',
    limitLabel: 'מקס׳ 1 בתיק · מתייקר ב-+10 🪙 לכל קנייה בריצה',
    toastText: 'דלתות המיון ננעלו ל-15 שניות — נקה את החדר!',
    maxOwned: 1,
    isEmergency: true,
    accentColor: 'rose',
  },
  {
    id: 'shift_nurse',
    kind: 'consumable',
    title: 'אחראית משמרת',
    shortLabel: '50/50',
    baseCost: 50,
    priceStepPerBuy: 0,
    shortDesc: '50/50 — מורידה 2 תשובות שגויות מיד',
    effectDescription: 'מסירה מיד 2 אפשרויות שגויות ממקלדת התשובות של המטופל הפעיל.',
    limitLabel: 'מקס׳ 2 בתיק · שימוש אחד לכל מטופל',
    toastText: 'אחראית המשמרת מצמצמת לך ל-2 אופציות',
    maxOwned: 2,
    accentColor: 'sky',
  },
  {
    id: 'clinical_freeze',
    kind: 'consumable',
    title: 'הקפאה קלינית',
    shortLabel: 'הקפאה',
    baseCost: 55,
    priceStepPerBuy: 20,
    shortDesc: 'עוצר את כל מדי היציבות ל-7 שנ׳ כשהגל גלוי',
    effectDescription:
      'עוצר לחלוטין את ירידת היציבות ואת כניסת המטופלים בכל המיטות למשך 7 שניות, בזמן שרצועת האק״ג נשארת גלויה וצלולה.',
    limitLabel: 'מקס׳ 1 בתיק · קולדאון 20 שנ׳ · מתייקר ב-+20 🪙 לקנייה',
    toastText: '❄️ הקפאה קלינית! כל השעונים עצרו ל-7 שניות',
    maxOwned: 1,
    cooldownSec: 20,
    isEmergency: true,
    accentColor: 'cyan',
  },
  {
    id: 'yigal',
    kind: 'consumable',
    title: 'התייעצות עם יגאל',
    shortLabel: 'יגאל',
    baseCost: 110,
    priceStepPerBuy: 35,
    shortDesc: 'ג׳וקר VIP — מאבחן ומפנה מיד ושומר רצף',
    effectDescription:
      'מדגיש את הקצב הנכון, מפנה מיד את המטופל הפעיל, מעניק ניקוד בסיס ושומר על מכפיל הרצף.',
    limitLabel: 'מקס׳ 1 בתיק · מתייקר ב-+35 🪙 לכל קנייה בריצה',
    toastText: 'יגאל העיף מבט של שנייה וסגר לך פינה',
    maxOwned: 1,
    isEmergency: true,
    featured: true,
    accentColor: 'emerald',
  },

  // ================= PERMANENT RUN PASSIVES (3) =================
  {
    id: 'passive_hoka',
    kind: 'passive',
    title: 'נעלי משמרת Hoka',
    shortLabel: 'Hoka',
    baseCost: 85,
    priceStepPerBuy: 0,
    shortDesc: 'קבוע למשמרת: +20% מטבעות בכל אבחון נקי',
    effectDescription:
      'שדרוג קבוע עד סוף המשמרת: מוסיף +20% למטבעות המתקבלים מכל אבחון נקי (בניסיון ראשון).',
    limitLabel: 'שדרוג קבוע לריצה · קנייה חד-פעמית למשמרת',
    toastText: '👟 נעלי משמרת נעולות — +20% מטבעות עד סוף המשמרת!',
    maxOwned: 1,
    accentColor: 'violet',
  },
  {
    id: 'passive_defib',
    kind: 'passive',
    title: 'עגלת החייאה מתקדמת',
    shortLabel: 'עגלת החייאה',
    baseCost: 90,
    priceStepPerBuy: 0,
    shortDesc: 'קבוע למשמרת: הצלת SOS בניסיון ראשון מעלה +15% לכל המיטות',
    effectDescription:
      'שדרוג קבוע עד סוף המשמרת: כל אבחון מוצלח בניסיון ראשון של מטופל SOS (VF או אסיסטולה) מעניק אוטומטית +15% יציבות לכל שאר המיטות הפעילות.',
    limitLabel: 'שדרוג קבוע לריצה · קנייה חד-פעמית למשמרת',
    toastText: '⚡ עגלת החייאה מתקדמת מוכנה — הצלות SOS מחזקות את כל המיון!',
    maxOwned: 1,
    isEmergency: true,
    accentColor: 'gold',
  },
  {
    id: 'passive_littmann',
    kind: 'passive',
    title: 'סטטוסקופ ליטמן',
    shortLabel: 'ליטמן',
    baseCost: 95,
    priceStepPerBuy: 0,
    shortDesc: 'קבוע למשמרת: מאט ב-10% ירידת יציבות בכל המיטות',
    effectDescription:
      'שדרוג קבוע עד סוף המשמרת: מאט באופן קבוע ב-10% את קצב ירידת היציבות של כל המיטות במיון.',
    limitLabel: 'שדרוג קבוע לריצה · קנייה חד-פעמית למשמרת',
    toastText: '🩺 סטטוסקופ ליטמן על הצוואר — ירידת היציבות איטית ב-10% קבוע!',
    maxOwned: 1,
    accentColor: 'gold',
  },
];

export const SHOP_ITEMS_BY_ID: Record<ShopItemId, ShopItemDefinition> = SHOP_ITEMS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<ShopItemId, ShopItemDefinition>
);

export const PASSIVE_ITEM_IDS: PassiveUpgradeId[] = [
  'passive_hoka',
  'passive_defib',
  'passive_littmann',
];

export const CONSUMABLE_ITEM_IDS: ConsumableItemId[] = [
  'coffee_b10',
  'coffee_b5',
  'pocket_note',
  'excel',
  'senior_backup',
  'close_doors',
  'shift_nurse',
  'clinical_freeze',
  'yigal',
];

export function getCurrentShopItemPrice(
  itemId: ShopItemId,
  purchaseCounts: Partial<Record<ShopItemId, number>>
): number {
  const def = SHOP_ITEMS_BY_ID[itemId];
  const bought = purchaseCounts[itemId] ?? 0;
  return def.baseCost + bought * def.priceStepPerBuy;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Rotating 5-card Shop Carousel offer:
 * - 2 fixed core staples (coffee_b10, pocket_note)
 * - 3 drawn from remaining consumables + unowned permanent run passives
 * - Before a Boss wave, guarantees at least 1 strong emergency consumable!
 */
export function buildShopCarouselOffer(
  ownedPassives: OwnedPassives,
  isBeforeBoss: boolean
): ShopItemId[] {
  const staples: ShopItemId[] = ['coffee_b10', 'pocket_note'];
  const unownedPassives = PASSIVE_ITEM_IDS.filter((id) => !ownedPassives[id]);
  const otherConsumables: ShopItemId[] = [
    'coffee_b5',
    'excel',
    'senior_backup',
    'close_doors',
    'shift_nurse',
    'clinical_freeze',
    'yigal',
  ];

  const picked: ShopItemId[] = [];

  // 1. Before a Boss wave: guarantee 1 high-impact emergency consumable right away
  if (isBeforeBoss) {
    const emergencies: ShopItemId[] = ['clinical_freeze', 'coffee_b5', 'senior_backup', 'yigal', 'close_doors'];
    const emPick = emergencies[Math.floor(Math.random() * emergencies.length)];
    picked.push(emPick);
  }

  // 2. Offer 1 unowned passive whenever any remain so the player always has build decisions
  if (unownedPassives.length > 0 && picked.length < 3) {
    const shuffledPassives = shuffle(unownedPassives);
    picked.push(shuffledPassives[0]);
  }

  // 3. Fill remaining slots up to 3 from shuffled non-picked consumables + remaining unowned passives
  const remainingPool = shuffle([
    ...otherConsumables.filter((id) => !picked.includes(id)),
    ...unownedPassives.filter((id) => !picked.includes(id)),
  ]);

  while (picked.length < 3 && remainingPool.length > 0) {
    picked.push(remainingPool.shift()!);
  }

  // Arrange nicely: [staple 1, rotating 1, featured/center card, rotating 2, staple 2]
  return [staples[0], picked[0], picked[1], picked[2], staples[1]].filter(Boolean);
}
