import {
  updatePlayerProfile,
  type AchievementDefinition,
  depositBankCoins,
  encodeAvatarCode,
  decodeAvatarCode,
  DEFAULT_AVATAR,
  loadPlayerProfile,
  PERSONAL_BANK_SHIFT_CAP,
  recordBlitzResult,
  recordRhythmAttempt,
  recordCardioPharmAttempt,
  recordBonusQuizAttempt,
  recordBossDefeated,
  getWeakRhythms,
  getWeakCardioPharmQuestionIds,
} from '../../../../../core/services/playerProfile';
import type { AchYakarProfile, CardiologyStats } from '../../../../../core/types/platform';

export type { AchievementDefinition };
export {
  depositBankCoins,
  encodeAvatarCode,
  decodeAvatarCode,
  DEFAULT_AVATAR,
  loadPlayerProfile,
  PERSONAL_BANK_SHIFT_CAP,
  recordBlitzResult,
  recordRhythmAttempt,
  recordCardioPharmAttempt as recordPharmacologyAttempt,
  recordBonusQuizAttempt,
  recordBossDefeated,
  getWeakRhythms,
  getWeakCardioPharmQuestionIds as getWeakPharmQuestionIds,
};

/** Adapts cardiology stats updates cleanly onto the unified AchYakarProfile */
export function updatePlayerStats(
  updater: (stats: CardiologyStats, profile: AchYakarProfile) => void
) {
  return updatePlayerProfile((p) => {
    updater(p.cardiology, p);
  });
}
