import type { PharmCategoryId, PharmQuestion } from '../types/game';

export interface PharmCategoryTab {
  id: PharmCategoryId;
  label: string;
}

export const PHARM_CATEGORIES: PharmCategoryTab[] = [
  { id: 'all', label: 'הכול (39)' },
  { id: 'mistakes', label: '🎯 הטעויות שלי' },
  { id: 'acs', label: 'CAD ואוטם (ACS)' },
  { id: 'hf', label: 'אי ספיקת לב ובצקת' },
  { id: 'arrhythmia', label: 'הפרעות קצב והחייאה' },
  { id: 'anticoag', label: 'נוגדי קרישה ומסתמים' },
  { id: 'safety', label: 'בטיחות ו״מתי לא לתת?״' },
];

/**
 * 39 clinically rigorous Hebrew cardiology pharmacology scenarios
 * covering all 29 required drug classes, mechanisms, clinical rationales, and nursing safety alerts.
 * Strictly avoids raw `<` / `>` symbols in Hebrew RTL strings.
 */
export const MEDICATION_QUESTIONS: PharmQuestion[] = [
  // =========================================================================
  // 1. CAD & ACS (8 scenarios)
  // =========================================================================
  {
    id: 'acs_aspirin',
    category: 'acs',
    categoryLabel: 'CAD ואוטם (ACS)',
    vignette:
      'בן 62 מגיע למיון עם לחץ כבד במרכז החזה שמקרין ללסת מזה 40 דקות והזעה קרה. איזו תרופה נותנים ללעיסה באופן מיידי כקו ראשון בחשד ל-ACS?',
    vitals: [
      { label: 'ל״ד', value: '138/84' },
      { label: 'דופק', value: '96' },
      { label: 'SpO₂', value: '97%' },
    ],
    options: [
      { id: 'a', title: 'Aspirin (160–325 מ״ג לעיסה)', subtitle: 'אספירין — מעכב טסיות מיידי' },
      { id: 'b', title: 'Warfarin (Coumadin)', subtitle: 'קומדין — נוגד ויטמין K' },
      { id: 'c', title: 'Furosemide (Fusid)', subtitle: 'פוסיד — משתן לולאה' },
      { id: 'd', title: 'Atropine IV', subtitle: 'אטרופין — אנטיכולינרגי' },
    ],
    correctOptionId: 'a',
    shortSummary: 'אספירין בלעיסה (160–325 מ״ג) מעכב מיד Thromboxane A2 ומונע התרחבות הקריש הכלילי.',
    mechanism:
      'מעכב באופן בלתי הפיך את האנזים COX-1 בטסיות, מונע ייצור Thromboxane A2 ובכך בולם אגרגציית טסיות.',
    clinicalLogic:
      'באוטם חריף (ACS/MI) קריש מבוסס-טסיות חוסם עורק כלילי; לעיסת 160–325 מ״ג מבטיחה ספיגה מהירה, ולאחר האירוע ממשיכים 100 מ״ג קבוע למניעה שניונית.',
    nursingFocus:
      'לוודא שהמטופל לועס את הטבליה (ולא בולע שלמה בציפוי אנטרי), ולברר לפני מתן אלרגיה לאספירין או דימום פעיל ממע׳ העיכול.',
  },
  {
    id: 'acs_adp_stent',
    category: 'acs',
    categoryLabel: 'CAD ואוטם (ACS)',
    vignette:
      'מטופלת בת 58 עברה צנתור דחוף (Primary PCI) עם השתלת סטנט בעורק LAD לאחר STEMI. איזו קבוצת תרופות חובה לשלב יחד עם אספירין עד שנה למניעת חסימת הסטנט?',
    vitals: [
      { label: 'ל״ד', value: '124/76' },
      { label: 'דופק', value: '74' },
      { label: 'סטנט', value: 'LAD' },
    ],
    options: [
      { id: 'a', title: 'מעכבי ADP — Brilinta / Effient / Plavix', subtitle: 'Ticagrelor / Prasugrel / Clopidogrel' },
      { id: 'b', title: 'Digoxin', subtitle: 'דיגוקסין — גליקוזיד לבבי' },
      { id: 'c', title: 'Ivabradine (Coralan)', subtitle: 'קורלן — מעכב תעלות HCN' },
      { id: 'd', title: 'Spironolactone', subtitle: 'ספירונולקטון — MRA' },
    ],
    correctOptionId: 'a',
    shortSummary: 'מעכבי ADP (Brilinta/Effient/Plavix) חוסמים הפעלת טסיות ומונעים תרומבוזיס קטלנית בסטנט.',
    mechanism:
      'חסימת קולטני P2Y12 (ADP) על פני הטסיות, המונעת הפעלה והיצמדות של טסיות לדפנות הסטנט המתכתי.',
    clinicalLogic:
      'לאחר PCI והשתלת סטנט נדרש טיפול נוגד-טסיות כפול (DAPT: אספירין + מעכב ADP) למשך עד שנה עד שהאנדותל מצפה את הסטנט.',
    nursingFocus:
      'הדרכה קריטית למטופל: אסור להפסיק את התרופה על דעת עצמו אפילו ליום (למשל לפני טיפול שיניים) בלי אישור קרדיולוג — סכנה מיידית לחסימת סטנט ואוטם חוזר.',
  },
  {
    id: 'acs_nitrates_5min',
    category: 'acs',
    categoryLabel: 'CAD ואוטם (ACS)',
    vignette:
      'מטופל עם תעוקת חזה יציבה חש כאב לוחץ בזמן הליכה ולוקח טבלית Nitroglycerin תת-לשוני. הכאב פחת רק חלקית. מהי ההנחיה הנכונה לפי כלל 5 הדקות?',
    vitals: [
      { label: 'ל״ד', value: '132/80' },
      { label: 'דופק', value: '86' },
      { label: 'כאב', value: '6/10' },
    ],
    options: [
      { id: 'a', title: 'מנה נוספת כל 5 דק׳ (עד 3 מנות) — ואם אין הקלה/החמרה 5 דק׳ אחרי הראשונה מזעיקים מד״א', subtitle: 'Nitroglycerin SL / Isosorbide (Cordil / Isoket)' },
      { id: 'b', title: 'לקחת 3 טבליות בבת אחת כדי להרחיב כליליים מהר', subtitle: 'מינון העמסה מיידי' },
      { id: 'c', title: 'להמתין שעה ורק אז לקחת מנה שנייה', subtitle: 'השהייה למניעת כאב ראש' },
      { id: 'd', title: 'להחליף מיד לאדנוזין פומי', subtitle: 'חסימת AV Node' },
    ],
    correctOptionId: 'a',
    shortSummary: 'ניטרוגליצרין SL מוריד Preload/Afterload ומרחיב כליליים — לוקחים כל 5 דק׳ עד 3 מנות.',
    mechanism:
      'משחרר תחמוצת חנקן (NO) המרפה שריר חלק בדופן הוורידים (↓Preload משמעותי), מרחיב עורקים (↓Afterload) ועורקים כליליים.',
    clinicalLogic:
      'הפחתת העומס על הלב מקטינה צריכת חמצן של שריר הלב והרחבת הכליליים משפרת אספקה — יעיל בתעוקה יציבה, ACS/MI, פרינצמטל ובצקת ריאות (SL/IV).',
    nursingFocus:
      'לשבת/לשכב בזמן נטילה (סכנת תת-ל״ד אורתוסטטי וכאב ראש), לאחסן בבקבוק כהה, ולוודא שאין נטילת מעכבי PDE-5 (ויאגרה/סיאליס) ב-24–48 השעות האחרונות.',
  },
  {
    id: 'acs_prinzmetal',
    category: 'acs',
    categoryLabel: 'CAD ואוטם (ACS)',
    vignette:
      'גבר בן 46 מעשן מתעורר בלילה במנוחה מכאבי חזה עם עליות ST חולפות באק״ג (אנגינה ע״ש Prinzmetal — ספאזם כלילי). איזה שילוב תרופתי מיועד ספציפית להרפיית הספאזם?',
    vitals: [
      { label: 'ל״ד', value: '128/78' },
      { label: 'דופק', value: '76' },
      { label: 'אבחנה', value: 'Prinzmetal' },
    ],
    options: [
      { id: 'a', title: 'ניטראטים + חוסמי תעלות סידן (CCB)', subtitle: 'Nitrates + Amlodipine / Diltiazem' },
      { id: 'b', title: 'Thrombolysis IV', subtitle: 'המסת קריש דחופה' },
      { id: 'c', title: 'Furosemide + Spironolactone', subtitle: 'שילוב משתנים' },
      { id: 'd', title: 'Adenosine + Atropine', subtitle: 'ויסות הולכת AV' },
    ],
    correctOptionId: 'a',
    shortSummary: 'בפרינצמטל הבעיה היא התכווצות (ספאזם) של עורק כלילי — ניטראטים ו-CCB מרפים שריר חלק.',
    mechanism:
      'חוסמי תעלות סידן (CCB) מונעים כניסת Ca²⁺ לתאי השריר החלק בעורקים הכליליים, וניטראטים מעלים cGMP להרפיה כלילית מהירה.',
    clinicalLogic:
      'באנגינה ע״ש Prinzmetal הכאב נגרם מעווית (Vasospasm) של עורק כלילי במנוחה, ולא רק מפלאק חוסם; לכן CCB + ניטראטים הם טיפול הבחירה.',
    nursingFocus:
      'להימנע מחוסמי בטא לא-סלקטיביים שעלולים להחמיר את הספאזם הכלילי, ולהדריך על הפסקת עישון מוחלטת כגורם סיכון עיקרי.',
  },
  {
    id: 'acs_morphine',
    category: 'acs',
    categoryLabel: 'CAD ואוטם (ACS)',
    vignette:
      'מטופל עם STEMI קדמי קיבל אספירין ו-3 מנות ניטרוגליצרין, אך עדיין סובל מכאב חזה עז (9/10) וחרדה קשה המזניקים את הדופק. מהי התרופה הבאה להקלת הכאב?',
    vitals: [
      { label: 'ל״ד', value: '142/88' },
      { label: 'דופק', value: '112' },
      { label: 'כאב', value: '9/10', alert: true },
    ],
    options: [
      { id: 'a', title: 'Morphine IV', subtitle: 'מורפין — אופיואיד IV' },
      { id: 'b', title: 'Ibuprofen (NSAID)', subtitle: 'איבופרופן — נוגד דלקת' },
      { id: 'c', title: 'Dobutamine IV', subtitle: 'דובוטמין — אינוטרופ חיובי' },
      { id: 'd', title: 'Magnesium IV', subtitle: 'מגנזיום תוך-ורידי' },
    ],
    correctOptionId: 'a',
    shortSummary: 'מורפין IV ב-STEMI ניתן רק כשהכאב אינו מגיב לניטראטים — מוריד כאב, חרדה ו-Preload.',
    mechanism:
      'אגוניסט אופיואידי מרכזי המשכך כאב ומפחית פעילות סימפתטית, וגורם להרחבת ורידים קלה (↓Preload).',
    clinicalLogic:
      'הפחתת הכאב והחרדה בולמת הפרשת קטכולאמינים ומקטינה דופק וצריכת חמצן של שריר הלב האיסכמי; ניתן רק אחרי כישלון ניטראטים.',
    nursingFocus:
      'מעקב הדוק אחר קצב נשימה (דיכוי נשימתי!), רמת הכרה ול״ד; להחזיק Naloxone זמין ולהימנע מ-NSAIDs באוטם.',
  },
  {
    id: 'acs_oxygen_hypoxia',
    category: 'acs',
    categoryLabel: 'CAD ואוטם (ACS)',
    vignette:
      'בת 71 מתקבלת עם אוטם שריר הלב חריף, קוצר נשימה ניכר וחרחורים בבסיסי הריאות. הסטורציה צונחת ל-88%. מה ההתערבות המיידית הנכונה לגבי חמצן?',
    vitals: [
      { label: 'ל״ד', value: '134/82' },
      { label: 'דופק', value: '104' },
      { label: 'SpO₂', value: '88%', alert: true },
    ],
    options: [
      { id: 'a', title: 'מתן חמצן (Oxygen) — רק כשסטורציה נמוכה או יש קוצר נשימה', subtitle: 'ובבצקת ריאות עם מסכת רזרבואר' },
      { id: 'b', title: 'לא נותנים חמצן באוטם גם בסטורציה 88%', subtitle: 'המתנה לצנתור בלבד' },
      { id: 'c', title: 'תמיד נותנים 15 ליטר חמצן גם כש-SpO₂ 99%', subtitle: 'חמצן גורף לכל מטופל' },
      { id: 'd', title: 'מתן Adrenaline IV לפני חמצן', subtitle: 'תמיכת ל״ד' },
    ],
    correctOptionId: 'a',
    shortSummary: 'חמצן ניתן ב-MI רק בסטורציה מתחת ל-90%–94% או קוצר נשימה (ולא כשסטורציה תקינה!).',
    mechanism:
      'העלאת ריכוז החמצן הנשאף (FiO₂) מגבירה את לחץ החמצן העורקי והאספקה למיוקרד האיסכמי.',
    clinicalLogic:
      'חמצן מיותר במטופל עם סטורציה תקינה עלול לגרום לכיווץ כליליים ולרדיקלים חופשיים, אך בהיפוקסמיה (מתחת ל-90%/94%) או בצקת ריאות (מסכת רזרבואר) הוא מציל חיים.',
    nursingFocus:
      'בסמכות אח/ות מוסמך/ת לחבר עצמאית למשקפי חמצן עד 5 ליטר לדקה (מסכת רזרבואר דורשת הוראת רופא); זהירות בחולי COPD — יעד סטורציה מבוקר (88%–92%) כדי לא לדכא את דחף הנשימה ההיפוקסי.',
  },
  {
    id: 'acs_thrombolysis',
    category: 'acs',
    categoryLabel: 'CAD ואוטם (ACS)',
    vignette:
      'בן 55 עם STEMI מובהק מזה שעתיים וחצי בבית חולים מרוחק שבו אין אפשרות לבצע Primary PCI תוך 90 דקות, וללא שום התוויית נגד לדימום. מהו טיפול הרפרפוזיה החלופי?',
    vitals: [
      { label: 'ל״ד', value: '146/86' },
      { label: 'זמן מכאב', value: '2.5 שע׳' },
      { label: 'אק״ג', value: 'STEMI', alert: true },
    ],
    options: [
      { id: 'a', title: 'Thrombolysis (תרומבוליזה / ממיס קרישים)', subtitle: 'פיברינוליזה תוך-ורידית' },
      { id: 'b', title: 'Statins במינון כפול בלבד', subtitle: 'סטטינים פומיים' },
      { id: 'c', title: 'Warfarin (Coumadin) PO', subtitle: 'קומדין פומי' },
      { id: 'd', title: 'Ivabradine (Coralan)', subtitle: 'קורלן פומי' },
    ],
    correctOptionId: 'a',
    shortSummary: 'Thrombolysis מיועדת ל-STEMI (ולא NSTEMI!) כשאין PCI תוך 90 דק׳, בעיקר ב-4 השעות הראשונות.',
    mechanism:
      'הפעלת פלסמינוגן לפלסמין המפרק ישירות את רשת הפיברין וממיס את הקריש החוסם את העורק הכלילי.',
    clinicalLogic:
      'כשאין גישה לצנתור דחוף תוך 90 דקות ב-STEMI, פתיחה תרופתית מהירה (בעיקר ב-4 השעות הראשונות) מצילה שריר לב מנמק בלתי הפיך.',
    nursingFocus:
      'בדיקת רשימת התוויות נגד חובה לפני מתן: אסור בסכנת דימום פעיל, שבץ מוחי בעבר/דימום תוך-גולגולתי, ניתוח גדול לאחרונה או הפרעות קרישה; ניטור נוירולוגי וסימני דימום צמוד.',
  },
  {
    id: 'acs_statins',
    category: 'acs',
    categoryLabel: 'CAD ואוטם (ACS)',
    vignette:
      'מטופל בן 60 משתחרר הביתה לאחר אוטם שריר הלב. גם אם רמת הכולסטרול שלו גבולית, איזו תרופה היא שחרור חובה לכל מטופל לאחר MI ובמניעה של CAD?',
    vitals: [
      { label: 'ל״ד', value: '122/74' },
      { label: 'דופק', value: '68' },
      { label: 'סטטוס', value: 'שחרור Post-MI' },
    ],
    options: [
      { id: 'a', title: 'Statins (סטטינים במינון גבוה)', subtitle: 'Atorvastatin / Rosuvastatin' },
      { id: 'b', title: 'Adenosine PO', subtitle: 'טיפול ב-SVT' },
      { id: 'c', title: 'Dobutamine', subtitle: 'אינוטרופ IV' },
      { id: 'd', title: 'Atropine', subtitle: 'טיפול בברדיקרדיה' },
    ],
    correctOptionId: 'a',
    shortSummary: 'סטטינים חובה לאחר MI וב-CAD — מורידים LDL ובעיקר מייצבים את הפלאק הטרשתי.',
    mechanism:
      'עיכוב אנזים HMG-CoA Reductase בכבד המוריד LDL, לצד אפקט אנטי-דלקתי המייצב את כיפת הפלאק הטרשתי בדופן העורק.',
    clinicalLogic:
      'מעבר להורדת כולסטרול, סטטינים מונעים קרע חוזר של פלאקים טרשתיים ולכן מפחיתים משמעותית אוטם חוזר ותמותה.',
    nursingFocus:
      'מעקב תפקודי כבד (אנזימי כבד) ותשאול על כאבי שרירים חריגים/חולשה (Myopathy / Rhabdomyolysis — בדיקת CPK במידת הצורך).',
  },

  // =========================================================================
  // 2. Heart Failure & Pulmonary Edema (11 scenarios)
  // =========================================================================
  {
    id: 'hf_acei',
    category: 'hf',
    categoryLabel: 'אי ספיקת לב ובצקת',
    vignette:
      'בן 66 עם אי ספיקת לב עם מקטע פליטה ירוד (HFrEF, EF 30%) וללא תלונות על שיעול. איזו תרופה היא עמוד תווך המונע שינוי מבני מזיק של חדר שמאל (LV Remodeling)?',
    vitals: [
      { label: 'EF', value: '30%' },
      { label: 'ל״ד', value: '130/78' },
      { label: 'K+', value: '4.3' },
    ],
    options: [
      { id: 'a', title: 'ACE Inhibitors (מעכבי ACE)', subtitle: 'Ramipril / Enalapril' },
      { id: 'b', title: 'Digoxin בלבד', subtitle: 'דיגוקסין — גליקוזיד לבבי' },
      { id: 'c', title: 'Verapamil', subtitle: 'ורפמיל — CCB' },
      { id: 'd', title: 'Adenosine', subtitle: 'אדנוזין תוך-ורידי' },
    ],
    correctOptionId: 'a',
    shortSummary: 'מעכבי ACE חוסמים אנגיוטנסין 1←2, מורידים אלדוסטרון ומונעים LV Remodeling ב-HFrEF, MI ו-MR/AR.',
    mechanism:
      'עיכוב האנזים המהפך אנגיוטנסין 1 לאנגיוטנסין 2 ← הרחבת כלי דם (↓Afterload), ירידה באלדוסטרון (↓אגירת מלח ומים) ובלימת LV Remodeling.',
    clinicalLogic:
      'ב-HFrEF, לאחר MI, באנגינה יציבה וב-MR/AR הפעלת ציר RAAS שוחקת את הלב; עיכוב ACE מאריך חיים. תמיד מתחילים במינון נמוך ומעלים בהדרגה.',
    nursingFocus:
      'ניטור ת״ל מרכזיות: שיעול יבש טורדני (מהצטברות ברדיקינין ← מחליפים ל-ARB), היפרקלמיה (מעקב K+ וקריאטינין), תת-ל״ד במנה ראשונה, ואנגיואדמה (נפיחות שפתיים/לשון — חירום!).',
  },
  {
    id: 'hf_arb_cough',
    category: 'hf',
    categoryLabel: 'אי ספיקת לב ובצקת',
    vignette:
      'מטופלת בת 69 עם HFrEF מטופלת ב-Ramipril (ACEI) ופיתחה שיעול יבש ומציק שנמשך חודשיים ללא ממצא ריאתי. לאיזו תרופה מקובל להחליף?',
    vitals: [
      { label: 'ל״ד', value: '126/76' },
      { label: 'K+', value: '4.4' },
      { label: 'ת״ל', value: 'שיעול יבש', alert: true },
    ],
    options: [
      { id: 'a', title: 'ARB — Losartan / Valsartan', subtitle: 'לוסרטן / ואלסרטן' },
      { id: 'b', title: 'Diltiazem', subtitle: 'דילטיאזם — CCB' },
      { id: 'c', title: 'Atropine', subtitle: 'אטרופין — אנטיכולינרגי' },
      { id: 'd', title: 'Thrombolysis', subtitle: 'פיברינוליזה IV' },
    ],
    correctOptionId: 'a',
    shortSummary: 'ARB (כמו Losartan) חוסם ישירות את קולטן AT1 — נותן הגנת RAAS בלי שיעול יבש מברדיקינין.',
    mechanism:
      'חסימה סלקטיבית של קולטן אנגיוטנסין II מסוג AT1, מבלי לעכב פירוק של ברדיקינין.',
    clinicalLogic:
      'השיעול היבש במעכבי ACE נגרם מהצטברות ברדיקינין בדרכי הנשימה; מעבר ל-ARB שומר על בלימת LV Remodeling והורדת עומס בלי השיעול.',
    nursingFocus:
      'להמשיך לעקוב אחר אשלגן (היפרקלמיה), קריאטינין ול״ד — בדיוק כמו ב-ACEI; להדריך שהשיעול חולף בהדרגה תוך כמה שבועות מההחלפה.',
  },
  {
    id: 'hf_arni_ntprobnp',
    category: 'hf',
    categoryLabel: 'אי ספיקת לב ובצקת',
    vignette:
      'מטופל עם HFrEF מקבל Entresto (ARNI — Sacubitril / Valsartan). הרופא מבקש בדיקת מעבדה למעקב אחרי עומס אי ספיקת הלב. איזה מדד בוחרים ולמה?',
    vitals: [
      { label: 'תרופה', value: 'Entresto (ARNI)' },
      { label: 'EF', value: '28%' },
      { label: 'ל״ד', value: '116/72' },
    ],
    options: [
      { id: 'a', title: 'עוקבים אחרי NT-proBNP', subtitle: 'פפטיד לא-פעיל להערכת עומס לבבי' },
      { id: 'b', title: 'עוקבים אחרי INR פעם בשבוע', subtitle: 'מדד קרישה שבועי' },
      { id: 'c', title: 'עוקבים אחרי BNP בלבד', subtitle: 'הורמון נטריורטי פעיל' },
      { id: 'd', title: 'עוקבים אחרי PTT בלבד', subtitle: 'זמן תרומבופלסטין חלקי' },
    ],
    correctOptionId: 'a',
    shortSummary: 'Entresto משלב ARB + מעכב Neprilysin המעלה BNP — לכן עוקבים תמיד אחרי NT-proBNP!',
    mechanism:
      'Valsartan חוסם קולטן AT1, ו-Sacubitril מעכב את האנזים Neprilysin שמפרק פפטידים מרחיבי כלי דם כמו BNP — ובכך מגביר השתנה והרחבת כלי דם.',
    clinicalLogic:
      'בגלל ש-Neprilysin מפרק BNP (אך לא NT-proBNP), רמת ה-BNP בדם עולה תחת Entresto גם כשהלב משתפר — לכן NT-proBNP הוא המדד האמין היחיד.',
    nursingFocus:
      'חובה להמתין 36 שעות ״תקופת צינון״ במעבר מ-ACEI ל-Entresto (סכנת אנגיואדמה חמורה!), ולעקוב אחר תת-ל״ד, אשלגן וכליות.',
  },
  {
    id: 'hf_sglt2',
    category: 'hf',
    categoryLabel: 'אי ספיקת לב ובצקת',
    vignette:
      'בן 64 עם HFrEF (EF 32%) אך ללא סוכרת כלל (HbA1c 5.4%). הקרדיולוג מוסיף לו Jardiance (Empagliflozin) או Forxiga (Dapagliflozin). מה ההיגיון לתת תרופת סוכרת לחולה לא סוכרתי?',
    vitals: [
      { label: 'EF', value: '32%' },
      { label: 'HbA1c', value: '5.4%' },
      { label: 'ל״ד', value: '118/74' },
    ],
    options: [
      { id: 'a', title: 'מעכב SGLT2 — חלק מטיפול הליבה ב-HFrEF גם ללא סוכרת', subtitle: 'Dapagliflozin / Empagliflozin' },
      { id: 'b', title: 'טעות במרשם — מותר לתת SGLT2 רק לסוכרתיים', subtitle: 'התוויה אנדוקרינית בלבד' },
      { id: 'c', title: 'ניתן במיוחד כדי להעלות אשלגן בדם', subtitle: 'איזון אלקטרוליטים' },
      { id: 'd', title: 'משמש להמסת קרישים בפרוזדורים', subtitle: 'טיפול אנטי-טרומבוטי' },
    ],
    correctOptionId: 'a',
    shortSummary: 'מעכבי SGLT2 (Forxiga/Jardiance) מפחיתים אשפוזים ותמותה ב-HFrEF גם ללא סוכרת כלל!',
    mechanism:
      'עיכוב ספיגה חוזרת של גלוקוז ונתרן באבובית הפרוקסימלית בכליה ← השתנה אוסמוטית עדינה, ↓עומס נפחי ושיפור מטבוליזם הלב ע״י ניצול גופי קטון יעילים.',
    clinicalLogic:
      'מעכבי SGLT2 הם אחד מ-4 עמודי התווך של HFrEF; הם מורידים עומס מהלב, מגנים על הכליות ומשפרים הישרדות בלי קשר להימצאות סוכרת.',
    nursingFocus:
      'הדרכה להיגיינה אינטימית (סיכון מוגבר לזיהומים פטרייתיים בדרכי השתן/איברי המין בגלל גלוקוז בשתן), שתייה מותאמת ומעקב תת-ל״ד והתייבשות.',
  },
  {
    id: 'hf_mra',
    category: 'hf',
    categoryLabel: 'אי ספיקת לב ובצקת',
    vignette:
      'מטופל עם HFrEF כבר מקבל Entresto, Bisoprolol ו-Forxiga. כדי להשלים את 4 עמודי התווך, איזו תרופה חוסמת אלדוסטרון ומשמרת אשלגן מוסיפים?',
    vitals: [
      { label: 'EF', value: '30%' },
      { label: 'K+', value: '4.1' },
      { label: 'eGFR', value: '68' },
    ],
    options: [
      { id: 'a', title: 'MRA — Spironolactone', subtitle: 'ספירונולקטון — אנטגוניסט לאלדוסטרון' },
      { id: 'b', title: 'Amlodipine', subtitle: 'אמלודיפין — CCB' },
      { id: 'c', title: 'Atropine', subtitle: 'אטרופין' },
      { id: 'd', title: 'Nitroprusside', subtitle: 'ניטרופרוסיד IV' },
    ],
    correctOptionId: 'a',
    shortSummary: 'Spironolactone (MRA) חוסם אלדוסטרון, מונע פיברוזיס בלב ומאריך חיים — מחייב מעקב K+ וכליות.',
    mechanism:
      'חסימת קולטני מינרלוקורטיקואידים (אלדוסטרון) באבובית המאספת ← הפרשת נתרן ומים תוך שמירת אשלגן, והפחתת פיברוזיס בשריר הלב.',
    clinicalLogic:
      'חסימת אלדוסטרון משלימה את בלימת ציר ה-RAAS ומפחיתה תמותה ואשפוזים ב-HFrEF.',
    nursingFocus:
      'סכנה משמעותית להיפרקלמיה (במיוחד בשילוב עם ACEI/ARB/ARNI) — מעקב הדוק אחר רמת K+ וקריאטינין והימנעות מתחליפי מלח עשירים באשלגן; ת״ל אפשרית בגברים: גינקומסטיה.',
  },
  {
    id: 'hf_bb_carvedilol',
    category: 'hf',
    categoryLabel: 'אי ספיקת לב ובצקת',
    vignette:
      'בן 61 עם HFrEF יציב (NYHA II), ללא בצקת ריאות פעילה, ל״ד 128/80 ודופק 84. איזו תרופה מפחיתה גירוי סימפתטי מוגבר ומאריכה חיים (וחוסמת בנוסף גם Alpha-1)?',
    vitals: [
      { label: 'NYHA', value: 'II (יציב)' },
      { label: 'ל״ד', value: '128/80' },
      { label: 'דופק', value: '84' },
    ],
    options: [
      { id: 'a', title: 'Carvedilol / Bisoprolol / Metoprolol', subtitle: 'חוסמי בטא (Carvedilol גם Alpha-1)' },
      { id: 'b', title: 'Verapamil', subtitle: 'ורפמיל — CCB' },
      { id: 'c', title: 'Dobutamine', subtitle: 'דובוטמין — אינוטרופ IV' },
      { id: 'd', title: 'Adrenaline', subtitle: 'אדרנלין — קטכולאמין IV' },
    ],
    correctOptionId: 'a',
    shortSummary: 'Carvedilol (חוסם β + α1), Bisoprolol ו-Metoprolol הם חוסמי הבטא המוכחים ב-HFrEF יציב.',
    mechanism:
      'חסימת קולטני Beta-1 בלב (↓דופק, ↓צריכת חמצן והגנה מקטכולאמינים); Carvedilol חוסם גם קולטני Alpha-1 להרחבת כלי דם והפחתת Afterload.',
    clinicalLogic:
      'ב-HFrEF יציב (NYHA II–III) מיתון הסערה הסימפתטית משפר מקטע פליטה ותוחלת חיים. מתחילים במינון זעיר ומעלים לאט.',
    nursingFocus:
      'לפני כל מנה לבדוק דופק (לא לתת מתחת ל-60) ול״ד סיסטולי (לא לתת מתחת ל-100), לוודא שאין החמרה חריפה של אי ספיקת לב או חסמי AV, ולא להפסיק בפתאומיות.',
  },
  {
    id: 'hf_furosemide_edema',
    category: 'hf',
    categoryLabel: 'אי ספיקת לב ובצקת',
    vignette:
      'בת 74 מובאת למיון בבצקת ריאות חריפה: אורתופניאה קשה, חרחורים דו-צדדיים עד הפסגות, גודש ורידי צוואר ו-SpO₂ 87%. בנוסף לחמצן במסכת רזרבואר והושבה, מהו המשתן הדחוף IV?',
    vitals: [
      { label: 'ל״ד', value: '154/92' },
      { label: 'דופק', value: '116' },
      { label: 'SpO₂', value: '87%', alert: true },
    ],
    options: [
      { id: 'a', title: 'Furosemide (Fusid) IV', subtitle: 'פוסיד — משתן לולאה IV' },
      { id: 'b', title: 'Spironolactone PO', subtitle: 'ספירונולקטון — MRA פומי' },
      { id: 'c', title: 'Aspirin 300 מ״ג', subtitle: 'אספירין — מעכב טסיות' },
      { id: 'd', title: 'Atropine IV', subtitle: 'אטרופין — אנטיכולינרגי IV' },
    ],
    correctOptionId: 'a',
    shortSummary: 'Furosemide (Fusid) IV מפנה במהירות עודפי נוזלים בבצקת ריאות (ו-PO קבוע ב-HF ו-MS/MR).',
    mechanism:
      'מעכב משאבת Na-K-2Cl בלולאת הנלה העולה בכליה ← השתנה חזקה ומהירה (↓Preload) לצד אפקט מיידי קל של הרחבת ורידים.',
    clinicalLogic:
      'מפחית מהר את הגודש הריאתי והלחץ בוורידי הריאה בחירום (IV), ומשמש כטיפול פומי יומיומי לשליטה בבצקות ב-HF ובמחלות מסתם מיטרלי (MS/MR).',
    nursingFocus:
      'סכנה מרכזית: היפוקלמיה (גורמת להפרעות קצב והרעלת דיגוקסין!), היפוולמיה וירידת ל״ד. חובה לעקוב אחר תפוקת שתן, אלקטרוליטים (K+), ל״ד ומשקל יומי.',
  },
  {
    id: 'hf_thiazide',
    category: 'hf',
    categoryLabel: 'אי ספיקת לב ובצקת',
    vignette:
      'איזה משתן פומי פועל על האבובית המרוחקת בכליה (Distal Tubule) להפחתת ספיגה חוזרת של נתרן וכלור, ומשמש ביתר ל״ד ובבצקת קלה (או כהגברה למשתן לולאה)?',
    vitals: [
      { label: 'מתן', value: 'PO' },
      { label: 'אתר פעולה', value: 'אבובית מרוחקת' },
    ],
    options: [
      { id: 'a', title: 'Thiazides (תיאזידים)', subtitle: 'Hydrochlorothiazide / Metolazone' },
      { id: 'b', title: 'Spironolactone (MRA)', subtitle: 'אבובית מאספת — משמר אשלגן' },
      { id: 'c', title: 'Dobutamine', subtitle: 'אינוטרופ לבבי' },
      { id: 'd', title: 'Ivabradine', subtitle: 'מעכב קשרית סינוס' },
    ],
    correctOptionId: 'a',
    shortSummary: 'תיאזידים מפחיתים ספיגה חוזרת של Na ו-Cl באבובית המרוחקת בכליה.',
    mechanism:
      'עיכוב נשא Na-Cl באבובית המפותלת המרוחקת (Distal Convoluted Tubule) ← הגברת הפרשת נתרן, כלור ומים.',
    clinicalLogic:
      'משמשים כקו נפוץ ביתר ל״ד ובאי ספיקת לב קלה, ולעיתים משולבים עם Furosemide ב״חסימת נפרון סדרתית״ כשיש עמידות למשתני לולאה.',
    nursingFocus:
      'מעקב היפוקלמיה, היפונתרמיה, עלייה בסוכר ובחומצה אורית (גאוט), והמלצה ליטול בבוקר כדי לא להפריע לשינה.',
  },
  {
    id: 'hf_ivabradine',
    category: 'hf',
    categoryLabel: 'אי ספיקת לב ובצקת',
    vignette:
      'בן 59 עם HFrEF נמצא בקצב סינוס עם דופק מנוחה 82 למרות מינון מרבי נסבל של חוסם בטא, אך לחץ הדם שלו גבולי (96/60). איזו תרופה תאט את הדופק בלי להוריד לחץ דם?',
    vitals: [
      { label: 'קצב', value: 'סינוס 82' },
      { label: 'ל״ד', value: '96/60', alert: true },
      { label: 'EF', value: '30%' },
    ],
    options: [
      { id: 'a', title: 'Ivabradine (Coralan)', subtitle: 'קורלן — מעכב תעלות If' },
      { id: 'b', title: 'Nitroprusside IV', subtitle: 'ניטרופרוסיד תוך-ורידי' },
      { id: 'c', title: 'Amlodipine', subtitle: 'אמלודיפין — CCB' },
      { id: 'd', title: 'Verapamil', subtitle: 'ורפמיל — CCB' },
    ],
    correctOptionId: 'a',
    shortSummary: 'Ivabradine (Coralan) חוסם תעלות HCN ב-SA Node — מאט דופק בקצב סינוס בלי להוריד ל״ד!',
    mechanism:
      'חסימה סלקטיבית של תעלות If (HCN) בקשרית הסינוס (SA Node) המאטה קצב קיצוב טבעי ללא השפעה על כוח ההתכווצות או ל״ד.',
    clinicalLogic:
      'דופק מעל 70 בסינוס ב-HFrEF שוחק את הלב ומעלה אשפוזים; Ivabradine מוריד דופק בבטחה כשאי אפשר להעלות חוסם בטא בגלל ל״ד נמוך.',
    nursingFocus:
      'עובד רק בקצב סינוס (חסר תועלת ב-AFib!); מעקב ברדיקרדיה ותופעת לוואי אופיינית ובלתי מזיקה של הבזקי אור בראייה (Phosphenes).',
  },
  {
    id: 'hf_nitroprusside',
    category: 'hf',
    categoryLabel: 'אי ספיקת לב ובצקת',
    vignette:
      'בן 68 מתקבל בבצקת ריאות לבבית חריפה עם יתר לחץ דם קיצוני (206/118). לצד חמצן רזרבואר ו-Furosemide IV, איזה מרחיב כלי דם תוך-ורידי חזק יוריד במהירות Afterload ו-Preload?',
    vitals: [
      { label: 'ל״ד', value: '206/118', alert: true },
      { label: 'SpO₂', value: '86%', alert: true },
      { label: 'מצב', value: 'בצקת ריאות' },
    ],
    options: [
      { id: 'a', title: 'IV Nitroprusside (ניטרופרוסיד IV)', subtitle: 'ואזודילטטור תוך-ורידי עוצמתי' },
      { id: 'b', title: 'Adrenaline IV', subtitle: 'אדרנלין תוך-ורידי' },
      { id: 'c', title: 'Aspirin PO', subtitle: 'אספירין פומי' },
      { id: 'd', title: 'Warfarin', subtitle: 'קומדין פומי' },
    ],
    correctOptionId: 'a',
    shortSummary: 'IV Nitroprusside מוריד במהירות Afterload ו-Preload בבצקת ריאות היפרטנסיבית תחת ניטור ל״ד צמוד.',
    mechanism:
      'מרחיב ישירות הן עורקיקים (↓Afterload חזק) והן ורידים (↓Preload) באמצעות שחרור מהיר של NO.',
    clinicalLogic:
      'בבצקת ריאות עם ל״ד גבוה מאוד, הלב לא מצליח לדחוף דם קדימה והדם נתקע בריאות; הורדה מבוקרת של Afterload פותחת מיד את זרימת הדם קדימה.',
    nursingFocus:
      'מחייב ניטור ל״ד הדוק (עדיף קו עורקי) למניעת נפילת ל״ד פתאומית, הגנת שקית התמיסה מאור, ומעקב הרעלת ציאניד בשימוש ממושך.',
  },
  {
    id: 'hf_inotropes',
    category: 'hf',
    categoryLabel: 'אי ספיקת לב ובצקת',
    vignette:
      'מטופל בטיפול נמרץ עם אי ספיקת לב קשה ולא יציבה (דרגה 4 / הלם לבבי): קצוות קרים, אוליגוריה, ול״ד 80/50. איזו קבוצת תרופות IV ניתנת זמנית להגברת כוח ההתכווצות והפרפוזיה?',
    vitals: [
      { label: 'ל״ד', value: '80/50', alert: true },
      { label: 'שתן', value: '15 מ״ל/שע׳', alert: true },
      { label: 'דרגה', value: 'HF דרגה 4' },
    ],
    options: [
      { id: 'a', title: 'אינוטרופים חיוביים IV — Dobutamine / Dopamine / Milrinone', subtitle: 'תמיכה אינוטרופית IV (כולל מעכב PDE)' },
      { id: 'b', title: 'Carvedilol PO', subtitle: 'קרוודילול פומי' },
      { id: 'c', title: 'Verapamil IV', subtitle: 'ורפמיל תוך-ורידי' },
      { id: 'd', title: 'Thiazides PO', subtitle: 'תיאזידים פומיים' },
    ],
    correctOptionId: 'a',
    shortSummary: 'Dobutamine, Dopamine ו-Milrinone (מעכב PDE) מגבירים התכווצות ופרפוזיה ב-HF דרגה 4 לא יציבה.',
    mechanism:
      'Dobutamine/Dopamine מפעילים קולטני Beta-1 להעלאת cAMP וכוח התכווצות; Milrinone מעכב PDE-3 (מעלה התכווצות ומרחיב כלי דם).',
    clinicalLogic:
      'באי ספיקת לב סופנית/הלם לבבי האיברים החיוניים (כליות, מוח) אינם מקבלים דם; אינוטרופים IV משמשים גשר לייצוב הפרפוזיה.',
    nursingFocus:
      'ניטור מוניטור אק״ג רציף (סיכון מוגבר לטכיאריתמיות ו-VT!), ל״ד רציף ותפוקת שתן; אינוטרופים מרחיבי כלי דם (Milrinone/Dobutamine) עלולים להוריד ל״ד ולדרוש תמיכת נוראדרנלין; לתת דרך וריד מרכזי/פרוקסימלי יציב.',
  },

  // =========================================================================
  // 3. Arrhythmias & Resuscitation (7 scenarios)
  // =========================================================================
  {
    id: 'arr_adenosine',
    category: 'arrhythmia',
    categoryLabel: 'הפרעות קצב והחייאה',
    vignette:
      'בת 29 יציבה המודינמית מגיעה עם דפיקות לב פתאומיות. המוניטור מראה SVT סדירה עם QRS צר בקצב 192. תמרוני Valsalva לא עצרו את הקצב. מהי תרופת הבחירה IV?',
    vitals: [
      { label: 'דופק', value: '192 (QRS צר)', alert: true },
      { label: 'ל״ד', value: '116/74' },
      { label: 'הכרה', value: 'מלאה' },
    ],
    options: [
      { id: 'a', title: 'Adenosine IV (אדנוזין)', subtitle: 'בולוס IV מהיר + שטיפת סליין' },
      { id: 'b', title: 'Atropine IV', subtitle: 'אטרופין תוך-ורידי' },
      { id: 'c', title: 'Magnesium IV', subtitle: 'מגנזיום תוך-ורידי' },
      { id: 'd', title: 'Warfarin PO', subtitle: 'קומדין פומי' },
    ],
    correctOptionId: 'a',
    shortSummary: 'Adenosine IV קוטע מעגל Reentry ב-SVT ע״י חסימה רגעית של AV Node (ולא עוצר Sinus Tachy!).',
    mechanism:
      'היפר-פולריזציה וחסימה חשמלית קצרצרה (שניות ספורות) של קשרית ה-AV, הקוטעת את מעגל הכניסה המחודשת (Reentry).',
    clinicalLogic:
      'SVT/AVNRT נשען על מעגל חוזר דרך ה-AV Node; ״איפוס״ רגעי מאפשר לקשרית הסינוס להשתלט מחדש. חשוב: אינו עוצר Sinus Tachycardia!',
    nursingFocus:
      'זמן מחצית חיים מתחת ל-10 שניות! לתת בבולוס IV מהיר מאוד בווריד גדול עם שטיפת סליין מיידית, להזהיר את המטופל מתחושת סומק/לחץ חזה לשנייה, ולהקליט אק״ג רציף.',
  },
  {
    id: 'arr_amiodarone_vt',
    category: 'arrhythmia',
    categoryLabel: 'הפרעות קצב והחייאה',
    vignette:
      'בן 67 עם עבר של אוטם מופיע במיון עם VT מונומורפית יציבה (בהכרה מלאה, ללא כאב חזה ול״ד 124/76). מהו הקו הראשון התרופתי? (ומה היה משתנה אילו היה לא יציב?)',
    vitals: [
      { label: 'קצב', value: 'VT 176', alert: true },
      { label: 'ל״ד', value: '124/76' },
      { label: 'יציבות', value: 'יציב' },
    ],
    options: [
      { id: 'a', title: 'Amiodarone (Procor) IV', subtitle: 'פרוקור — אנטיאריתמי Class III' },
      { id: 'b', title: 'Adenosine IV', subtitle: 'אדנוזין תוך-ורידי' },
      { id: 'c', title: 'Atropine IV', subtitle: 'אטרופין תוך-ורידי' },
      { id: 'd', title: 'Digoxin IV', subtitle: 'דיגוקסין תוך-ורידי' },
    ],
    correctOptionId: 'a',
    shortSummary: 'Amiodarone (Procor) הוא קו ראשון תרופתי ב-VT יציב, ב-VF/pVT עמיד לשוק וב-Rhythm Control של AF.',
    mechanism:
      'אנטיאריתמי Class III (חוסם תעלות אשלגן + השפעות Class I/II/IV) המאריך תקופה רפרקטורית ומדכא מוקדים ומעגלים חדריים ועל-חדריים.',
    clinicalLogic:
      'ב-VT יציב מתחילים תרופתית עם Amiodarone (ומשמש גם ל-Rhythm Control ב-AF/Flutter ובהחייאת VF/pVT). אולם ב-VT לא יציב עושים מיד היפוך מסונכרן, וב-VF/pVT דפיברילציה מיד!',
    nursingFocus:
      'במתן IV — ניטור תת-ל״ד, ברדיקרדיה והארכת QT; בטיפול כרוני — מעקב תפקודי בלוטת תריס, כבד, ריאות (פיברוזיס ריאתי) ועיניים.',
  },
  {
    id: 'arr_magnesium_tdp',
    category: 'arrhythmia',
    categoryLabel: 'הפרעות קצב והחייאה',
    vignette:
      'בת 54 מאושפזת בפנימית עם QTc 540ms ומתפתחים קטעי Torsades de Pointes (VT פולימורפית מפותלת). רמת המגנזיום בבדיקת הדם מהבוקר תקינה לגמרי (2.0). מהו הטיפול המיידי?',
    vitals: [
      { label: 'QTc', value: '540ms', alert: true },
      { label: 'Mg בדם', value: '2.0 (תקין)' },
      { label: 'קצב', value: 'Torsades', alert: true },
    ],
    options: [
      { id: 'a', title: 'Magnesium IV (1–2 גרם) + הפסקת תרופות מאריכות QT', subtitle: 'מתן מגנזיום תוך-ורידי' },
      { id: 'b', title: 'Amiodarone IV בלבד (בלי מגנזיום כי הרמה בדם תקינה)', subtitle: 'אמיודרון תוך-ורידי' },
      { id: 'c', title: 'Adenosine IV', subtitle: 'אדנוזין תוך-ורידי' },
      { id: 'd', title: 'Furosemide IV', subtitle: 'פוסיד תוך-ורידי' },
    ],
    correctOptionId: 'a',
    shortSummary: 'Magnesium IV (1–2 גרם) הוא קו ראשון ב-Torsades de Pointes גם כשרמת המגנזיום בדם תקינה!',
    mechanism:
      'מייצב את ממברנת תאי שריר הלב ומדכא דפולריזציות מוקדמות (EADs) שמציתות Torsades, מבלי לקצר ישירות את ה-QT.',
    clinicalLogic:
      'ב-QTc מעל 500ms מתפתחת Torsades גם בנוכחות מגנזיום תקין בדם; בנוסף חובה לעצור מיד תרופות מאריכות QT (מקרולידים, פלואורוקוינולונים, הלופרידול, TCA, Class Ia/III, מתדון) ולתקן אשלגן.',
    nursingFocus:
      'לתת IV באיטיות מבוקרת (אם יציב) ותוך ניטור רפלקסים, נשימה ול״ד; אם המטופל ללא דופק ← דפיברילציה מיידית!',
  },
  {
    id: 'arr_adrenaline_arrest',
    category: 'arrhythmia',
    categoryLabel: 'הפרעות קצב והחייאה',
    vignette:
      'מטופל איבד הכרה במיון ללא דופק. על המוניטור מופיעה אסיסטולה (ולחילופין PEA). החלו עיסויי חזה (CPR) והנשמה. מהי ההתנהלות התרופתית והחשמלית הנכונה?',
    vitals: [
      { label: 'דופק', value: '0 (אין דופק)', alert: true },
      { label: 'מוניטור', value: 'אסיסטולה / PEA', alert: true },
    ],
    options: [
      { id: 'a', title: 'Adrenaline IV 1 מ״ג כל 3–5 דק׳ + חיפוש 5H/5T (ללא שוק)', subtitle: 'אדרנלין + עיסויי חזה רציפים' },
      { id: 'b', title: 'שוק חשמלי מיידי ב-200 ג׳אול + Atropine', subtitle: 'דפיברילציה חשמלית + אטרופין' },
      { id: 'c', title: 'Adenosine 6 מ״ג בולוס', subtitle: 'אדנוזין תוך-ורידי' },
      { id: 'd', title: 'Amiodarone IV לפני עיסויי חזה', subtitle: 'פרוקור תוך-ורידי' },
    ],
    correctOptionId: 'a',
    shortSummary: 'Adrenaline 1 מ״ג IV כל 3–5 דק׳ בהחייאה: ב-VF/pVT לצד שוק ו-Amiodarone; באסיסטולה/PEA ללא שוק + 5H/5T.',
    mechanism:
      'אגוניסט Alpha-1 חזק המכווץ עורקיקים היקפיים ← מעלה לחץ זילוח כלילי ומוחי בזמן עיסויי החזה.',
    clinicalLogic:
      'אסיסטולה ו-PEA אינם מקצבים ברי-שוק; הטיפול הוא CPR איכותי, אדרנלין מוקדם וטיפול בגורמים הפיכים (5H/5T). ב-VF/pVT משלבים שוק, CPR, אדרנלין ו-Amiodarone.',
    nursingFocus:
      'לתת שטיפת סליין והרמת גפה אחרי כל מנת אדרנלין, למדוד זמנים בדיוק (כל 3–5 דקות) ולוודא תמיד אלקטרודות מחוברות בקו ישר.',
  },
  {
    id: 'arr_atropine_brady',
    category: 'arrhythmia',
    categoryLabel: 'הפרעות קצב והחייאה',
    vignette:
      'גבר בן 70 עם סינוס ברדיקרדיה 36 פעימות לדקה, סחרחורת קשה, הזעה קרה ול״ד 78/46 (לא יציב המודינמית!). מהו הטיפול התרופתי הראשון IV?',
    vitals: [
      { label: 'דופק', value: '36', alert: true },
      { label: 'ל״ד', value: '78/46', alert: true },
      { label: 'הכרה', value: 'מטושטש', alert: true },
    ],
    options: [
      { id: 'a', title: 'Atropine IV (אטרופין)', subtitle: 'חוסם מוסקריני תוך-ורידי' },
      { id: 'b', title: 'Metoprolol IV', subtitle: 'חוסם בטא תוך-ורידי' },
      { id: 'c', title: 'Adenosine IV', subtitle: 'אדנוזין תוך-ורידי' },
      { id: 'd', title: 'Furosemide IV', subtitle: 'משתן לולאה תוך-ורידי' },
    ],
    correctOptionId: 'a',
    shortSummary: 'Atropine IV הוא קו ראשון בסינוס ברדיקרדיה לא יציבה; בברדיקרדיה יציבה — מעקב בלבד בלי אטרופין.',
    mechanism:
      'חוסם מוסקריני (אנטיכולינרגי) הבולם את השפעת עצב הואגוס על ה-SA Node וה-AV Node ובכך מאיץ את קצב הלב.',
    clinicalLogic:
      'בברדיקרדיה עם סימני אי-יציבות (תת-ל״ד, שינוי הכרה, כאב חזה או שוק) חובה להעלות מיד תפוקת לב; בברדיקרדיה אסימפטומטית יציבה (למשל ספורטאי) לא מטפלים באטרופין.',
    nursingFocus:
      'ניטור דופק ול״ד מיידי, הכנת קיצוב חיצוני (TCP) אם אין תגובה (או בחסם AV מוביץ 2/דרגה 3 שבהם אטרופין פחות יעיל); ת״ל: יובש בפה, אישונים מורחבים וטכיקרדיה.',
  },
  {
    id: 'arr_digoxin_af_hf',
    category: 'arrhythmia',
    categoryLabel: 'הפרעות קצב והחייאה',
    vignette:
      'בת 81 מרותקת יחסית למנוחה עם AFib כרוני וגם HFrEF ול״ד נמוך (98/60), זקוקה לתוספת לשליטה בדופק במנוחה (Rate Control) בלי להפיל את לחץ הדם. איזו תרופה מתאימה?',
    vitals: [
      { label: 'קצב', value: 'AFib 108' },
      { label: 'ל״ד', value: '98/60' },
      { label: 'EF', value: '32%' },
    ],
    options: [
      { id: 'a', title: 'Digoxin (דיגוקסין)', subtitle: 'גליקוזיד לבבי פומי' },
      { id: 'b', title: 'Verapamil', subtitle: 'ורפמיל — CCB' },
      { id: 'c', title: 'Ivabradine (Coralan)', subtitle: 'קורלן — מעכב תעלות If' },
      { id: 'd', title: 'Adenosine', subtitle: 'אדנוזין תוך-ורידי' },
    ],
    correctOptionId: 'a',
    shortSummary: 'Digoxin מסייע ל-Rate Control במנוחה ב-AF/Flutter + HF, אך מחייב מעקב צמוד מפני הרעלה (PVC/VT).',
    mechanism:
      'מגביר טונוס ואגאלי להאטת הולכה ב-AV Node (Rate Control), ומעכב משאבת Na+/K+-ATPase להעלאת סידן תוך-תאי וכוח התכווצות.',
    clinicalLogic:
      'מועיל בעיקר במטופלים פחות פעילים עם שילוב של AFib/Flutter ו-HFrEF כשחוסם בטא לבדו אינו מספיק או מוגבל ע״י ל״ד.',
    nursingFocus:
      'טווח טיפולי צר מאוד! לבדוק דופק אפיקלי דקה שלמה לפני מתן (לעצור מתחת ל-60), לעקוב אחר אשלגן (היפוקלמיה מזרזת הרעלה!), בחילות/ראייה צהובה ו-PVC/VT.',
  },
  {
    id: 'arr_beta_rate_pvc',
    category: 'arrhythmia',
    categoryLabel: 'הפרעות קצב והחייאה',
    vignette:
      'גבר בן 56 בריא בדרך כלל, ל״ד 136/84, סובל מ-AFib מהיר (דופק 124) ו-PVCs תכופים ומציקים ללא סימני אי ספיקת לב חריפה. איזו תרופה היא קו ראשון ל-Rate Control ודיכוי ה-PVCs?',
    vitals: [
      { label: 'דופק', value: '124 (AFib)', alert: true },
      { label: 'ל״ד', value: '136/84' },
      { label: 'ריאות', value: 'נקיות' },
    ],
    options: [
      { id: 'a', title: 'חוסם בטא — Metoprolol / Bisoprolol / Atenolol', subtitle: 'או Propranolol (חוסמי קולטני Beta)' },
      { id: 'b', title: 'Atropine', subtitle: 'אטרופין — אנטיכולינרגי' },
      { id: 'c', title: 'Dobutamine', subtitle: 'דובוטמין — אינוטרופ IV' },
      { id: 'd', title: 'Aspirin בלבד', subtitle: 'אספירין — מעכב טסיות' },
    ],
    correctOptionId: 'a',
    shortSummary: 'חוסמי בטא הם קו ראשון ל-Rate Control ב-AF/Flutter, לדיכוי PVCs תכופים ול-CAD/MI.',
    mechanism:
      'חסימת קולטני Beta-1 מאטה הולכה ב-AV Node (מורידה את מספר הפעימות המועברות לחדרים ב-AF) ומפחיתה אוטומטיות חדרית (PVCs).',
    clinicalLogic:
      'שליטה בדופק ב-AF/Flutter מונעת קרדיומיופתיה משנית לטכיקרדיה ומקלה מיידית על דפיקות הלב וה-PVCs.',
    nursingFocus:
      'לוודא לפני מתן שאין אחת מ-4 התוויות הנגד: החמרה חריפה של HF, ל״ד סיסטולי מתחת ל-100, דופק מתחת ל-60 או חסם AV; לא לשלב עם Verapamil!',
  },

  // =========================================================================
  // 4. Anticoagulants & Valves (6 scenarios)
  // =========================================================================
  {
    id: 'ac_warfarin_mech',
    category: 'anticoag',
    categoryLabel: 'נוגדי קרישה ומסתמים',
    vignette:
      'בת 52 עברה החלפת מסתם מיטרלי למסתם מכני. איזה נוגד קרישה הוא חובה מוחלטת לכל החיים ומהו טווח ה-INR הטיפולי הנדרש לה?',
    vitals: [
      { label: 'מסתם', value: 'מיטרלי מכני', alert: true },
      { label: 'ל״ד', value: '122/76' },
    ],
    options: [
      { id: 'a', title: 'Warfarin (Coumadin) — יעד INR 2.5–3.5', subtitle: 'נוגד ויטמין K פומי' },
      { id: 'b', title: 'Apixaban (Eliquis) ללא צורך ב-INR', subtitle: 'מעכב פקטור Xa פומי' },
      { id: 'c', title: 'Rivaroxaban (Xarelto) פעם ביום', subtitle: 'מעכב פקטור Xa פומי' },
      { id: 'd', title: 'Aspirin 100 מ״ג בלבד', subtitle: 'נוגד טסיות פומי' },
    ],
    correctOptionId: 'a',
    shortSummary: 'במסתם מכני חובה Warfarin (יעד INR 2.5–3.5 לעומת 2–3 ב-AF) — אסור DOACs! אנטידוט: ויטמין K.',
    mechanism:
      'מעכב אנזימים תלויי ויטמין K בכבד ליצירת פקטורי קרישה II, VII, IX, X; התחלת פעולה איטית תוך 3–7 ימים.',
    clinicalLogic:
      'מסתם מכני יוצר סכנת קרישה גבוהה מאוד שבה DOACs נכשלו במחקרים וגרמו לשבץ; לכן Warfarin ביעד INR 2.5–3.5 הוא חובה.',
    nursingFocus:
      'אנטידוט לדימום/INR גבוה מדי: ויטמין K (ובדימום מסכן חיים גם PCC/FFP); לעקוב אחר INR בקביעות ולהיזהר משינויים חדים בירקות ירוקים.',
  },
  {
    id: 'ac_warfarin_edu',
    category: 'anticoag',
    categoryLabel: 'נוגדי קרישה ומסתמים',
    vignette:
      'בן 70 עם AFib הנמשך מעל 48 שעות מתוכנן להיפוך קצב אלקטיבי (ללא TEE) ומתחיל Warfarin (יעד INR 2–3). כמה זמן חובה נוגד קרישה לפני ההיפוך ומה מדריכים אותו?',
    vitals: [
      { label: 'AFib', value: 'מעל 48 שע׳' },
      { label: 'יעד INR', value: '2.0–3.0' },
    ],
    options: [
      { id: 'a', title: '3 שבועות לפני היפוך + יציבות בירקות ירוקים, מברשת רכה וגילוח חשמלי', subtitle: 'פרוטוקול הכנה והדרכת Warfarin' },
      { id: 'b', title: 'יומיים מספיקים כי Warfarin פועל מיידית', subtitle: 'הכנה מקוצרת של 48 שעות' },
      { id: 'c', title: 'להגביר אכילת תרד וברוקולי כדי לחזק את Warfarin', subtitle: 'תזונה עתירת ויטמין K' },
      { id: 'd', title: 'אין צורך בנוגד קרישה לפני היפוך חשמלי', subtitle: 'היפוך מיידי ללא כיסוי' },
    ],
    correctOptionId: 'a',
    shortSummary: 'ב-AFib מעל 48 שע׳ ללא TEE: 3 שבועות נוגד קרישה לפני היפוך; ירקות ירוקים מפחיתים השפעת Warfarin.',
    mechanism:
      'ויטמין K שבירקות עליים ירוקים (תרד, כרוב, פטרוזיליה) סותר את פעולת ה-Warfarin ומוריד את ה-INR.',
    clinicalLogic:
      'מעל 48 שעות של AFib עלול להיווצר קריש באוזנית הפרוזדור השמאלי; היפוך בלי 3 שבועות נוגדי קרישה יעילים עלול לשלוח קריש למוח.',
    nursingFocus:
      'הדרכת בטיחות חובה: לאכול כמות עקבית של ירקות ירוקים (לא להשתולל), להשתמש במברשת שיניים רכה ובמכונת גילוח חשמלית, ולדווח על שתן דמי, צואה שחורה או חבלות.',
  },
  {
    id: 'ac_doac_renal',
    category: 'anticoag',
    categoryLabel: 'נוגדי קרישה ומסתמים',
    vignette:
      'בת 76 עם AFib לא-מסתמי (ללא מסתם מכני) וירידה בינונית בתפקוד הכלייתי. הרופא מתלבט בין Eliquis (Apixaban) ל-Xarelto (Rivaroxaban). מהו ההבדל המרכזי ביניהן?',
    vitals: [
      { label: 'AFib', value: 'לא מסתמי' },
      { label: 'eGFR', value: '44 (כליה ירודה)', alert: true },
    ],
    options: [
      { id: 'a', title: 'Eliquis פעמיים ביום (27% כלייתי / 73% מע׳ עיכול) מול Xarelto פעם ביום (66% כלייתי)', subtitle: 'השוואת מינון ופינוי של מעכבי Xa' },
      { id: 'b', title: 'שניהם דורשים בדיקת INR חודשית ומופרשים 100% בכבד', subtitle: 'ניטור קרישה ופינוי כבדי' },
      { id: 'c', title: 'Xarelto ניתן פעמיים ביום ואינו תלוי בכליה כלל', subtitle: 'מינון כפול ללא תלות כלייתית' },
      { id: 'd', title: 'Eliquis הוא מעכב תרומבין IIa', subtitle: 'עיכוב תרומבין ישיר' },
    ],
    correctOptionId: 'a',
    shortSummary: 'Eliquis (פעמיים ביום, 27% כלייתי) עדיף בכליה ירודה מול Xarelto (פעם ביום, 66% כלייתי); אנטידוט: Andexxa.',
    mechanism:
      'עיכוב ישיר של פקטור Xa בקסקדת הקרישה, שיא פעולה מהיר תוך 2–4 שעות, ללא צורך בניטור INR.',
    clinicalLogic:
      'כשתפקוד הכליות ירוד, תרופה שפינויה הכלייתי נמוך יותר (Eliquis — 27% כלייתי ו-73% דרך מע׳ העיכול) מצטברת פחות ומפחיתה סיכון לדימום.',
    nursingFocus:
      'אנטידוט למעכבי Xa הוא Andexxa; לוודא היענות למינון מדויק (פעם ביום Xarelto עם אוכל מול פעמיים ביום Eliquis) ולא לפספס מנות בגלל זמן פעולה קצר.',
  },
  {
    id: 'ac_dabigatran',
    category: 'anticoag',
    categoryLabel: 'נוגדי קרישה ומסתמים',
    vignette:
      'מטופל עם AFib לא-מסתמי מטופל ב-Dabigatran (DOAC ללא צורך ב-INR). מהו מנגנון הפעולה הייחודי שלו בהשוואה ל-Xarelto ו-Eliquis?',
    vitals: [
      { label: 'תרופה', value: 'Dabigatran' },
      { label: 'שיא פעולה', value: '2–4 שעות' },
    ],
    options: [
      { id: 'a', title: 'מעכב תרומבין ישיר (פקטור IIa)', subtitle: 'Direct Thrombin Inhibitor' },
      { id: 'b', title: 'מעכב ויטמין K בכבד', subtitle: 'Vitamin K Antagonist' },
      { id: 'c', title: 'מעכב COX-1 בטסיות', subtitle: 'Antiplatelet' },
      { id: 'd', title: 'מפעיל פלסמינוגן להמסת קרישים', subtitle: 'Fibrinolytic' },
    ],
    correctOptionId: 'a',
    shortSummary: 'Dabigatran הוא מעכב תרומבין ישיר (IIa), פועל בשיא תוך 2–4 שעות וללא ניטור INR.',
    mechanism:
      'חסימה ישירה והפיכה של תרומבין (פקטור IIa), המונעת הפיכת פיברינוגן לפיברין ויצירת קריש.',
    clinicalLogic:
      'מעניק הגנה מהירה משבץ ב-AFib ללא מסתם מכני בלי בדיקות INR ובלי הגבלת ירקות ירוקים.',
    nursingFocus:
      'אנטידוט ייעודי בחירום: Idarucizumab (Praxbind); להדריך לא לפתוח או ללעוס את הקפסולות (מעלה ספיגה בצורה מסוכנת!), לאחסן באריזה המקורית, ולעקוב אחר תפקודי כליות וסימני דימום.',
  },
  {
    id: 'ac_heparin_ptt',
    category: 'anticoag',
    categoryLabel: 'נוגדי קרישה ומסתמים',
    vignette:
      'מטופל מאושפז עם ACS ומקבל עירוי רציף של Heparin (UFH) תוך-ורידי (לעומת Enoxaparin / LMWH תת-עורי). איזו בדיקת מעבדה מנטרים ומהו הטווח הטיפולי?',
    vitals: [
      { label: 'עירוי', value: 'Heparin IV' },
      { label: 'מנגנון', value: 'Antithrombin III' },
    ],
    options: [
      { id: 'a', title: 'PTT — תקין 20–45 שנ׳, טווח טיפולי 80–110 שנ׳', subtitle: 'ניטור מסלול קרישה פנימי' },
      { id: 'b', title: 'INR — טווח טיפולי 2.0–3.0', subtitle: 'ניטור מסלול חיצוני' },
      { id: 'c', title: 'NT-proBNP — מתחת ל-300', subtitle: 'בדיקת סמן לבבי' },
      { id: 'd', title: 'אשלגן בלבד — ללא בדיקת קרישה', subtitle: 'ניטור אלקטרוליטים בלבד' },
    ],
    correctOptionId: 'a',
    shortSummary: 'Heparin (ו-Enoxaparin) מפעילים Antithrombin III; ב-Heparin IV מנטרים PTT (תקין 20–45, טיפולי 80–110 שנ׳).',
    mechanism:
      'קשירה והפעלה מואצת של Antithrombin III, שמנטרל פקטורי קרישה פעילים (בעיקר IIa ו-Xa).',
    clinicalLogic:
      'ל-UFH (הפרין רגיל) יש תגובה משתנה בין מטופלים ולכן נדרש ניטור PTT קבוע להתאמת קצב העירוי (בעוד Enoxaparin/LMWH צפוי יותר וניתן תת-עורי ללא PTT שגרתי).',
    nursingFocus:
      'ניטור PTT (כל 6 שעות עד התייצבות), מעקב ספירת טסיות מחשש ל-HIT (ירידת טסיות מהפרין!), ואנטידוט בחירום: Protamine Sulfate.',
  },
  {
    id: 'ac_ar_vasodilator',
    category: 'anticoag',
    categoryLabel: 'נוגדי קרישה ומסתמים',
    vignette:
      'גבר בן 63 עם אי-ספיקת מסתם אאורטלי כרונית (Aortic Regurgitation — AR) ולחץ דם סיסטולי גבוה (156/64). איזו תרופה מרחיבת עורקים מתאימה להפחתת הזרימה החוזרת ללב?',
    vitals: [
      { label: 'מסתם', value: 'AR כרוני' },
      { label: 'ל״ד', value: '156/64' },
      { label: 'דופק', value: '76' },
    ],
    options: [
      { id: 'a', title: 'Amlodipine (CCB) או ACE Inhibitor', subtitle: 'מרחיבי עורקים היקפיים' },
      { id: 'b', title: 'Adrenaline IV', subtitle: 'אדרנלין תוך-ורידי' },
      { id: 'c', title: 'Atropine', subtitle: 'אטרופין אנטיכולינרגי' },
      { id: 'd', title: 'Warfarin', subtitle: 'קומדין פומי' },
    ],
    correctOptionId: 'a',
    shortSummary: 'ב-Aortic Regurgitation (AR) משתמשים ב-Amlodipine או ACEI להורדת Afterload ולעידוד זרימה קדימה.',
    mechanism:
      'Amlodipine (דיהידרופירידין) מרפה שריר חלק בעורקיקים ההיקפיים ומקטין תנגודת סיסטמית (↓Afterload) בלי להאט דופק או לדכא התכווצות.',
    clinicalLogic:
      'כשהתנגדות העורקים נמוכה יותר, הדם זורם בקלות קדימה לאאורטה במקום לדלוף אחורה דרך המסתם האאורטלי הפגום — להבדיל מ-Aortic Stenosis שבו מרחיבים חזקים מסוכנים!',
    nursingFocus:
      'מעקב ל״ד ותופעת לוואי אופיינית ושפירה של Amlodipine — בצקת קרסוליים היקפית (שאינה בהכרח החמרת אי ספיקת לב!).',
  },

  // =========================================================================
  // 5. Clinical Safety & "When NOT to Give?" (7 scenarios)
  // =========================================================================
  {
    id: 'safe_bb_contra',
    category: 'safety',
    categoryLabel: 'בטיחות ו״מתי לא לתת?״',
    vignette:
      'מטופל מאושפז עם החמרה חריפה של אי ספיקת לב, ל״ד 92/58, דופק 54 וחסם AV דרגה 2. ברשימת התרופות הקבועות שלו מופיע Metoprolol (חוסם בטא). מה עליך לעשות?',
    vitals: [
      { label: 'ל״ד', value: '92/58', alert: true },
      { label: 'דופק', value: '54', alert: true },
      { label: 'אק״ג', value: 'AV Block', alert: true },
    ],
    options: [
      { id: 'a', title: 'לעצור את חוסם הבטא ולהתריע לרופא מיד', subtitle: 'השהיית המנה ודיווח מיידי' },
      { id: 'b', title: 'לתת כרגיל כי חוסמי בטא מאריכים חיים ב-HF', subtitle: 'המשך פרוטוקול כרוני' },
      { id: 'c', title: 'לתת חצי מנה ולהוסיף Verapamil', subtitle: 'הורדת מינון ושילוב CCB' },
      { id: 'd', title: 'לתת את המנה ולעקוב בעוד שעתיים', subtitle: 'מתן מלא ומעקב שגרתי' },
    ],
    correctOptionId: 'a',
    shortSummary: '4 התוויות נגד קריטיות לחוסמי בטא: החמרת HF חריפה, ל״ד סיסטולי מתחת ל-100, דופק מתחת ל-60, וחסמי AV!',
    mechanism:
      'חוסמי בטא מאטים דופק, מדכאים הולכת AV ומחלישים זמנית התכווצות — שילוב קטלני במטופל לא יציב או ברדיקרדי.',
    clinicalLogic:
      'זכור את כלל הברזל של 4 האדומים לפני כל חוסם בטא: (1) החמרה חריפה של HF, (2) ל״ד סיסטולי מתחת ל-100, (3) דופק מתחת ל-60, (4) חסמי הולכה AV Block.',
    nursingFocus:
      'למדוד דופק ול״ד לפני מתן כל מנת חוסם בטא במחלקה, ולבדוק את רצועת האק״ג לאיתור הארכת PR או נפילות פעימה.',
  },
  {
    id: 'safe_bb_verapamil',
    category: 'safety',
    categoryLabel: 'בטיחות ו״מתי לא לתת?״',
    vignette:
      'מטופל עם AFib מקבל Atenolol (Normiten) ודופק המנוחה עדיין 108. רופא תורן שוקל להוסיף Verapamil להאטת הדופק. מהי ההתראה הבטיחותית הקריטית כאן?',
    vitals: [
      { label: 'קבוע', value: 'Atenolol (BB)' },
      { label: 'הצעה', value: 'Verapamil', alert: true },
      { label: 'קצב', value: 'AFib 108' },
    ],
    options: [
      { id: 'a', title: 'אסור לשלב Verapamil עם חוסם בטא — סכנת ברדיקרדיה קשה ו-AV Block', subtitle: 'דיכוי כפול של קשרית ה-AV' },
      { id: 'b', title: 'שילוב אידיאלי ומומלץ כשגרה בכל מטופל עם AFib', subtitle: 'הוספה סינרגיסטית מקובלת' },
      { id: 'c', title: 'מותר רק אם מוסיפים גם NSAIDs', subtitle: 'התניית טיפול בנוגדי דלקת' },
      { id: 'd', title: 'הסיכון העיקרי של השילוב הוא עלייה חדה ב-INR', subtitle: 'אינטראקציית קרישה' },
    ],
    correctOptionId: 'a',
    shortSummary: 'אסור לשלב Verapamil עם חוסמי בטא — שניהם מדכאים AV Node והתכווצות (סכנת AV Block והלם)!',
    mechanism:
      'חפיפה פרמקודינמית מסוכנת: גם חוסמי בטא וגם Verapamil (חוסם תעלות סידן לבבי) מדכאים קשרית SA, קשרית AV וכוח התכווצות.',
    clinicalLogic:
      'השילוב עלול להפיל את המטופל בבת אחת לברדיקרדיה קיצונית, חסם AV דרגה 3 או החמרה חריפה של אי ספיקת לב.',
    nursingFocus:
      'בדיקת אינטראקציות תרופתיות חובה! במטופל על חוסם בטא הזקוק לעוד Rate Control — שוקלים התאמת מינון או תוספת Digoxin (לא Verapamil/Diltiazem).',
  },
  {
    id: 'safe_hf_worsen',
    category: 'safety',
    categoryLabel: 'בטיחות ו״מתי לא לתת?״',
    vignette:
      'בן 72 עם HFrEF (EF 30%) מגיע לביקורת עם החמרה פתאומית בבצקות רגליים וקוצר נשימה לאחר שבוע של טיפול לכאבי ברכיים. איזו קבוצת תרופות ידועה כמחמירה אי ספיקת לב?',
    vitals: [
      { label: 'EF', value: '30%' },
      { label: 'משקל', value: '+3.5 ק״ג בשבוע', alert: true },
    ],
    options: [
      { id: 'a', title: 'NSAIDs (וכן Verapamil/Diltiazem, Class I, Sotalol ו-Anti-TNF)', subtitle: 'נוגדי דלקת לא-סטרואידיים ואחרים' },
      { id: 'b', title: 'SGLT2 Inhibitors (Forxiga / Jardiance)', subtitle: 'מעכבי SGLT2 פומיים' },
      { id: 'c', title: 'ACE Inhibitors', subtitle: 'מעכבי אנזים ממיר אנגיוטנסין' },
      { id: 'd', title: 'Spironolactone', subtitle: 'אנטגוניסט לאלדוסטרון (MRA)' },
    ],
    correctOptionId: 'a',
    shortSummary: 'תרופות שמחמירות HF: NSAIDs, Verapamil/Diltiazem, אנטיאריתמיות Class I ו-Sotalol, ו-Anti-TNF.',
    mechanism:
      'NSAIDs מעכבים פרוסטגלנדינים כלייתיים ← אגירת מלח ומים ופגיעה ביעילות משתנים; Verapamil/Diltiazem ו-Class I מדכאים ישירות התכווצות לבבית.',
    clinicalLogic:
      'מטופלי HF רבים קונים Ibuprofen/Naproxen/Etoricoxib ללא מרשם לכאבי פרקים — ומתאשפזים תוך ימים עם בצקת ריאות!',
    nursingFocus:
      'לתשאל תמיד על תרופות OTC (ללא מרשם!), להדריך להשתמש ב-Paracetamol לכאב ולהכיר את רשימת האסורים ב-HF (NSAIDs, Verapamil/Diltiazem, Class I, Sotalol, Anti-TNF).',
  },
  {
    id: 'safe_nitrate_as',
    category: 'safety',
    categoryLabel: 'בטיחות ו״מתי לא לתת?״',
    vignette:
      'מטופל בן 78 עם היצרות אאורטלית קשה (Severe Aortic Stenosis) מתלונן על תעוקת חזה במאמץ. מדוע נדרשת זהירות קיצונית או הימנעות מניטראטים במקרה הזה?',
    vitals: [
      { label: 'מסתם', value: 'Severe AS', alert: true },
      { label: 'ל״ד', value: '112/76' },
      { label: 'דופק', value: '78' },
    ],
    options: [
      { id: 'a', title: 'הורדת Preload חדה עלולה להפיל תפוקת לב ול״ד באופן מסוכן', subtitle: 'תלות חדר שמאל בלחץ מילוי' },
      { id: 'b', title: 'ניטראטים מעלים את ה-INR מעל 6', subtitle: 'השפעה על מסלולי קרישה' },
      { id: 'c', title: 'ניטראטים גורמים להיפרקלמיה קשה', subtitle: 'הפרעת אלקטרוליטים' },
      { id: 'd', title: 'אין מניעה — ניתן לתת ניטראטים במינון גבוה ב-AS', subtitle: 'טיפול מרחיב כלי דם מלא' },
    ],
    correctOptionId: 'a',
    shortSummary: 'ב-Aortic Stenosis קשה זהירות קיצונית מניטראטים — צניחת Preload עלולה לקרוס ל״ד ותפוקת לב!',
    mechanism:
      'ניטראטים מרחיבים ורידים בעוצמה ומקטינים מילוי חדר שמאל (↓Preload).',
    clinicalLogic:
      'במסתם אאורטלי מוצר מאוד, חדר שמאל המעובה חייב לחץ מילוי גבוה כדי לדחוף דם קדימה; הורדת Preload גורמת לצניחת ל״ד קשה והתעלפות/איסכמיה.',
    nursingFocus:
      'לברר אבחנות מסתמיות ולהאזין לאוושה סיסטולית לפני מתן ניטראטים, ולהיות מוכנים להשכבה והחזר נוזלים אם ל״ד צונח.',
  },
  {
    id: 'safe_digoxin_tox',
    category: 'safety',
    categoryLabel: 'בטיחות ו״מתי לא לתת?״',
    vignette:
      'בת 79 מטופלת קבוע ב-Digoxin וב-Furosemide. היא מתלוננת על בחילות וטשטוש ראייה צהבהב, ה-K+ ירד ל-2.9, והמוניטור מראה PVCs תכופים וקטע VT. מה הגורם הסביר ביותר?',
    vitals: [
      { label: 'K+', value: '2.9', alert: true },
      { label: 'אק״ג', value: 'PVCs + VT', alert: true },
      { label: 'קבוע', value: 'Digoxin + Fusid' },
    ],
    options: [
      { id: 'a', title: 'הרעלת Digoxin שהוחמרה ע״י היפוקלמיה מ-Furosemide', subtitle: 'תחרות אשלגן-דיגוקסין במשאבת Na+/K+' },
      { id: 'b', title: 'תגובה אלרגית לאספירין', subtitle: 'רגישות יתר תרופתית' },
      { id: 'c', title: 'מחסור בוויטמין K', subtitle: 'הפרעת קרישה תזונתית' },
      { id: 'd', title: 'השפעה טיפולית תקינה של Digoxin', subtitle: 'תגובה רצויה למינון' },
    ],
    correctOptionId: 'a',
    shortSummary: 'היפוקלמיה מ-Furosemide מזרזת הרעלת Digoxin המתבטאת בבחילות, ראייה צהובה ו-PVC/VT!',
    mechanism:
      'דיגוקסין ואשלגן מתחרים על אותו אתר קישור במשאבת Na+/K+-ATPase בלב; כשאשלגן נמוך — יותר דיגוקסין נקשר ומצית הפרעות קצב חדריות.',
    clinicalLogic:
      'השילוב Furosemide + Digoxin נפוץ מאוד בחולי HF/AF, ולכן מעקב אשלגן צמוד הוא קו ההגנה החשוב ביותר למניעת PVC ו-VT קטלניות.',
    nursingFocus:
      'לעצור Digoxin מיד, לבדוק רמת Digoxin ו-K+, לתקן אשלגן ומגנזיום, ולהיערך למתן נוגדן Digibind בהרעלה קשה.',
  },
  {
    id: 'safe_qt_drugs',
    category: 'safety',
    categoryLabel: 'בטיחות ו״מתי לא לתת?״',
    vignette:
      'למטופל יש QTc מוארך של 515ms באק״ג הבסיסי. איזו קבוצת תרופות אסור להוסיף או שחובה לעצור מיד בגלל סיכון ל-Torsades de Pointes?',
    vitals: [
      { label: 'QTc', value: '515ms', alert: true },
      { label: 'סיכון', value: 'Torsades', alert: true },
    ],
    options: [
      { id: 'a', title: 'מקרולידים, פלואורוקוינולונים, הלופרידול, TCA, Class Ia/III ומתדון', subtitle: 'אנטיביוטיקות, אנטי-פסיכוטיים ואנטיאריתמיות' },
      { id: 'b', title: 'Aspirin ו-Statins', subtitle: 'נוגדי טסיות ומורידי כולסטרול' },
      { id: 'c', title: 'ACE Inhibitors ו-ARBs', subtitle: 'מעכבי מערכת RAAS' },
      { id: 'd', title: 'Magnesium IV', subtitle: 'תוסף מגנזיום תוך-ורידי' },
    ],
    correctOptionId: 'a',
    shortSummary: 'ב-QTc מעל 500ms עוצרים מיד תרופות מאריכות QT (מקרולידים, פלואורוקוינולונים, הלופרידול, TCA, Class Ia/III, מתדון).',
    mechanism:
      'חסימת תעלות אשלגן (hERG) מעכבת רפולריזציה חדרית ← מאריכה את מקטע ה-QT ומזמינה Torsades de Pointes.',
    clinicalLogic:
      'שילוב של אנטיביוטיקה כמו אזיתרומיצין/ציפרופלוקסצין או הלופרידול במטופל עם QT מוארך עלול להצית דום לב פתאומי.',
    nursingFocus:
      'למדוד QTc לפני מתן תרופות בסיכון, לתקן K+ ו-Mg לרמות תקינות-גבוהות, ולהחזיק Magnesium IV זמין.',
  },
  {
    id: 'safe_nstemi_thrombo',
    category: 'safety',
    categoryLabel: 'בטיחות ו״מתי לא לתת?״',
    vignette:
      'בן 64 מתקבל עם כאב חזה, טרופונין חיובי וצניחות ST באק״ג (אבחנה: NSTEMI — ללא עליות ST). האם מתאים לתת לו Thrombolysis?',
    vitals: [
      { label: 'אבחנה', value: 'NSTEMI', alert: true },
      { label: 'אק״ג', value: 'צניחות ST' },
      { label: 'טרופונין', value: 'חיובי' },
    ],
    options: [
      { id: 'a', title: 'לא — Thrombolysis מיועדת ל-STEMI בלבד (ב-NSTEMI היא מעלה סיכון לדימום ללא תועלת)', subtitle: 'נוגדי טסיות, הפרין/אנוקספרין וצנתור' },
      { id: 'b', title: 'כן — כל טרופונין חיובי מחייב Thrombolysis מיד', subtitle: 'המסת קריש בכל ACS' },
      { id: 'c', title: 'כן — אך רק בשילוב עם Warfarin IV', subtitle: 'שילוב נוגדי קרישה IV' },
      { id: 'd', title: 'נותנים Thrombolysis ב-NSTEMI רק לאחר 24 שעות', subtitle: 'טיפול פיברינוליטי מושהה' },
    ],
    correctOptionId: 'a',
    shortSummary: 'Thrombolysis היא ל-STEMI בלבד (עד 12 שעות מתחילת הכאב, ויעיל במיוחד ב-3–4 השעות הראשונות) — אסורה ב-NSTEMI בגלל נזק ודימום!',
    mechanism:
      'ב-NSTEMI הקריש עשיר בטסיות וחוסם חלקית בלבד, בניגוד לקריש פיברין חוסם-מלא ב-STEMI — ממיס קרישים לא עוזר ומעלה דימומים ותמותה.',
    clinicalLogic:
      'ההבדלה בין STEMI ל-NSTEMI קריטית: ב-NSTEMI מטפלים ב-Aspirin + מעכב ADP + Heparin/Enoxaparin וצנתור מוקדם, ללא תרומבוליזה.',
    nursingFocus:
      'תמיד לאמת את אבחנת האק״ג (עליות ST אמיתיות לעומת צניחות ST) ולוודא שאין התוויות נגד לדימום לפני כל טיפול קרישתי.',
  },
];
