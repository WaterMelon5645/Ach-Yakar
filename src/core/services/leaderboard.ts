import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  getFirestore,
  collection,
  addDoc,
  getDocs,
  query,
  orderBy,
  limit,
  serverTimestamp,
  type Firestore,
  Timestamp,
} from 'firebase/firestore';
import type { CourseId, LeaderboardEntryV2, OverallChampionEntry } from '../types/platform';
import { normalizeCourseScore } from './playerProfile';

const LOCAL_SCORES_KEY = 'ach_yakar_scores_v1';

let dbInstance: Firestore | null = null;
let firebaseEnabled: boolean | null = null;

const VALID_COURSES: CourseId[] = [
  'internal_med_1',
  'pharmacology_1',
  'surgical_1',
  'pediatrics_1',
  'geriatrics',
  'clinical_principles',
];

function parseCourseId(val: unknown): CourseId {
  if (typeof val === 'string' && VALID_COURSES.includes(val as CourseId)) {
    return val as CourseId;
  }
  return 'internal_med_1';
}

export function getFirebaseDb(): Firestore | null {
  if (firebaseEnabled === false) return null;
  if (dbInstance) return dbInstance;

  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};
  const apiKey = env.VITE_FIREBASE_API_KEY;
  const authDomain = env.VITE_FIREBASE_AUTH_DOMAIN;
  const projectId = env.VITE_FIREBASE_PROJECT_ID;
  const storageBucket = env.VITE_FIREBASE_STORAGE_BUCKET;
  const messagingSenderId = env.VITE_FIREBASE_MESSAGING_SENDER_ID;
  const appId = env.VITE_FIREBASE_APP_ID;

  if (!apiKey || !projectId || !appId) {
    firebaseEnabled = false;
    return null;
  }

  try {
    const app: FirebaseApp =
      getApps().length > 0
        ? getApps()[0]
        : initializeApp({
            apiKey,
            authDomain,
            projectId,
            storageBucket,
            messagingSenderId,
            appId,
          });
    dbInstance = getFirestore(app);
    firebaseEnabled = true;
    return dbInstance;
  } catch {
    firebaseEnabled = false;
    return null;
  }
}

export function isUsingCloudLeaderboard(): boolean {
  return getFirebaseDb() !== null;
}

/**
 * Pure local fallback storage — strictly real player records, NEVER seeded with fake names.
 */
function readLocalScores(): LeaderboardEntryV2[] {
  try {
    const raw = localStorage.getItem(LOCAL_SCORES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Partial<LeaderboardEntryV2>[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) => {
        const courseId = parseCourseId(item.courseId);
        const rawScore = Math.max(0, Math.round(Number(item.rawScore ?? 0)));
        return {
          id: String(item.id ?? Math.random()),
          courseId,
          modeId: String(item.modeId ?? 'default').slice(0, 40),
          nickname: String(item.nickname ?? 'אנונימי').slice(0, 20),
          playerId: String(item.playerId ?? '').slice(0, 40),
          avatarCode: typeof item.avatarCode === 'string' ? item.avatarCode.slice(0, 64) : undefined,
          rawScore,
          normalizedScore:
            typeof item.normalizedScore === 'number'
              ? Math.max(0, Math.min(1000, Math.round(item.normalizedScore)))
              : normalizeCourseScore(courseId, rawScore),
          metaSummary: String(item.metaSummary ?? '').slice(0, 60),
          createdAt: Number(item.createdAt ?? Date.now()),
        };
      })
      .sort((a, b) => b.rawScore - a.rawScore)
      .slice(0, 300);
  } catch {
    return [];
  }
}

function writeLocalScores(entries: LeaderboardEntryV2[]): void {
  try {
    localStorage.setItem(LOCAL_SCORES_KEY, JSON.stringify(entries.slice(0, 300)));
  } catch {
    // Ignore storage quota errors
  }
}

