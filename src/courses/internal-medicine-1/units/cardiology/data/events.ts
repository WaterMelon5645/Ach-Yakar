/**
 * Rare ER Events tuning & copy — modular config for future template reuse.
 */

export const RARE_EVENT_CONFIG = {
  /** Minimum patients cleared before rare events can trigger (late Wave 1 / Wave 2+) */
  minPatientsCleared: 4,
  /** Cooldown range between events in seconds so they feel special & never spammy */
  minCooldownSec: 26,
  maxCooldownSec: 38,
  /** Family nagging bed modifier & clean-clear bonus */
  familyDrainMult: 1.25,
  familyBonusCoins: 15,
  /** Yigal inspection target streak & coin reward */
  yigalTargetStreak: 3,
  yigalBonusCoins: 40,
  /** Burekas instant stability heal across all active beds */
  burekasStabilityHeal: 20,
} as const;
