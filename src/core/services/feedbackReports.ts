import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import type { CourseId } from '../types/platform';
import { getFirebaseDb } from './leaderboard';
import { loadPlayerProfile } from './playerProfile';

export type ReportCategory = 'clinical_error' | 'lecturer_note' | 'typo' | 'other';

export interface ReportCategoryMeta {
  id: ReportCategory;
  emoji: string;
  label: string;
}

export const REPORT_CATEGORIES: ReportCategoryMeta[] = [
  { id: 'clinical_error', emoji: '🩺', label: 'אי-דיוק קליני' },
  { id: 'lecturer_note', emoji: '🎓', label: 'דגש שונה אצל המרצה' },
  { id: 'typo', emoji: '✏️', label: 'שגיאת כתיב / ניסוח' },
  { id: 'other', emoji: '💬', label: 'הערה אחרת' },
];

const LOCAL_REPORTS_KEY = 'ach_yakar_pending_reports_v1';
const COOLDOWN_MS = 15_000;
const lastReportAtByKey = new Map<string, number>();

export interface SubmitContentReportParams {
  courseId: CourseId;
  itemId: string;
  itemTitle: string;
  screen: string;
  category: ReportCategory;
  note: string;
}

export interface SubmitContentReportResult {
  ok: boolean;
  source: 'firebase' | 'local';
  error?: string;
}

/**
 * Sends a student clinical QA / lecturer-note report directly into the private
 * write-only Firestore `reports` collection (with graceful offline localStorage fallback).
 */
export async function submitContentReport(
  params: SubmitContentReportParams
): Promise<SubmitContentReportResult> {
  const cleanNote = params.note.trim().slice(0, 400);
  if (cleanNote.length < 2) {
    return { ok: false, source: 'local', error: 'אנא כתבו בקצרה מה כדאי לדייק (לפחות 2 תווים).' };
  }

  const cleanItemId = params.itemId.trim().slice(0, 80) || 'unknown';
  const cleanTitle = params.itemTitle.trim().slice(0, 120) || cleanItemId;
  const cleanScreen = params.screen.trim().slice(0, 40) || 'general';
  const throttleKey = `${params.courseId}:${cleanItemId}`;

  const now = Date.now();
  const prevAt = lastReportAtByKey.get(throttleKey) ?? 0;
  if (now - prevAt < COOLDOWN_MS) {
    return {
      ok: false,
      source: 'local',
      error: 'הדיווח על פריט זה כבר נשלח לפני רגע — תודה!',
    };
  }

  const profile = loadPlayerProfile();
  const reporterName = (profile.displayName || '').trim().slice(0, 24);
  const reporterId = (profile.playerId || '').trim().slice(0, 40);

  const db = getFirebaseDb();
  if (db) {
    try {
      await addDoc(collection(db, 'reports'), {
        courseId: params.courseId,
        itemId: cleanItemId,
        itemTitle: cleanTitle,
        screen: cleanScreen,
        category: params.category,
        note: cleanNote,
        reporterName,
        reporterId,
        createdAt: serverTimestamp(),
      });
      lastReportAtByKey.set(throttleKey, now);
      return { ok: true, source: 'firebase' };
    } catch {
      // Fall through cleanly to localStorage backup when offline or restricted
    }
  }

  try {
    const raw = localStorage.getItem(LOCAL_REPORTS_KEY);
    const existing = raw ? (JSON.parse(raw) as unknown[]) : [];
    const next = [
      ...(Array.isArray(existing) ? existing.slice(-49) : []),
      {
        courseId: params.courseId,
        itemId: cleanItemId,
        itemTitle: cleanTitle,
        screen: cleanScreen,
        category: params.category,
        note: cleanNote,
        reporterName,
        reporterId,
        createdAt: now,
      },
    ];
    localStorage.setItem(LOCAL_REPORTS_KEY, JSON.stringify(next));
    lastReportAtByKey.set(throttleKey, now);
    return { ok: true, source: 'local' };
  } catch {
    return { ok: false, source: 'local', error: 'לא ניתן היה לשמור את הדיווח כרגע.' };
  }
}