export async function fetchAllLeaderboardScores(): Promise<{
  entries: LeaderboardEntryV2[];
  source: 'firebase' | 'local';
}> {
  const db = getFirebaseDb();
  if (!db) {
    return { entries: readLocalScores(), source: 'local' };
  }

  try {
    const q = query(collection(db, 'scores'), orderBy('rawScore', 'desc'), limit(300));
    const snap = await getDocs(q);
    const entries: LeaderboardEntryV2[] = snap.docs.map((docSnap) => {
      const data = docSnap.data();
      const ts = data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : Date.now();
      const courseId = parseCourseId(data.courseId);
      const rawScore = Math.max(0, Math.round(Number(data.rawScore ?? 0)));
      return {
        id: docSnap.id,
        courseId,
        modeId: String(data.modeId ?? 'default').slice(0, 40),
        nickname: String(data.nickname ?? 'אנונימי').slice(0, 20),
        playerId: String(data.playerId ?? '').slice(0, 40),
        avatarCode: typeof data.avatarCode === 'string' ? data.avatarCode.slice(0, 64) : undefined,
        rawScore,
        normalizedScore:
          typeof data.normalizedScore === 'number'
            ? Math.max(0, Math.min(1000, Math.round(data.normalizedScore)))
            : normalizeCourseScore(courseId, rawScore),
        metaSummary: String(data.metaSummary ?? '').slice(0, 60),
        createdAt: ts,
      };
    });
    return { entries, source: 'firebase' };
  } catch {
    return { entries: readLocalScores(), source: 'local' };
  }
}

