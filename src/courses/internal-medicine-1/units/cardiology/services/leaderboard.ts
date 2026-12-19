import {
  buildCourseLeaderboard,
  fetchAllLeaderboardScores,
  submitCourseScore,
} from '../../../../../core/services/leaderboard';
import type { DifficultyId, LeaderboardEntry } from '../types/game';

function modeToDifficulty(modeId: string): DifficultyId {
  if (modeId === 'ecg_advanced') return 'advanced';
  if (modeId === 'ecg_yigal') return 'yigal';
  return 'beginner';
}

export async function fetchLeaderboard(): Promise<{
  entries: LeaderboardEntry[];
  source: 'firebase' | 'local';
}> {
  const res = await fetchAllLeaderboardScores();
  const cardioOnly = res.entries
    .filter((e) => e.courseId === 'internal_med_1')
    .map((e) => ({
      id: e.id,
      nickname: e.nickname,
      score: e.rawScore,
      wave: 1,
      patientsCleared: 0,
      metaSummary: e.metaSummary,
      difficulty: modeToDifficulty(e.modeId),
      playerId: e.playerId,
      avatarCode: e.avatarCode,
      createdAt: e.createdAt,
      isCurrentUser: e.isCurrentUser,
    }));
  return { entries: cardioOnly, source: res.source };
}

export function deduplicateLeaderboard(
  entries: LeaderboardEntry[],
  filter: 'all' | DifficultyId,
  maxItems = 20
): LeaderboardEntry[] {
  const modeFilter = filter === 'all' ? 'all' : `ecg_${filter}`;
  const v2 = entries.map((e) => ({
    id: e.id,
    courseId: 'internal_med_1' as const,
    modeId: `ecg_${e.difficulty}`,
    nickname: e.nickname,
    playerId: e.playerId ?? '',
    avatarCode: e.avatarCode,
    rawScore: e.score,
    normalizedScore: 0,
    metaSummary: e.metaSummary ?? `גל ${e.wave} • ${e.patientsCleared} מטופלים`,
    createdAt: e.createdAt,
    isCurrentUser: e.isCurrentUser,
  }));

  return buildCourseLeaderboard(v2, 'internal_med_1', modeFilter, undefined, maxItems).map((e) => ({
    id: e.id,
    nickname: e.nickname,
    score: e.rawScore,
    wave: 1,
    patientsCleared: 0,
    metaSummary: e.metaSummary,
    difficulty: modeToDifficulty(e.modeId),
    playerId: e.playerId,
    avatarCode: e.avatarCode,
    createdAt: e.createdAt,
    isCurrentUser: e.isCurrentUser,
  }));
}

export async function submitLeaderboardEntry(params: {
  nickname: string;
  playerId?: string;
  score: number;
  wave: number;
  patientsCleared: number;
  difficulty: DifficultyId;
  avatarCode?: string;
}) {
  return submitCourseScore({
    courseId: 'internal_med_1',
    modeId: `ecg_${params.difficulty}`,
    nickname: params.nickname,
    playerId: params.playerId ?? 'anon',
    rawScore: params.score,
    metaSummary: `גל ${params.wave} · ${params.patientsCleared} מטופלים`,
    avatarCode: params.avatarCode,
  });
}