export async function submitCourseScore(params: {
  courseId: CourseId;
  modeId: string;
  nickname: string;
  playerId: string;
  rawScore: number;
  metaSummary: string;
  avatarCode?: string;
}): Promise<{
  savedId: string;
  source: 'firebase' | 'local';
  normalizedScore: number;
}> {
  const cleanName = params.nickname.trim().slice(0, 20);
  if (!cleanName) {
    throw new Error('אנא הזן כינוי');
  }

  const safeRaw = Math.max(0, Math.min(999999, Math.round(params.rawScore)));
  const normalizedScore = normalizeCourseScore(params.courseId, safeRaw);
  const safeMode = params.modeId.trim().slice(0, 40) || 'default';
  const safeMeta = params.metaSummary.trim().slice(0, 60);
  const safePlayerId = params.playerId.trim().slice(0, 40);
  const safeAvatarCode = params.avatarCode ? params.avatarCode.slice(0, 64) : undefined;

  const db = getFirebaseDb();
  if (db) {
    try {
      const payload: Record<string, unknown> = {
        courseId: params.courseId,
        modeId: safeMode,
        nickname: cleanName,
        playerId: safePlayerId,
        rawScore: safeRaw,
        normalizedScore,
        metaSummary: safeMeta,
        createdAt: serverTimestamp(),
      };
      if (safeAvatarCode) {
        payload.avatarCode = safeAvatarCode;
      }
      const docRef = await addDoc(collection(db, 'scores'), payload);
      return { savedId: docRef.id, source: 'firebase', normalizedScore };
    } catch {
      // Gracefully fall back to localStorage
    }
  }

  const existing = readLocalScores();
  const savedId = `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const newEntry: LeaderboardEntryV2 = {
    id: savedId,
    courseId: params.courseId,
    modeId: safeMode,
    nickname: cleanName,
    playerId: safePlayerId,
    avatarCode: safeAvatarCode,
    rawScore: safeRaw,
    normalizedScore,
    metaSummary: safeMeta,
    createdAt: Date.now(),
  };
  writeLocalScores([...existing, newEntry].sort((a, b) => b.rawScore - a.rawScore));
  return { savedId, source: 'local', normalizedScore };
}

/**
 * Per-course leaderboard deduplication:
 * Keeps only each player's highest rawScore for the selected course (+ optional modeId filter)
 * and displays their latest avatarCode & nickname.
 */
export function buildCourseLeaderboard(
  entries: LeaderboardEntryV2[],
  courseId: CourseId,
  modeFilter: 'all' | string = 'all',
  currentPlayerId?: string,
  maxItems = 20
): LeaderboardEntryV2[] {
  const keyOf = (e: LeaderboardEntryV2) =>
    e.playerId.trim().length > 0
      ? `pid:${e.playerId.trim()}`
      : `name:${e.nickname.trim().toLowerCase()}`;

  const latestMeta = new Map<string, { createdAt: number; avatarCode?: string; nickname: string }>();
  for (const e of entries) {
    const k = keyOf(e);
    const prev = latestMeta.get(k);
    if (!prev || e.createdAt >= prev.createdAt) {
      latestMeta.set(k, {
        createdAt: e.createdAt,
        avatarCode: e.avatarCode ?? prev?.avatarCode,
        nickname: e.nickname,
      });
    }
  }

  const scoped = entries.filter(
    (e) => e.courseId === courseId && (modeFilter === 'all' || e.modeId === modeFilter)
  );
  const bestByPlayer = new Map<string, LeaderboardEntryV2>();

  for (const e of scoped) {
    const k = keyOf(e);
    const existing = bestByPlayer.get(k);
    if (
      !existing ||
      e.rawScore > existing.rawScore ||
      (e.rawScore === existing.rawScore && e.createdAt > existing.createdAt)
    ) {
      const meta = latestMeta.get(k);
      bestByPlayer.set(k, {
        ...e,
        nickname: meta?.nickname ?? e.nickname,
        avatarCode: meta?.avatarCode ?? e.avatarCode,
        isCurrentUser: Boolean(currentPlayerId && e.playerId === currentPlayerId),
      });
    }
  }

  return Array.from(bestByPlayer.values())
    .sort((a, b) => b.rawScore - a.rawScore || b.createdAt - a.createdAt)
    .slice(0, maxItems);
}

/**
 * Cross-course "אלופי התואר (כללי)" podium builder:
 * For each player, takes their single highest normalizedScore (0..1000) in EVERY course
 * and sums them fairly across courses!
 */
export function buildOverallChampions(
  entries: LeaderboardEntryV2[],
  currentPlayerId?: string,
  maxItems = 20
): OverallChampionEntry[] {
  const keyOf = (e: LeaderboardEntryV2) =>
    e.playerId.trim().length > 0
      ? `pid:${e.playerId.trim()}`
      : `name:${e.nickname.trim().toLowerCase()}`;

  const players = new Map<
    string,
    {
      playerId: string;
      nickname: string;
      avatarCode?: string;
      latestAt: number;
      bestByCourse: Partial<Record<CourseId, number>>;
    }
  >();

  for (const e of entries) {
    const k = keyOf(e);
    const curr = players.get(k) ?? {
      playerId: e.playerId,
      nickname: e.nickname,
      avatarCode: e.avatarCode,
      latestAt: e.createdAt,
      bestByCourse: {},
    };
    if (e.createdAt >= curr.latestAt) {
      curr.latestAt = e.createdAt;
      curr.nickname = e.nickname;
      if (e.avatarCode) curr.avatarCode = e.avatarCode;
    }
    const prevNorm = curr.bestByCourse[e.courseId] ?? 0;
    if (e.normalizedScore > prevNorm) {
      curr.bestByCourse[e.courseId] = e.normalizedScore;
    }
    players.set(k, curr);
  }

  return Array.from(players.values())
    .map((p) => {
      const vals = Object.values(p.bestByCourse).filter((v): v is number => typeof v === 'number');
      const totalNormalizedScore = vals.reduce((a, b) => a + b, 0);
      return {
        playerId: p.playerId,
        nickname: p.nickname,
        avatarCode: p.avatarCode,
        totalNormalizedScore,
        coursesPlayed: vals.length,
        bestByCourse: p.bestByCourse,
        latestAt: p.latestAt,
        isCurrentUser: Boolean(currentPlayerId && p.playerId === currentPlayerId),
      };
    })
    .filter((p) => p.totalNormalizedScore > 0)
    .sort((a, b) => b.totalNormalizedScore - a.totalNormalizedScore || b.latestAt - a.latestAt)
    .slice(0, maxItems);
}
