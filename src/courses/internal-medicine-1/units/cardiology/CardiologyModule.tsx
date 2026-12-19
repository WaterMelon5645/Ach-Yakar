import { useCallback, useEffect, useRef, useState } from 'react';
import { Home, Play } from 'lucide-react';
import { InternalMedLobby } from '../../InternalMedLobby';
import { TIER_LABELS_HE } from '../../../../core/data/medalsRegistry';
import { normalizeCourseScore } from '../../../../core/services/playerProfile';
import { AnswerPad } from './components/AnswerPad';
import { BlitzModeScreen } from './components/BlitzModeScreen';
import { BossFlashPharmModal } from './components/BossFlashPharmModal';
import { DrYigalAvatar } from './components/DrYigalAvatar';
import { EndOfRunScreen } from './components/EndOfRunScreen';
import { ErQueueStrip } from './components/ErQueueStrip';
import { FlashcardsModeScreen } from './components/FlashcardsModeScreen';
import { ItemIcon } from './components/ItemIcons';
import { MicroReactionBubble } from './components/LiveReactionPortrait';
import { MainEcgMonitor } from './components/MainEcgMonitor';
import { MetallicMedal } from './components/MetallicMedal';
import { PharmacologyModeScreen } from './components/PharmacologyModeScreen';
import { PowerUpBar } from './components/PowerUpBar';
import { PracticeModeScreen } from './components/PracticeModeScreen';
import { PreShopBonusModal } from './components/PreShopBonusModal';
import { ShiftShopModal } from './components/ShiftShopModal';
import { SymptomStrip } from './components/SymptomStrip';
import { TopStatusBar } from './components/TopStatusBar';
import {
  BOSS_DEFINITIONS,
  BossShuffleBag,
  buildMciRhythmDeck,
  buildStormRhythmChain,
  buildYigalRoundsDeck,
  pickBossFlashPharmQuestion,
} from './data/bosses';
import { BACKGROUND_BED_DRAIN_FACTOR, DIFFICULTIES } from './data/difficulties';
import { RARE_EVENT_CONFIG } from './data/events';
import {
  MIDTERM_BONUS_QUESTIONS,
  pickNextMidtermBonusQuestion,
} from './data/midtermBonusQuestions';
import { POCKET_NOTE_CUES, RHYTHMS } from './data/rhythms';
import {
  buildShopCarouselOffer,
  getCurrentShopItemPrice,
  PASSIVE_ITEM_IDS,
  SHOP_ITEMS_BY_ID,
} from './data/shop';
import { PatientEcgStream } from './engine/ecgGenerator';
import { hapticsEngine } from './engine/haptics';
import {
  BOSS_CLEAR_BASE_POINTS,
  BOSS_CLEAR_BONUS_COINS,
  CLEAN_WAVE_BONUS_COINS,
  computeDiagnosisReward,
  computeRank,
  getComboTier,
  getEffectiveDrainPerSec,
  getWaveConfigByWave,
  isBossWave,
  PRE_SHOP_BONUS_COINS,
} from './engine/scoring';
import { RhythmShuffleBag } from './engine/shuffleBag';
import { soundEngine } from './engine/sound';
import { submitLeaderboardEntry } from './services/leaderboard';
import {
  AchievementDefinition,
  depositBankCoins,
  encodeAvatarCode,
  loadPlayerProfile,
  PERSONAL_BANK_SHIFT_CAP,
  recordBonusQuizAttempt,
  recordBossDefeated,
  recordRhythmAttempt,
  updatePlayerStats,
} from './services/playerProfile';
import {
  ActiveBossState,
  ActiveCoffeeBuff,
  ActiveExcelBuff,
  AvatarExpression,
  BossType,
  CardioScreen,
  ConsumableItemId,
  DifficultyId,
  FloatingPopup,
  Inventory,
  MedalUnlockEvent,
  MidtermBonusQuestion,
  MistakeRecord,
  MonitorTheme,
  OwnedPassives,
  PassiveUpgradeId,
  PatientInstance,
  PatientOutcomeEmoji,
  PatientVisualProfile,
  PharmQuestion,
  PlayerProfile,
  RareEventBanner,
  RhythmId,
  RunSummary,
  ShopItemId,
  ToastNotice,
  YigalInspectionState,
} from './types/game';

const INITIAL_INVENTORY: Inventory = {
  coffee_b10: 0,
  coffee_b5: 0,
  excel: 0,
  shift_nurse: 0,
  yigal: 0,
  pocket_note: 0,
  senior_backup: 0,
  clinical_freeze: 0,
  close_doors: 0,
};

const INITIAL_PASSIVES: OwnedPassives = {
  passive_littmann: false,
  passive_hoka: false,
  passive_defib: false,
};

const SKIN_TONES = ['#f5cba7', '#e5b18a', '#d49a6a', '#b87d52', '#f0c4a8'];
const HAIR_COLORS = ['#1e293b', '#3f2305', '#713f12', '#52525b', '#0f172a', '#7c2d12'];
const SHIRT_COLORS = ['#1d4ed8', '#0f766e', '#4338ca', '#475569', '#0369a1', '#6d28d9'];

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function createVisualProfile(): PatientVisualProfile {
  return {
    skinTone: SKIN_TONES[Math.floor(Math.random() * SKIN_TONES.length)],
    hairColor: HAIR_COLORS[Math.floor(Math.random() * HAIR_COLORS.length)],
    shirtColor: SHIRT_COLORS[Math.floor(Math.random() * SHIRT_COLORS.length)],
    hairStyle: Math.floor(Math.random() * 4) as 0 | 1 | 2 | 3,
    hasGlasses: Math.random() < 0.28,
  };
}

function findNextUrgentBed(beds: (PatientInstance | null)[]): number | null {
  let bestIdx: number | null = null;
  let bestScore = Infinity;

  beds.forEach((p, idx) => {
    if (!p) return;
    const def = RHYTHMS[p.rhythmId];
    const effective = def.isCardiacArrest ? p.stability - 25 : p.stability;
    if (effective < bestScore) {
      bestScore = effective;
      bestIdx = idx;
    }
  });
  return bestIdx;
}

export interface CardiologyModuleProps {
  profile: PlayerProfile;
  monitorTheme: MonitorTheme;
  muted: boolean;
  onToggleMonitorTheme: () => void;
  onToggleMute: () => void;
  onUnlockAudio: () => void;
  onProfileUpdated: (profile: PlayerProfile) => void;
  onOpenProfile: () => void;
  onOpenLeaderboard: () => void;
  onBackToHub: () => void;
}

export function CardiologyModule({
  profile: playerProfile,
  monitorTheme,
  muted,
  onToggleMonitorTheme: handleToggleMonitorTheme,
  onToggleMute: handleToggleMute,
  onUnlockAudio: onRootUnlockAudio,
  onProfileUpdated: setPlayerProfile,
  onOpenProfile,
  onOpenLeaderboard,
  onBackToHub,
}: CardiologyModuleProps) {
  const [screen, setScreen] = useState<CardioScreen>('lobby');
  const [difficulty, setDifficulty] = useState<DifficultyId>('beginner');
  const [leaderboardRefreshKey, setLeaderboardRefreshKey] = useState(0);

  // Core Endless ER states
  const [score, setScore] = useState(0);
  const [coins, setCoins] = useState(0);
  const [totalCoinsEarned, setTotalCoinsEarned] = useState(0);
  const [comboStreak, setComboStreak] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [maxHearts, setMaxHearts] = useState(3);
  const [patientsCleared, setPatientsCleared] = useState(0);
  const [waveNumber, setWaveNumber] = useState(1);
  const [waveClears, setWaveClears] = useState(0);
  const [highestWave, setHighestWave] = useState(1);
  const [medalBanner, setMedalBanner] = useState<MedalUnlockEvent | null>(null);

  const [beds, setBeds] = useState<(PatientInstance | null)[]>([null, null, null, null]);
  const [activeBedIndex, setActiveBedIndex] = useState<number | null>(null);
  const [inventory, setInventory] = useState<Inventory>({ ...INITIAL_INVENTORY });
  const [ownedPassives, setOwnedPassives] = useState<OwnedPassives>({ ...INITIAL_PASSIVES });
  const [purchaseCounts, setPurchaseCounts] = useState<Partial<Record<ShopItemId, number>>>({});

  // Active item buffs & cooldowns
  const [activeCoffee, setActiveCoffee] = useState<ActiveCoffeeBuff | null>(null);
  const [activeExcel, setActiveExcel] = useState<ActiveExcelBuff | null>(null);
  const [clinicalFreezeSec, setClinicalFreezeSec] = useState(0);
  const [clinicalFreezeCooldownSec, setClinicalFreezeCooldownSec] = useState(0);
  const [doorsClosedSec, setDoorsClosedSec] = useState(0);
  const [seniorBackupActive, setSeniorBackupActive] = useState(false);

  // Anti-cheat Free Pause
  const [userPaused, setUserPaused] = useState(false);

  // Pre-Shop Bonus Quiz & Carousel Shop state
  const [shopPhase, setShopPhase] = useState<'none' | 'bonus_quiz' | 'carousel'>('none');
  const [preShopQuestion, setPreShopQuestion] = useState<MidtermBonusQuestion | null>(null);
  const [shopOfferIds, setShopOfferIds] = useState<ShopItemId[]>([]);
  const [shopWaveMeta, setShopWaveMeta] = useState<{
    completed: number;
    next: number;
    cleanWaveAwarded: boolean;
    bossDefeatedTitle: string | null;
  }>({
    completed: 1,
    next: 2,
    cleanWaveAwarded: false,
    bossDefeatedTitle: null,
  });

  // RNG Boss states (Waves 3, 6, 9...)
  const [upcomingBoss, setUpcomingBoss] = useState<BossType | null>(null);
  const [activeBoss, setActiveBoss] = useState<ActiveBossState | null>(null);
  const [bossFlashPharm, setBossFlashPharm] = useState<{
    question: PharmQuestion;
    rhythmLabel: string;
  } | null>(null);

  // Rare ER Events state
  const [yigalInspection, setYigalInspection] = useState<YigalInspectionState | null>(null);
  const [yigalIntroActive, setYigalIntroActive] = useState(false);
  const [eventBanner, setEventBanner] = useState<RareEventBanner | null>(null);
  const [burekasHealTick, setBurekasHealTick] = useState(0);

  // Post-shop 1.0s grace period & VF/VT 750ms shock stabilization state
  const [graceSec, setGraceSec] = useState(0);
  const [shockingSinus, setShockingSinus] = useState(false);

  // Audio & visual feedback states
  const [heartPulseTick, setHeartPulseTick] = useState(0);
  const [clearFlashTick, setClearFlashTick] = useState(0);
  const [shakeTick, setShakeTick] = useState(0);
  const [freezeSignal, setFreezeSignal] = useState(0);
  const [switchedBedNotice, setSwitchedBedNotice] = useState<number | null>(null);
  const [popups, setPopups] = useState<FloatingPopup[]>([]);
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const [highlightedCorrectId, setHighlightedCorrectId] = useState<RhythmId | null>(null);
  const [answerLocked, setAnswerLocked] = useState(false);
  const [portraitFlashMood, setPortraitFlashMood] = useState<AvatarExpression | null>(null);
  const [microBubble, setMicroBubble] = useState<MicroReactionBubble | null>(null);

  const [runSummary, setRunSummary] = useState<RunSummary | null>(null);

  // Mutable refs for 60fps loop & audio zero-lag consistency
  const bagRef = useRef(new RhythmShuffleBag());
  const bossBagRef = useRef(new BossShuffleBag());
  const streamsRef = useRef<Map<string, PatientEcgStream>>(new Map());
  const ecgTimesRef = useRef<Map<string, number>>(new Map());
  const bedsRef = useRef<(PatientInstance | null)[]>([null, null, null, null]);
  const activeBedRef = useRef<number | null>(null);
  const difficultyRef = useRef<DifficultyId>('beginner');
  const heartsRef = useRef(3);
  const scoreRef = useRef(0);
  const coinsRef = useRef(0);
  const coinsEarnedRef = useRef(0);
  const playerProfileRef = useRef<PlayerProfile>(playerProfile);
  const runUnlockedMedalsRef = useRef<MedalUnlockEvent[]>([]);
  const medalBannerTimerRef = useRef<number | null>(null);
  const lastBonusIdRef = useRef<string | null>(null);
  const comboRef = useRef(0);
  const maxComboRef = useRef(0);
  const clearedRef = useRef(0);
  const waveNumberRef = useRef(1);
  const waveClearsRef = useRef(0);
  const highestWaveRef = useRef(1);
  const waveMistakesRef = useRef(0);
  const ownedPassivesRef = useRef<OwnedPassives>({ ...INITIAL_PASSIVES });
  const activeCoffeeRef = useRef<ActiveCoffeeBuff | null>(null);
  const activeExcelRef = useRef<ActiveExcelBuff | null>(null);
  const clinicalFreezeSecRef = useRef(0);
  const clinicalFreezeCdRef = useRef(0);
  const doorsClosedSecRef = useRef(0);
  const seniorBackupRef = useRef(false);
  const userPausedRef = useRef(false);
  const shopPhaseRef = useRef<'none' | 'bonus_quiz' | 'carousel'>('none');
  const upcomingBossRef = useRef<BossType | null>(null);
  const activeBossRef = useRef<ActiveBossState | null>(null);
  const bossFlashPharmRef = useRef<{ question: PharmQuestion; rhythmLabel: string } | null>(null);
  const mciBackupQueueRef = useRef<RhythmId[]>([]);
  const yigalBossQueueRef = useRef<RhythmId[]>([]);
  const bossDiagnosedCountRef = useRef<number>(0);
  const yigalInspectionRef = useRef<YigalInspectionState | null>(null);
  const yigalIntroSecRef = useRef(0);
  const eventCooldownRef = useRef(28);
  const lastEventKindRef = useRef<'family' | 'yigal_inspect' | 'burekas' | null>(null);
  const graceSecRef = useRef(0);
  const shockingSinusRef = useRef(false);
  const answerLockedRef = useRef(false);
  const outcomesRef = useRef<PatientOutcomeEmoji[]>([]);
  const mistakesRef = useRef<MistakeRecord[]>([]);
  const nextSpawnTimerRef = useRef(0);
  const hrSyncTimerRef = useRef(0);
  const toastTimerRef = useRef<number | null>(null);
  const eventBannerTimerRef = useRef<number | null>(null);
  const portraitMoodTimerRef = useRef<number | null>(null);
  const microBubbleTimerRef = useRef<number | null>(null);
  const pendingTimeoutRef = useRef<number | null>(null);
  const switchGuardTimerRef = useRef<number | null>(null);

  const flashPortraitMood = useCallback((mood: AvatarExpression, durationMs: number) => {
    setPortraitFlashMood(mood);
    if (portraitMoodTimerRef.current) window.clearTimeout(portraitMoodTimerRef.current);
    portraitMoodTimerRef.current = window.setTimeout(() => {
      portraitMoodTimerRef.current = null;
      setPortraitFlashMood(null);
    }, durationMs);
  }, []);

  const showMicroBubble = useCallback((text: string, tone: 'gold' | 'emerald' | 'rose') => {
    setMicroBubble({ id: Date.now() + Math.random(), text, tone });
    if (microBubbleTimerRef.current) window.clearTimeout(microBubbleTimerRef.current);
    microBubbleTimerRef.current = window.setTimeout(() => {
      microBubbleTimerRef.current = null;
      setMicroBubble(null);
    }, 1220);
  }, []);

  // Keep refs in sync with React state
  bedsRef.current = beds;
  activeBedRef.current = activeBedIndex;
  difficultyRef.current = difficulty;
  heartsRef.current = hearts;
  scoreRef.current = score;
  coinsRef.current = coins;
  coinsEarnedRef.current = totalCoinsEarned;
  playerProfileRef.current = playerProfile;
  comboRef.current = comboStreak;
  maxComboRef.current = maxCombo;
  clearedRef.current = patientsCleared;
  waveNumberRef.current = waveNumber;
  waveClearsRef.current = waveClears;
  highestWaveRef.current = highestWave;
  ownedPassivesRef.current = ownedPassives;
  activeCoffeeRef.current = activeCoffee;
  activeExcelRef.current = activeExcel;
  clinicalFreezeSecRef.current = clinicalFreezeSec;
  clinicalFreezeCdRef.current = clinicalFreezeCooldownSec;
  doorsClosedSecRef.current = doorsClosedSec;
  seniorBackupRef.current = seniorBackupActive;
  userPausedRef.current = userPaused;
  shopPhaseRef.current = shopPhase;
  upcomingBossRef.current = upcomingBoss;
  activeBossRef.current = activeBoss;
  bossFlashPharmRef.current = bossFlashPharm;
  yigalInspectionRef.current = yigalInspection;
  graceSecRef.current = graceSec;
  shockingSinusRef.current = shockingSinus;
  answerLockedRef.current = answerLocked;

  const waveConfig = getWaveConfigByWave(waveNumber, difficulty);
  const isIntermission = shopPhase !== 'none';

  const announceNewMedals = useCallback((unlocked: MedalUnlockEvent[]) => {
    if (unlocked.length === 0) return;
    const fresh: MedalUnlockEvent[] = [];
    for (const m of unlocked) {
      const exists = runUnlockedMedalsRef.current.some(
        (x) => x.medalId === m.medalId && x.tier === m.tier
      );
      if (!exists) {
        runUnlockedMedalsRef.current.push(m);
        fresh.push(m);
      }
    }
    if (fresh.length === 0) return;

    const topTier = fresh.some((m) => m.tier === 'gold')
      ? 'gold'
      : fresh.some((m) => m.tier === 'silver')
        ? 'silver'
        : 'bronze';
    soundEngine.playMedalJingle(topTier);
    hapticsEngine.vibratePositiveEvent();

    if (medalBannerTimerRef.current) window.clearTimeout(medalBannerTimerRef.current);
    setMedalBanner(fresh[fresh.length - 1]);
    medalBannerTimerRef.current = window.setTimeout(() => {
      medalBannerTimerRef.current = null;
      setMedalBanner(null);
    }, 3300);
  }, []);

  const announceUnlockedAchievements = useCallback((unlocked: AchievementDefinition[]) => {
    if (unlocked.length === 0) return;
    const first = unlocked[0];
    soundEngine.playCleanWaveFanfare();
    hapticsEngine.vibratePositiveEvent();
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    const id = `${Date.now()}-${Math.random()}`;
    setToast({
      id,
      text: `🏆 נפתח אביזר לתג העובד: ${first.emoji} ${first.title}!`,
      tone: 'yigal',
    });
    toastTimerRef.current = window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 3600);
  }, []);

  const showToast = useCallback((text: string, tone: ToastNotice['tone'], durationMs = 3100) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    const id = `${Date.now()}-${Math.random()}`;
    setToast({ id, text, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, durationMs);
  }, []);

  const showEventBanner = useCallback(
    (kind: RareEventBanner['kind'], title: string, subtitle: string) => {
      if (eventBannerTimerRef.current) window.clearTimeout(eventBannerTimerRef.current);
      const id = `${Date.now()}-${Math.random()}`;
      setEventBanner({ id, kind, title, subtitle });
      eventBannerTimerRef.current = window.setTimeout(() => {
        setEventBanner((curr) => (curr?.id === id ? null : curr));
      }, 3600);
    },
    []
  );

  const spawnPopup = useCallback((text: string, tone: FloatingPopup['tone']) => {
    const id = `${Date.now()}-${Math.random()}`;
    setPopups((prev) => [...prev.slice(-3), { id, text, tone }]);
    window.setTimeout(() => {
      setPopups((prev) => prev.filter((p) => p.id !== id));
    }, 1300);
  }, []);

  const applyAutoSwitchGuard = useCallback((newBedIdx: number | null) => {
    if (newBedIdx === null) return;
    if (switchGuardTimerRef.current) window.clearTimeout(switchGuardTimerRef.current);
    answerLockedRef.current = true;
    setAnswerLocked(true);
    setSwitchedBedNotice(newBedIdx);
    switchGuardTimerRef.current = window.setTimeout(() => {
      switchGuardTimerRef.current = null;
      answerLockedRef.current = false;
      setAnswerLocked(false);
      setSwitchedBedNotice(null);
    }, 300);
  }, []);

  const createPatientForBed = useCallback(
    (
      bedIndex: number,
      forcedRhythmId?: RhythmId,
      opts?: { isBossPatient?: boolean; stormPhase?: number; stormTotal?: number; initialStability?: number }
    ): PatientInstance => {
      const rhythmId = forcedRhythmId ?? bagRef.current.next(waveNumberRef.current);
      const def = RHYTHMS[rhythmId];
      const seed = Math.floor(Math.random() * 1_000_000) + 1;
      const hr = def.isCardiacArrest ? 0 : randomInt(def.hrMin, def.hrMax);
      const spo2 = def.spo2Max === 0 ? 0 : randomInt(def.spo2Min, def.spo2Max);
      const dialogue = def.dialogues[Math.floor(Math.random() * def.dialogues.length)];
      const options = shuffleArray<RhythmId>([rhythmId, ...def.distractors]);

      const uid = `pt-${Date.now()}-${bedIndex}-${Math.random().toString(36).slice(2, 6)}`;
      const stream = new PatientEcgStream(rhythmId, hr, seed);
      streamsRef.current.set(uid, stream);
      ecgTimesRef.current.set(uid, 0);

      return {
        uid,
        bedIndex,
        rhythmId,
        hr,
        displayHr: stream.getInitialDisplayHr(),
        spo2,
        dialogue,
        stability: opts?.initialStability ?? 100,
        options,
        eliminatedOptions: [],
        wrongTappedOptions: [],
        wrongAttempts: 0,
        usedFiftyFifty: false,
        usedPocketNote: false,
        deteriorationMult: 1.0,
        familyNagging: false,
        isBossPatient: opts?.isBossPatient,
        stormPhase: opts?.stormPhase,
        stormTotal: opts?.stormTotal,
        visualProfile: createVisualProfile(),
        ecgSeed: seed,
        ecgTime: 0,
        arrivedAt: performance.now(),
      };
    },
    []
  );

  const spawnPatientIntoEmptyBed = useCallback(
    (currentBeds: (PatientInstance | null)[], maxBeds: number, forceSelectIfNone = true) => {
      const emptyIndices: number[] = [];
      for (let i = 0; i < maxBeds; i++) {
        if (!currentBeds[i]) emptyIndices.push(i);
      }
      if (emptyIndices.length === 0) return currentBeds;

      const targetIdx = emptyIndices[0];
      const newPt = createPatientForBed(targetIdx);
      const updated = [...currentBeds];
      updated[targetIdx] = newPt;

      // SOS cardiac arrest flashes red + alarm + haptic pulse — NEVER steals focus!
      if (RHYTHMS[newPt.rhythmId].isCardiacArrest) {
        soundEngine.playCriticalAlarm(true);
        hapticsEngine.vibrateSosAlert();
      }

      if (forceSelectIfNone && activeBedRef.current === null) {
        activeBedRef.current = targetIdx;
        setActiveBedIndex(targetIdx);
      }

      return updated;
    },
    [createPatientForBed]
  );

  /** Opens Pre-Shop Bonus Quiz -> Tactile 5-Card Carousel Shop (previews upcoming Boss if nextWave % 3 === 0!) */
  const openWaveIntermission = useCallback(
    (completedWave: number, cleanWaveAwarded: boolean, bossDefeatedTitle: string | null = null) => {
      const nextWave = completedWave + 1;
      waveNumberRef.current = nextWave;
      setWaveNumber(nextWave);
      waveClearsRef.current = 0;
      setWaveClears(0);
      waveMistakesRef.current = 0;

      if (nextWave > highestWaveRef.current) {
        highestWaveRef.current = nextWave;
        setHighestWave(nextWave);
      }

      if (cleanWaveAwarded) {
        setCoins((c) => c + CLEAN_WAVE_BONUS_COINS);
        coinsEarnedRef.current += CLEAN_WAVE_BONUS_COINS;
        setTotalCoinsEarned(coinsEarnedRef.current);
        soundEngine.playCleanWaveFanfare();
        hapticsEngine.vibratePositiveEvent();
        const cwRes = updatePlayerStats((s) => {
          s.cleanWavesCompleted += 1;
        });
        setPlayerProfile(cwRes.profile);
        announceNewMedals(cwRes.newlyUnlockedMedals);
        if (cwRes.newlyUnlocked.length > 0) {
          announceUnlockedAchievements(cwRes.newlyUnlocked);
        }
      }

      const nextIsBoss = isBossWave(nextWave);
      const drawnBoss = nextIsBoss ? bossBagRef.current.next() : null;
      upcomingBossRef.current = drawnBoss;
      setUpcomingBoss(drawnBoss);

      const offer = buildShopCarouselOffer(ownedPassivesRef.current, nextIsBoss);
      setShopOfferIds(offer);

      const currStats = loadPlayerProfile().cardiology;
      const bonusQ = pickNextMidtermBonusQuestion(
        currStats.bonusSeenIds,
        currStats.bonusMissedIds,
        lastBonusIdRef.current
      );
      lastBonusIdRef.current = bonusQ.id;
      setPreShopQuestion(bonusQ);

      setShopWaveMeta({
        completed: completedWave,
        next: nextWave,
        cleanWaveAwarded,
        bossDefeatedTitle,
      });

      shopPhaseRef.current = 'bonus_quiz';
      setShopPhase('bonus_quiz');
    },
    [announceNewMedals, announceUnlockedAchievements]
  );

  /** Celebrates Boss Victory (+45 coins + Boss bonus pts + medal tracking) and opens Intermission */
  const completeBossVictory = useCallback(
    (extraBonusPoints = 0) => {
      const boss = activeBossRef.current;
      const bossWave = boss?.wave ?? waveNumberRef.current;
      const bossTitle = boss?.title ?? 'שלב הבוס';

      const diffMult = DIFFICULTIES[difficultyRef.current].scoreMultiplier;
      const bossPts = Math.round((BOSS_CLEAR_BASE_POINTS + extraBonusPoints) * diffMult);
      scoreRef.current += bossPts;
      setScore(scoreRef.current);

      setCoins((c) => c + BOSS_CLEAR_BONUS_COINS);
      coinsEarnedRef.current += BOSS_CLEAR_BONUS_COINS;
      setTotalCoinsEarned(coinsEarnedRef.current);

      const bossRes = recordBossDefeated();
      setPlayerProfile(bossRes.profile);
      announceNewMedals(bossRes.newlyUnlockedMedals);

      soundEngine.playCleanWaveFanfare();
      hapticsEngine.vibratePositiveEvent();
      flashPortraitMood('hyped', 1500);
      showMicroBubble('סגור פינה! 🏆', 'gold');
      spawnPopup(`👑 בוס נוצח! +${bossPts} | +${BOSS_CLEAR_BONUS_COINS} 🪙`, 'amber');

      activeBossRef.current = null;
      setActiveBoss(null);
      mciBackupQueueRef.current = [];
      yigalBossQueueRef.current = [];

      // Clear any remaining boss beds before shop
      streamsRef.current.clear();
      ecgTimesRef.current.clear();
      const empty: (PatientInstance | null)[] = [null, null, null, null];
      bedsRef.current = empty;
      setBeds(empty);
      activeBedRef.current = null;
      setActiveBedIndex(null);

      const wasClean = waveMistakesRef.current === 0;
      openWaveIntermission(bossWave, wasClean, bossTitle);
    },
    [announceNewMedals, flashPortraitMood, openWaveIntermission, showMicroBubble, spawnPopup]
  );

  /** Ends a boss encounter cleanly without victory rewards if 0 boss patients were diagnosed */
  const endBossWithoutVictory = useCallback(() => {
    const boss = activeBossRef.current;
    const bossWave = boss?.wave ?? waveNumberRef.current;
    activeBossRef.current = null;
    setActiveBoss(null);
    mciBackupQueueRef.current = [];
    yigalBossQueueRef.current = [];
    streamsRef.current.clear();
    ecgTimesRef.current.clear();
    const empty: (PatientInstance | null)[] = [null, null, null, null];
    bedsRef.current = empty;
    setBeds(empty);
    activeBedRef.current = null;
    setActiveBedIndex(null);
    openWaveIntermission(bossWave, false, null);
  }, [openWaveIntermission]);

  /** Launches one of the 3 RNG Boss Encounters on Wave 3, 6, 9... */
  const launchBossWave = useCallback(
    (bossType: BossType, wave: number) => {
      const def = BOSS_DEFINITIONS[bossType];
      flashPortraitMood('hyped', 1500);
      showMicroBubble('יאללה בוס! 🔥', 'gold');
      // Clear any leftover beds cleanly for a focused Boss Arena
      streamsRef.current.clear();
      ecgTimesRef.current.clear();
      mciBackupQueueRef.current = [];
      yigalBossQueueRef.current = [];
      bossDiagnosedCountRef.current = 0;
      upcomingBossRef.current = null;
      setUpcomingBoss(null);

      if (bossType === 'storm') {
        const chain = buildStormRhythmChain();
        const superPt = createPatientForBed(0, chain[0], {
          isBossPatient: true,
          stormPhase: 1,
          stormTotal: chain.length,
        });
        const bossBeds: (PatientInstance | null)[] = [superPt, null, null, null];
        bedsRef.current = bossBeds;
        setBeds(bossBeds);
        activeBedRef.current = 0;
        setActiveBedIndex(0);

        const state: ActiveBossState = {
          type: 'storm',
          wave,
          title: def.title,
          subtitle: def.introSubtitle,
          step: 1,
          totalSteps: chain.length,
          stormQueue: chain.slice(1),
        };
        activeBossRef.current = state;
        setActiveBoss(state);
        soundEngine.playBossSiren();
        hapticsEngine.vibrateSosAlert();
        showEventBanner('family', `${def.emoji} בוס גל ${wave}: ${def.title}!`, def.introSubtitle);
        graceSecRef.current = 1.3;
        setGraceSec(1.3);
        return;
      }

      if (bossType === 'mci') {
        const totalPatients = wave >= 6 ? 6 : 4;
        const deck = buildMciRhythmDeck(totalPatients);
        const initialFour = deck.slice(0, 4);
        mciBackupQueueRef.current = deck.slice(4);

        const bossBeds: (PatientInstance | null)[] = initialFour.map((rId, idx) =>
          createPatientForBed(idx, rId, { isBossPatient: true })
        );
        bedsRef.current = bossBeds;
        setBeds(bossBeds);
        const firstUrgent = findNextUrgentBed(bossBeds) ?? 0;
        activeBedRef.current = firstUrgent;
        setActiveBedIndex(firstUrgent);

        const state: ActiveBossState = {
          type: 'mci',
          wave,
          title: def.title,
          subtitle: def.introSubtitle,
          step: 0,
          totalSteps: totalPatients,
          mciRemainingSpawns: mciBackupQueueRef.current.length,
        };
        activeBossRef.current = state;
        setActiveBoss(state);
        soundEngine.playBossSiren();
        hapticsEngine.vibrateSosAlert();
        showEventBanner('family', `${def.emoji} בוס גל ${wave}: ${def.title}!`, def.introSubtitle);
        graceSecRef.current = 1.4;
        setGraceSec(1.4);
        return;
      }

      // yigal_rounds: 2 high-clinical ECG cases + Flash Pharmacology follow-up!
      const deck = buildYigalRoundsDeck();
      yigalBossQueueRef.current = deck.slice(1);
      const firstPt = createPatientForBed(0, deck[0], { isBossPatient: true });
      const bossBeds: (PatientInstance | null)[] = [firstPt, null, null, null];
      bedsRef.current = bossBeds;
      setBeds(bossBeds);
      activeBedRef.current = 0;
      setActiveBedIndex(0);

      const state: ActiveBossState = {
        type: 'yigal_rounds',
        wave,
        title: def.title,
        subtitle: def.introSubtitle,
        step: 0,
        totalSteps: deck.length,
      };
      activeBossRef.current = state;
      setActiveBoss(state);
      soundEngine.playRareEvent('yigal_inspect');
      hapticsEngine.vibratePositiveEvent();
      showEventBanner('yigal_inspect', `${def.emoji} בוס גל ${wave}: ${def.title}!`, def.introSubtitle);
      graceSecRef.current = 1.3;
      setGraceSec(1.3);
    },
    [createPatientForBed, flashPortraitMood, showEventBanner, showMicroBubble]
  );

  const triggerGameOver = useCallback(() => {
    if (pendingTimeoutRef.current) {
      window.clearTimeout(pendingTimeoutRef.current);
      pendingTimeoutRef.current = null;
    }
    if (switchGuardTimerRef.current) {
      window.clearTimeout(switchGuardTimerRef.current);
      switchGuardTimerRef.current = null;
    }
    soundEngine.setFlatlineActive(false);

    const finalScore = scoreRef.current;
    const finalRank = computeRank(finalScore);
    const diff = difficultyRef.current;

    // Transfer leftover unspent shift coins to unified Cosmetics Bank (capped at 150 per shift)
    const leftoverCoins = Math.min(PERSONAL_BANK_SHIFT_CAP, Math.max(0, Math.round(coinsRef.current)));
    if (leftoverCoins > 0) {
      const bankedProfile = depositBankCoins(leftoverCoins);
      playerProfileRef.current = bankedProfile;
      setPlayerProfile(bankedProfile);
    }

    const currBefore = loadPlayerProfile().cardiology;
    const prevOverall = currBefore.bestOverallScore;
    const prevDiff = currBefore.bestScoreByDifficulty[diff] ?? 0;
    const isNewPB = finalScore > 0 && (finalScore > prevOverall || finalScore > prevDiff);
    const previousBestScore = Math.max(prevOverall, prevDiff);

    const endRes = updatePlayerStats((s, p) => {
      if (finalRank === 'S') s.achievedRankS = true;
      if (finalScore > s.bestOverallScore) s.bestOverallScore = finalScore;
      if (finalScore > (s.bestScoreByDifficulty[diff] ?? 0)) {
        s.bestScoreByDifficulty[diff] = finalScore;
      }
      const norm = normalizeCourseScore('internal_med_1', finalScore);
      if (norm > (p.courseBestNormalized.internal_med_1 ?? 0)) {
        p.courseBestNormalized.internal_med_1 = norm;
      }
    });
    playerProfileRef.current = endRes.profile;
    setPlayerProfile(endRes.profile);

    if (endRes.newlyUnlockedMedals.length > 0) {
      for (const m of endRes.newlyUnlockedMedals) {
        if (!runUnlockedMedalsRef.current.some((x) => x.medalId === m.medalId && x.tier === m.tier)) {
          runUnlockedMedalsRef.current.push(m);
        }
      }
    }

    const canAutoSubmit = isNewPB && endRes.profile.displayName.trim().length > 0;
    const initialStatus: RunSummary['autoSubmitStatus'] =
      finalScore <= 0 ? 'zero_score' : canAutoSubmit ? 'pending' : 'kept_higher_pb';

    setRunSummary({
      score: finalScore,
      coinsEarned: coinsEarnedRef.current,
      patientsCleared: clearedRef.current,
      maxCombo: maxComboRef.current,
      highestWave: highestWaveRef.current,
      difficulty: diff,
      rank: finalRank,
      outcomes: [...outcomesRef.current],
      mistakes: [...mistakesRef.current],
      unlockedMedals: [...runUnlockedMedalsRef.current],
      autoSubmitStatus: initialStatus,
      previousBestScore,
      leftoverCoinsBanked: leftoverCoins,
    });
    shopPhaseRef.current = 'none';
    setShopPhase('none');
    setUserPaused(false);
    userPausedRef.current = false;
    setActiveBoss(null);
    activeBossRef.current = null;
    setBossFlashPharm(null);
    bossFlashPharmRef.current = null;
    setShockingSinus(false);
    setYigalInspection(null);
    setYigalIntroActive(false);
    yigalIntroSecRef.current = 0;
    setEventBanner(null);
    setMedalBanner(null);
    setAnswerLocked(false);
    setSwitchedBedNotice(null);
    setHighlightedCorrectId(null);
    setPortraitFlashMood(null);
    setMicroBubble(null);
    setScreen('gameover');

    if (canAutoSubmit) {
      submitLeaderboardEntry({
        nickname: endRes.profile.displayName,
        playerId: endRes.profile.playerId,
        score: finalScore,
        wave: highestWaveRef.current,
        patientsCleared: clearedRef.current,
        difficulty: diff,
        avatarCode: encodeAvatarCode(endRes.profile.avatar),
      })
        .then(() => {
          setRunSummary((prev) => (prev ? { ...prev, autoSubmitStatus: 'saved_new_pb' } : prev));
          setLeaderboardRefreshKey((k) => k + 1);
        })
        .catch(() => {
          setRunSummary((prev) => (prev ? { ...prev, autoSubmitStatus: 'error' } : prev));
        });
    }
  }, []);

  const startNewShift = useCallback(
    (chosenDifficulty?: DifficultyId) => {
      const activeDiff = chosenDifficulty ?? difficultyRef.current;
      difficultyRef.current = activeDiff;
      setDifficulty(activeDiff);

      // 100% fair competitive play across all difficulties: 3 hearts for everyone!
      const startingHearts = 3;

      soundEngine.unlock();
      soundEngine.setHomeMusicActive(false);
      soundEngine.setFlatlineActive(false);

      if (pendingTimeoutRef.current) {
        window.clearTimeout(pendingTimeoutRef.current);
        pendingTimeoutRef.current = null;
      }
      if (switchGuardTimerRef.current) {
        window.clearTimeout(switchGuardTimerRef.current);
        switchGuardTimerRef.current = null;
      }

      const shiftStatRes = updatePlayerStats((s) => {
        s.totalShiftsPlayed += 1;
      });
      setPlayerProfile(shiftStatRes.profile);

      bagRef.current.reset();
      bossBagRef.current.reset();
      streamsRef.current.clear();
      ecgTimesRef.current.clear();
      outcomesRef.current = [];
      mistakesRef.current = [];
      runUnlockedMedalsRef.current = [];
      mciBackupQueueRef.current = [];
      yigalBossQueueRef.current = [];

      setScore(0);
      setCoins(0);
      setTotalCoinsEarned(0);
      setComboStreak(0);
      setMaxCombo(0);
      setMaxHearts(startingHearts);
      setHearts(startingHearts);
      setPatientsCleared(0);
      setWaveNumber(1);
      setWaveClears(0);
      setHighestWave(1);
      setInventory({ ...INITIAL_INVENTORY });
      setOwnedPassives({ ...INITIAL_PASSIVES });
      setPurchaseCounts({});
      setActiveCoffee(null);
      setActiveExcel(null);
      setClinicalFreezeSec(0);
      setClinicalFreezeCooldownSec(0);
      setDoorsClosedSec(0);
      setSeniorBackupActive(false);
      setUserPaused(false);
      setShopPhase('none');
      setPreShopQuestion(null);
      setUpcomingBoss(null);
      setActiveBoss(null);
      setBossFlashPharm(null);
      setYigalInspection(null);
      setYigalIntroActive(false);
      yigalIntroSecRef.current = 0;
      setEventBanner(null);
      setMedalBanner(null);
      setGraceSec(0);
      setShockingSinus(false);
      setAnswerLocked(false);
      setSwitchedBedNotice(null);
      setHighlightedCorrectId(null);
      setPopups([]);
      setToast(null);
      setPortraitFlashMood(null);
      setMicroBubble(null);
      setRunSummary(null);

      scoreRef.current = 0;
      coinsRef.current = 0;
      coinsEarnedRef.current = 0;
      comboRef.current = 0;
      maxComboRef.current = 0;
      heartsRef.current = startingHearts;
      clearedRef.current = 0;
      waveNumberRef.current = 1;
      waveClearsRef.current = 0;
      highestWaveRef.current = 1;
      waveMistakesRef.current = 0;
      ownedPassivesRef.current = { ...INITIAL_PASSIVES };
      activeCoffeeRef.current = null;
      activeExcelRef.current = null;
      clinicalFreezeSecRef.current = 0;
      clinicalFreezeCdRef.current = 0;
      doorsClosedSecRef.current = 0;
      seniorBackupRef.current = false;
      userPausedRef.current = false;
      shopPhaseRef.current = 'none';
      upcomingBossRef.current = null;
      activeBossRef.current = null;
      bossFlashPharmRef.current = null;
      yigalInspectionRef.current = null;
      eventCooldownRef.current = randomInt(16, 22);
      lastEventKindRef.current = null;
      graceSecRef.current = 0;
      shockingSinusRef.current = false;
      answerLockedRef.current = false;

      const firstPatient = createPatientForBed(0);
      const initialBeds: (PatientInstance | null)[] = [firstPatient, null, null, null];
      bedsRef.current = initialBeds;
      activeBedRef.current = 0;

      setBeds(initialBeds);
      setActiveBedIndex(0);
      const initialCfg = getWaveConfigByWave(1, activeDiff);
      nextSpawnTimerRef.current = Math.max(2.6, (initialCfg.spawnIntervalMs / 1000) * 0.72);
      hrSyncTimerRef.current = 0;

      if (RHYTHMS[firstPatient.rhythmId].isCardiacArrest) {
        soundEngine.playCriticalAlarm(true);
        hapticsEngine.vibrateSosAlert();
      }

      setScreen('playing');
    },
    [createPatientForBed]
  );

  // Lobby Retro-ER Melody lifecycle
  useEffect(() => {
    soundEngine.setHomeMusicActive(screen === 'lobby');
    return () => {
      if (screen === 'lobby') {
        soundEngine.setHomeMusicActive(false);
      }
    };
  }, [screen]);

  const handleUnlockLobbyAudio = useCallback(() => {
    onRootUnlockAudio();
    if (screen === 'lobby' && !muted) {
      soundEngine.setHomeMusicActive(true);
    }
  }, [screen, muted, onRootUnlockAudio]);

  const activePatient = activeBedIndex !== null ? (beds[activeBedIndex] ?? null) : null;

  useEffect(() => {
    const shouldFlatline =
      screen === 'playing' &&
      shopPhase === 'none' &&
      !userPaused &&
      bossFlashPharm === null &&
      !shockingSinus &&
      activePatient?.rhythmId === 'ASYSTOLE';
    soundEngine.setFlatlineActive(shouldFlatline);
  }, [screen, shopPhase, userPaused, bossFlashPharm, shockingSinus, activePatient?.rhythmId]);

  useEffect(() => {
    return () => {
      soundEngine.setFlatlineActive(false);
      soundEngine.setHomeMusicActive(false);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (eventBannerTimerRef.current) window.clearTimeout(eventBannerTimerRef.current);
      if (medalBannerTimerRef.current) window.clearTimeout(medalBannerTimerRef.current);
      if (portraitMoodTimerRef.current) window.clearTimeout(portraitMoodTimerRef.current);
      if (microBubbleTimerRef.current) window.clearTimeout(microBubbleTimerRef.current);
      if (pendingTimeoutRef.current) window.clearTimeout(pendingTimeoutRef.current);
      if (switchGuardTimerRef.current) window.clearTimeout(switchGuardTimerRef.current);
    };
  }, []);

  // Trigger a Rare ER Event cleanly inside the simulation loop (skipped during active Boss waves!)
  const maybeTriggerRareEvent = useCallback(
    (currentBeds: (PatientInstance | null)[]): (PatientInstance | null)[] | null => {
      if (activeBossRef.current !== null) return null;
      const occupied = currentBeds.filter((b): b is PatientInstance => b !== null);
      if (occupied.length === 0) return null;

      const candidates: ('family' | 'yigal_inspect' | 'burekas')[] = [];
      const familyTargets = occupied.filter((b) => !b.familyNagging);
      if (familyTargets.length > 0) candidates.push('family');
      if (!yigalInspectionRef.current) candidates.push('yigal_inspect');
      if (occupied.some((b) => b.stability < 92)) candidates.push('burekas');
      if (candidates.length === 0) return null;

      const filtered =
        candidates.length > 1 && lastEventKindRef.current
          ? candidates.filter((c) => c !== lastEventKindRef.current)
          : candidates;
      const picked = filtered[Math.floor(Math.random() * filtered.length)];
      lastEventKindRef.current = picked;

      if (picked === 'family') {
        const chosen = familyTargets[Math.floor(Math.random() * familyTargets.length)];
        soundEngine.playRareEvent('family');
        showEventBanner(
          'family',
          '🗣️ המשפחה עומדת לך על הראש!',
          `מיטה ${chosen.bedIndex + 1} מידרדרת מהר יותר (+25%) — פינוי נקי נותן +${RARE_EVENT_CONFIG.familyBonusCoins} 🪙!`
        );
        return currentBeds.map((b, idx) =>
          idx === chosen.bedIndex && b ? { ...b, familyNagging: true } : b
        );
      }

      if (picked === 'yigal_inspect') {
        const insp: YigalInspectionState = {
          progress: 0,
          target: RARE_EVENT_CONFIG.yigalTargetStreak,
        };
        yigalInspectionRef.current = insp;
        setYigalInspection(insp);
        yigalIntroSecRef.current = 1.3;
        setYigalIntroActive(true);
        soundEngine.playRareEvent('yigal_inspect');
        hapticsEngine.vibratePositiveEvent();
        return null;
      }

      soundEngine.playRareEvent('burekas');
      hapticsEngine.vibratePositiveEvent();
      setBurekasHealTick((t) => t + 1);
      flashPortraitMood('happy', 1400);
      showMicroBubble('בורקסים!! 🥐', 'emerald');
      showEventBanner(
        'burekas',
        '🥐 בורקסים בתחנת האחיות!',
        `כל המיטות קיבלו +${RARE_EVENT_CONFIG.burekasStabilityHeal}% יציבות מרעננת!`
      );
      return currentBeds.map((b) =>
        b
          ? { ...b, stability: Math.min(100, b.stability + RARE_EVENT_CONFIG.burekasStabilityHeal) }
          : null
      );
    },
    [flashPortraitMood, showEventBanner, showMicroBubble]
  );

  // Main 60fps Endless ER Simulation Loop
  useEffect(() => {
    if (screen !== 'playing') return;

    let rafId = 0;
    let lastTs = performance.now();

    const step = (ts: number) => {
      const dt = Math.min(0.08, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;

      const fullyPaused =
        shopPhaseRef.current !== 'none' ||
        userPausedRef.current ||
        bossFlashPharmRef.current !== null;

      if (!fullyPaused) {
        const currBeds = bedsRef.current;
        const cfg = getWaveConfigByWave(waveNumberRef.current, difficultyRef.current);

        // 1. Always advance ECG waveform time at real-time 25mm/s (even during Clinical Freeze!)
        for (let i = 0; i < currBeds.length; i++) {
          const pt = currBeds[i];
          if (!pt) continue;
          const prevT = ecgTimesRef.current.get(pt.uid) ?? 0;
          ecgTimesRef.current.set(pt.uid, prevT + dt);
        }

        // 2. Freeze drains during 1.3s Dr. Yigal entrance, post-shop grace, VF/VT shock, OR Clinical Freeze item!
        if (yigalIntroSecRef.current > 0) {
          const nextIntro = Math.max(0, yigalIntroSecRef.current - dt);
          yigalIntroSecRef.current = nextIntro;
          if (nextIntro === 0) setYigalIntroActive(false);
          rafId = requestAnimationFrame(step);
          return;
        }
        if (graceSecRef.current > 0) {
          const nextGrace = Math.max(0, graceSecRef.current - dt);
          graceSecRef.current = nextGrace;
          setGraceSec(nextGrace);
          rafId = requestAnimationFrame(step);
          return;
        }
        if (shockingSinusRef.current) {
          rafId = requestAnimationFrame(step);
          return;
        }
        if (clinicalFreezeSecRef.current > 0) {
          const nextCf = Math.max(0, clinicalFreezeSecRef.current - dt);
          clinicalFreezeSecRef.current = nextCf;
          setClinicalFreezeSec(nextCf);
          if (nextCf === 0) {
            // Start 20s anti-spam cooldown once Clinical Freeze finishes
            clinicalFreezeCdRef.current = 20;
            setClinicalFreezeCooldownSec(20);
          }
          rafId = requestAnimationFrame(step);
          return;
        }

        // Tick down Clinical Freeze cooldown & Close Doors buff
        if (clinicalFreezeCdRef.current > 0) {
          const nextCd = Math.max(0, clinicalFreezeCdRef.current - dt);
          clinicalFreezeCdRef.current = nextCd;
          setClinicalFreezeCooldownSec(nextCd);
        }
        if (doorsClosedSecRef.current > 0) {
          const nextDoors = Math.max(0, doorsClosedSecRef.current - dt);
          doorsClosedSecRef.current = nextDoors;
          setDoorsClosedSec(nextDoors);
        }

        // 3. Coffee slow-mo buff countdown
        let coffeeFactor = 1.0;
        if (activeCoffeeRef.current) {
          const rem = activeCoffeeRef.current.remainingSec - dt;
          if (rem <= 0) {
            activeCoffeeRef.current = null;
            setActiveCoffee(null);
          } else {
            coffeeFactor = activeCoffeeRef.current.drainFactor;
            const updatedBuff = { ...activeCoffeeRef.current, remainingSec: rem };
            activeCoffeeRef.current = updatedBuff;
            setActiveCoffee(updatedBuff);
          }
        }

        // 4. Excel x1.5 coin buff countdown
        if (activeExcelRef.current) {
          const rem = activeExcelRef.current.remainingSec - dt;
          if (rem <= 0) {
            activeExcelRef.current = null;
            setActiveExcel(null);
          } else {
            const updatedExcel = { ...activeExcelRef.current, remainingSec: rem };
            activeExcelRef.current = updatedExcel;
            setActiveExcel(updatedExcel);
          }
        }

        // 5. Periodically refresh fluctuating HR readout (AFib / Sinus Arrhythmia)
        hrSyncTimerRef.current += dt;
        const shouldRefreshHr = hrSyncTimerRef.current >= 1.5;
        if (shouldRefreshHr) hrSyncTimerRef.current = 0;

        // 6. Drain stability with Human Time-Floor Cap + Littmann Passive (-10%) + Background 55% factor
        const littmannFactor = ownedPassivesRef.current.passive_littmann ? 0.9 : 1.0;
        let changed = false;
        let anyCriticalBed = false;
        const crashedPatients: PatientInstance[] = [];

        const nextBeds = currBeds.map((pt) => {
          if (!pt) return null;
          const isFocused = activeBedRef.current === pt.bedIndex;
          const lockedOnThisBed = answerLockedRef.current && isFocused;
          const def = RHYTHMS[pt.rhythmId];
          const focusFactor = isFocused ? 1.0 : BACKGROUND_BED_DRAIN_FACTOR;
          const familyFactor = pt.familyNagging ? RARE_EVENT_CONFIG.familyDrainMult : 1.0;

          // Human time floor prevents impossible sub-7s SOS / sub-11.5s stable drains at Wave 10+!
          const boundedBaseDrain = getEffectiveDrainPerSec(pt.rhythmId, cfg.drainMultiplier);

          const drain = lockedOnThisBed
            ? 0
            : boundedBaseDrain *
              littmannFactor *
              pt.deteriorationMult *
              familyFactor *
              focusFactor *
              coffeeFactor *
              dt;

          const newStability = Math.max(0, pt.stability - drain);
          let newDisplayHr = pt.displayHr;
          if (shouldRefreshHr) {
            const stream = streamsRef.current.get(pt.uid);
            const tNow = ecgTimesRef.current.get(pt.uid) ?? 0;
            if (stream) newDisplayHr = stream.getInstantHr(tNow);
          }

          if (newStability <= 0) {
            crashedPatients.push(pt);
            changed = true;
            return null;
          }

          if (newStability < 25 || def.isCardiacArrest) {
            anyCriticalBed = true;
          }

          if (newStability !== pt.stability || newDisplayHr !== pt.displayHr) {
            changed = true;
            return { ...pt, stability: newStability, displayHr: newDisplayHr };
          }
          return pt;
        });

        if (anyCriticalBed) {
          soundEngine.playCriticalAlarm(false);
        }

        // Process crashes
        let finalBeds = nextBeds;
        if (crashedPatients.length > 0) {
          let newHearts = heartsRef.current;
          for (const crashed of crashedPatients) {
            newHearts -= 1;
            waveMistakesRef.current += 1;
            outcomesRef.current.push('🟥');
            mistakesRef.current.push({
              id: `crash-${Date.now()}-${Math.random()}`,
              wave: cfg.wave,
              correctRhythm: crashed.rhythmId,
              tappedRhythm: null,
              reason: 'crashed',
            });
            const crashRes = recordRhythmAttempt(crashed.rhythmId, false);
            setPlayerProfile(crashRes.profile);
            const def = RHYTHMS[crashed.rhythmId];
            showToast(
              `💔 מיטה ${crashed.bedIndex + 1} קרסה! המקצב היה: ${def.hebrewName} (${def.englishName})`,
              'error',
              3600
            );

            // Clean up stream UNLESS Electrical Storm recovers on remaining hearts
            if (activeBossRef.current?.type === 'storm' && newHearts > 0) {
              // Recover Storm Super-Bed to 75% so player can finish the boss!
              const recovered: PatientInstance = {
                ...crashed,
                stability: 75,
                wrongAttempts: 0,
                deteriorationMult: 1.0,
              };
              finalBeds = finalBeds.map((b, idx) => (idx === crashed.bedIndex ? recovered : b));
            } else {
              streamsRef.current.delete(crashed.uid);
              ecgTimesRef.current.delete(crashed.uid);
            }
          }

          if (yigalInspectionRef.current) {
            yigalInspectionRef.current = null;
            setYigalInspection(null);
          }

          heartsRef.current = Math.max(0, newHearts);
          setHearts(heartsRef.current);
          comboRef.current = 0;
          setComboStreak(0);
          soundEngine.playError(true);
          hapticsEngine.vibrateError(true);
          flashPortraitMood('oops', 1000);
          setShakeTick((t) => t + 1);

          if (heartsRef.current <= 0) {
            bedsRef.current = finalBeds;
            setBeds(finalBeds);
            triggerGameOver();
            return;
          }

          // Boss crash progression checks (MCI & Yigal Rounds never soft-lock!)
          if (activeBossRef.current?.type === 'mci') {
            let nextStep = activeBossRef.current.step + crashedPatients.length;
            if (mciBackupQueueRef.current.length > 0 && doorsClosedSecRef.current <= 0) {
              for (let i = 0; i < 4 && mciBackupQueueRef.current.length > 0; i++) {
                if (!finalBeds[i]) {
                  const nextR = mciBackupQueueRef.current.shift()!;
                  finalBeds = finalBeds.map((b, idx) =>
                    idx === i ? createPatientForBed(i, nextR, { isBossPatient: true }) : b
                  );
                }
              }
            }
            const updatedBoss = {
              ...activeBossRef.current,
              step: nextStep,
              mciRemainingSpawns: mciBackupQueueRef.current.length,
            };
            activeBossRef.current = updatedBoss;
            setActiveBoss(updatedBoss);
            if (!finalBeds.some(Boolean) && mciBackupQueueRef.current.length === 0) {
              completeBossVictory(0);
              return;
            }
          } else if (activeBossRef.current?.type === 'yigal_rounds') {
            if (!finalBeds.some(Boolean)) {
              if (yigalBossQueueRef.current.length > 0) {
                const nextR = yigalBossQueueRef.current.shift()!;
                const nextPt = createPatientForBed(0, nextR, { isBossPatient: true });
                finalBeds = [nextPt, null, null, null];
                activeBedRef.current = 0;
                setActiveBedIndex(0);
              } else {
                if (bossDiagnosedCountRef.current > 0) {
                  completeBossVictory(0);
                } else {
                  endBossWithoutVictory();
                }
                return;
              }
            }
          }

          if (activeBedRef.current !== null && finalBeds[activeBedRef.current] === null) {
            const fallback = findNextUrgentBed(finalBeds);
            activeBedRef.current = fallback;
            setActiveBedIndex(fallback);
            applyAutoSwitchGuard(fallback);
          }
        }

        // 7. Spawn new patients (normal waves ONLY; respects "סוגרים דלתות" 15s lockdown!)
        const isNormalWave = activeBossRef.current === null;
        if (isNormalWave && doorsClosedSecRef.current <= 0) {
          const occupiedCount = finalBeds.slice(0, cfg.maxBeds).filter(Boolean).length;
          if (occupiedCount < cfg.maxBeds) {
            nextSpawnTimerRef.current -= dt;
            if (nextSpawnTimerRef.current <= 0) {
              finalBeds = spawnPatientIntoEmptyBed(finalBeds, cfg.maxBeds, true);
              nextSpawnTimerRef.current = cfg.spawnIntervalMs / 1000;
              changed = true;
            }
          } else {
            nextSpawnTimerRef.current = Math.min(nextSpawnTimerRef.current, 1.6);
          }
        } else if (activeBossRef.current?.type === 'mci' && doorsClosedSecRef.current <= 0 && mciBackupQueueRef.current.length > 0) {
          // Spawn MCI backup once doors unlock
          let spawnedAny = false;
          for (let i = 0; i < 4 && mciBackupQueueRef.current.length > 0; i++) {
            if (!finalBeds[i]) {
              const nextR = mciBackupQueueRef.current.shift()!;
              finalBeds = finalBeds.map((b, idx) =>
                idx === i ? createPatientForBed(i, nextR, { isBossPatient: true }) : b
              );
              changed = true;
              spawnedAny = true;
            }
          }
          if (spawnedAny && activeBossRef.current) {
            const updatedMci: ActiveBossState = {
              ...activeBossRef.current,
              mciRemainingSpawns: mciBackupQueueRef.current.length,
            };
            activeBossRef.current = updatedMci;
            setActiveBoss(updatedMci);
            if (activeBedRef.current === null) {
              const nextUrgent = findNextUrgentBed(finalBeds);
              activeBedRef.current = nextUrgent;
              setActiveBedIndex(nextUrgent);
              applyAutoSwitchGuard(nextUrgent);
            }
          }
        }

        // 8. Rare ER Events timer (faster cadence in Waves 5+ for escalating clinical pressure!)
        if (isNormalWave && clearedRef.current >= RARE_EVENT_CONFIG.minPatientsCleared) {
          eventCooldownRef.current -= dt;
          if (eventCooldownRef.current <= 0) {
            const mutatedBeds = maybeTriggerRareEvent(finalBeds);
            if (mutatedBeds) {
              finalBeds = mutatedBeds;
              changed = true;
            }
            const tight = waveNumberRef.current >= 5;
            eventCooldownRef.current = randomInt(
              tight ? 18 : RARE_EVENT_CONFIG.minCooldownSec,
              tight ? 26 : RARE_EVENT_CONFIG.maxCooldownSec
            );
          }
        }

        if (changed) {
          bedsRef.current = finalBeds;
          setBeds(finalBeds);
        }
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [
    screen,
    showToast,
    spawnPatientIntoEmptyBed,
    triggerGameOver,
    applyAutoSwitchGuard,
    maybeTriggerRareEvent,
    createPatientForBed,
    completeBossVictory,
    endBossWithoutVictory,
  ]);

  const handleRWaveTrigger = useCallback((spo2: number) => {
    setHeartPulseTick((t) => t + 1);
    soundEngine.playQrsBeep(spo2);
  }, []);

  const handleTogglePause = useCallback(() => {
    if (shopPhaseRef.current !== 'none' || bossFlashPharmRef.current !== null) return;
    setUserPaused((p) => {
      const next = !p;
      userPausedRef.current = next;
      if (next) soundEngine.setFlatlineActive(false);
      return next;
    });
  }, []);

  const handleSelectBed = useCallback((bedIndex: number) => {
    if (
      shopPhaseRef.current !== 'none' ||
      userPausedRef.current ||
      answerLockedRef.current ||
      shockingSinusRef.current
    ) {
      return;
    }
    if (!bedsRef.current[bedIndex]) return;
    activeBedRef.current = bedIndex;
    setActiveBedIndex(bedIndex);
    setToast(null);
  }, []);

  /** Complete clearing an active patient (clean answer, 2nd-attempt recovery, or Yigal Joker) */
  const finishClearPatient = useCallback(
    (patient: PatientInstance, usedYigal: boolean, skipSuccessAudio = false) => {
      const def = RHYTHMS[patient.rhythmId];
      const hadPrevMistake = patient.wrongAttempts > 0;
      const isCleanFirstTry = !hadPrevMistake && !usedYigal;
      let nextCombo = comboRef.current;

      if (usedYigal) {
        nextCombo = comboRef.current;
      } else if (hadPrevMistake) {
        nextCombo = 0;
      } else {
        nextCombo = comboRef.current + 1;
      }

      const excelBoostApplied =
        isCleanFirstTry && activeExcelRef.current !== null && patient.stability > 50;

      const reward = computeDiagnosisReward({
        rhythmId: patient.rhythmId,
        stabilityPct: patient.stability,
        newComboStreak: nextCombo,
        hadPreviousMistake: hadPrevMistake,
        usedYigal,
        difficulty: difficultyRef.current,
        excelActive: activeExcelRef.current !== null,
        hokaActive: ownedPassivesRef.current.passive_hoka,
      });

      let bonusCoins = 0;
      let bonusNote: string | null = null;

      // 1. Family Nagging clean clear bonus (+15 coins + Iron Nerves medal)
      if (patient.familyNagging && isCleanFirstTry) {
        bonusCoins += RARE_EVENT_CONFIG.familyBonusCoins;
        bonusNote = `+${RARE_EVENT_CONFIG.familyBonusCoins} 🪙 סבלנות!`;
        const famRes = updatePlayerStats((s) => {
          s.familyCleanClears += 1;
        });
        setPlayerProfile(famRes.profile);
        announceNewMedals(famRes.newlyUnlockedMedals);
      }

      // 2. Yigal Inspection progress (3 clean consecutive answers = +40 coins)
      if (yigalInspectionRef.current && !hadPrevMistake) {
        const nextProg = yigalInspectionRef.current.progress + 1;
        if (nextProg >= yigalInspectionRef.current.target) {
          yigalInspectionRef.current = null;
          setYigalInspection(null);
          bonusCoins += RARE_EVENT_CONFIG.yigalBonusCoins;
          soundEngine.playCleanWaveFanfare();
          hapticsEngine.vibratePositiveEvent();
          const inspUnlock = updatePlayerStats((s) => {
            s.yigalInspectionsWon += 1;
          });
          setPlayerProfile(inspUnlock.profile);
          announceNewMedals(inspUnlock.newlyUnlockedMedals);
          if (inspUnlock.newlyUnlocked.length > 0) {
            announceUnlockedAchievements(inspUnlock.newlyUnlocked);
          } else {
            showToast(
              `👨‍⚕️ ד״ר יגאל: ״מרשים מאוד! הנה +${RARE_EVENT_CONFIG.yigalBonusCoins} 🪙 בונוס ביקורת!״`,
              'yigal',
              3200
            );
          }
        } else {
          const updatedInsp = { ...yigalInspectionRef.current, progress: nextProg };
          yigalInspectionRef.current = updatedInsp;
          setYigalInspection(updatedInsp);
        }
      }

      comboRef.current = nextCombo;
      setComboStreak(nextCombo);
      if (nextCombo > maxComboRef.current) {
        maxComboRef.current = nextCombo;
        setMaxCombo(nextCombo);
      }

      const recRes = recordRhythmAttempt(patient.rhythmId, true);
      const streakRes = updatePlayerStats((s) => {
        if (nextCombo > s.bestStreak) s.bestStreak = nextCombo;
      });
      setPlayerProfile(streakRes.profile);
      const unlockedHere = [...recRes.newlyUnlocked, ...streakRes.newlyUnlocked];
      if (unlockedHere.length > 0) announceUnlockedAchievements(unlockedHere);
      announceNewMedals([...recRes.newlyUnlockedMedals, ...streakRes.newlyUnlockedMedals]);

      scoreRef.current += reward.points;
      setScore(scoreRef.current);

      const newCleared = clearedRef.current + 1;
      clearedRef.current = newCleared;
      setPatientsCleared(newCleared);

      const totalCoinsGain = reward.coins + bonusCoins;
      setCoins((c) => c + totalCoinsGain);
      coinsEarnedRef.current += totalCoinsGain;
      setTotalCoinsEarned(coinsEarnedRef.current);

      outcomesRef.current.push(reward.emoji);

      if (!usedYigal && !skipSuccessAudio) {
        soundEngine.playSuccess(nextCombo, def.isCriticalReward && !hadPrevMistake);
        hapticsEngine.vibrateSuccess();
        if (!bonusNote) setToast(null);
      }
      setClearFlashTick((t) => t + 1);

      // Live Reaction Portrait: hyped on SOS rescue or high streak (x3+)
      if (!hadPrevMistake) {
        if (def.isCardiacArrest) {
          flashPortraitMood('hyped', 1500);
          if (!skipSuccessAudio) {
            showMicroBubble('הצלת חיים! ⚡', 'emerald');
          }
        } else if (getComboTier(nextCombo).multiplier >= 3) {
          flashPortraitMood('hyped', 1500);
        }
      }

      const rescueLabel = bonusNote
        ? bonusNote
        : excelBoostApplied
          ? 'XL×1.5🪙'
          : !usedYigal && !hadPrevMistake && def.isCriticalReward
            ? 'הצלת בזמן! ⚡'
            : reward.speedTag;
      const tagPart = rescueLabel ? ` | ${rescueLabel}` : '';
      spawnPopup(
        `+${reward.points} | +${totalCoinsGain} 🪙${tagPart}`,
        reward.isRecovery ? 'amber' : usedYigal || excelBoostApplied ? 'cyan' : 'emerald'
      );

      // Permanent Run Passive: Biphasic Defibrillator (+15% stability to all OTHER active beds on SOS save!)
      let workingBeds = bedsRef.current;
      if (def.isCardiacArrest && !hadPrevMistake && ownedPassivesRef.current.passive_defib) {
        const hasOthers = workingBeds.some((b, idx) => b !== null && idx !== patient.bedIndex);
        if (hasOthers) {
          workingBeds = workingBeds.map((b, idx) =>
            b && idx !== patient.bedIndex
              ? { ...b, stability: Math.min(100, b.stability + 15) }
              : b
          );
          setBurekasHealTick((t) => t + 1);
          showToast('⚡ דפיברילטור ביפאזי: +15% יציבות לכל שאר המיטות!', 'yigal', 2400);
        }
      }

      // ================= BOSS WAVE HANDLING =================
      const boss = activeBossRef.current;
      if (boss) {
        // 1. ELECTRICAL STORM BOSS: Morph the SAME Super-Bed through all 4 escalating rhythms!
        if (boss.type === 'storm') {
          streamsRef.current.delete(patient.uid);
          ecgTimesRef.current.delete(patient.uid);
          const remainingQueue = boss.stormQueue ?? [];
          if (remainingQueue.length > 0) {
            const nextRhythm = remainingQueue[0];
            const nextPhase = boss.step + 1;
            const morphedPt = createPatientForBed(0, nextRhythm, {
              isBossPatient: true,
              stormPhase: nextPhase,
              stormTotal: boss.totalSteps,
              initialStability: 90,
            });
            const nextBeds: (PatientInstance | null)[] = [morphedPt, null, null, null];
            bedsRef.current = nextBeds;
            setBeds(nextBeds);
            activeBedRef.current = 0;
            setActiveBedIndex(0);

            const nextBoss: ActiveBossState = {
              ...boss,
              step: nextPhase,
              stormQueue: remainingQueue.slice(1),
            };
            activeBossRef.current = nextBoss;
            setActiveBoss(nextBoss);
            if (RHYTHMS[nextRhythm].isCardiacArrest) {
              soundEngine.playCriticalAlarm(true);
              hapticsEngine.vibrateSosAlert();
            }
            showToast(`🌪️ סערה חשמלית! הקצב השתנה — שלב ${nextPhase}/${boss.totalSteps}!`, 'warning', 2200);
            applyAutoSwitchGuard(0);
            return;
          }

          completeBossVictory(0);
          return;
        }

        // 2. MCI BOSS (Mass Casualty Incident): Clear all urgent beds!
        if (boss.type === 'mci') {
          streamsRef.current.delete(patient.uid);
          ecgTimesRef.current.delete(patient.uid);
          let nextBeds = workingBeds.map((b, idx) => (idx === patient.bedIndex ? null : b));

          if (mciBackupQueueRef.current.length > 0 && doorsClosedSecRef.current <= 0) {
            const nextR = mciBackupQueueRef.current.shift()!;
            nextBeds = nextBeds.map((b, idx) =>
              idx === patient.bedIndex ? createPatientForBed(idx, nextR, { isBossPatient: true }) : b
            );
          }

          bedsRef.current = nextBeds;
          setBeds(nextBeds);

          const nextStep = boss.step + 1;
          const nextBoss: ActiveBossState = {
            ...boss,
            step: nextStep,
            mciRemainingSpawns: mciBackupQueueRef.current.length,
          };
          activeBossRef.current = nextBoss;
          setActiveBoss(nextBoss);

          if (!nextBeds.some(Boolean) && mciBackupQueueRef.current.length === 0) {
            completeBossVictory(0);
            return;
          }

          const nextUrgent = findNextUrgentBed(nextBeds);
          activeBedRef.current = nextUrgent;
          setActiveBedIndex(nextUrgent);
          applyAutoSwitchGuard(nextUrgent);
          return;
        }

        // 3. DR. YIGAL MORNING ROUNDS BOSS: 2 ECGs -> Flash Pharmacology Quiz!
        if (boss.type === 'yigal_rounds') {
          bossDiagnosedCountRef.current += 1;
          streamsRef.current.delete(patient.uid);
          ecgTimesRef.current.delete(patient.uid);
          const nextStep = boss.step + 1;

          if (yigalBossQueueRef.current.length > 0) {
            const nextR = yigalBossQueueRef.current.shift()!;
            const nextPt = createPatientForBed(0, nextR, { isBossPatient: true });
            const nextBeds: (PatientInstance | null)[] = [nextPt, null, null, null];
            bedsRef.current = nextBeds;
            setBeds(nextBeds);
            activeBedRef.current = 0;
            setActiveBedIndex(0);
            const nextBoss: ActiveBossState = { ...boss, step: nextStep };
            activeBossRef.current = nextBoss;
            setActiveBoss(nextBoss);
            applyAutoSwitchGuard(0);
            return;
          }

          // Final Boss ECG cleared -> Pop Dr. Yigal's Flash Pharmacology Question!
          const empty: (PatientInstance | null)[] = [null, null, null, null];
          bedsRef.current = empty;
          setBeds(empty);
          activeBedRef.current = null;
          setActiveBedIndex(null);
          const flashQ = pickBossFlashPharmQuestion(patient.rhythmId);
          const payload = { question: flashQ, rhythmLabel: def.hebrewName };
          bossFlashPharmRef.current = payload;
          setBossFlashPharm(payload);
          return;
        }
      }

      // ================= NORMAL WAVE HANDLING =================
      streamsRef.current.delete(patient.uid);
      ecgTimesRef.current.delete(patient.uid);

      const nextBeds = workingBeds.map((b, idx) => (idx === patient.bedIndex ? null : b));
      bedsRef.current = nextBeds;
      setBeds(nextBeds);

      const nextWaveClears = waveClearsRef.current + 1;
      waveClearsRef.current = nextWaveClears;
      setWaveClears(nextWaveClears);

      const currCfg = getWaveConfigByWave(waveNumberRef.current, difficultyRef.current);
      const finishedWave = nextWaveClears >= currCfg.targetPatients;

      if (!usedYigal && !hadPrevMistake && !finishedWave && bonusCoins === 0) {
        if (nextCombo === 5) {
          showToast('🔥 אש עליך! תפסת קצב של משמרת לילה!', 'info', 2200);
        } else if (nextCombo === 8) {
          showToast('💪 אחראית המשמרת רגועה סוף סוף!', 'yigal', 2400);
        } else if (nextCombo === 12) {
          showToast('👑 יגאל מהנהן מרחוק בהערכה — מלך האק״ג אמיתי!', 'yigal', 2600);
        }
      }

      const nextUrgent = findNextUrgentBed(nextBeds);
      activeBedRef.current = nextUrgent;
      setActiveBedIndex(nextUrgent);

      if (nextUrgent === null) {
        nextSpawnTimerRef.current = 0.65;
      } else if (!finishedWave) {
        applyAutoSwitchGuard(nextUrgent);
      }

      if (finishedWave) {
        const cleanWaveAwarded = waveMistakesRef.current === 0;
        openWaveIntermission(waveNumberRef.current, cleanWaveAwarded, null);
      }
    },
    [
      spawnPopup,
      showToast,
      applyAutoSwitchGuard,
      announceUnlockedAchievements,
      announceNewMedals,
      createPatientForBed,
      completeBossVictory,
      openWaveIntermission,
      flashPortraitMood,
      showMicroBubble,
    ]
  );

  const handleSelectAnswer = useCallback(
    (selectedRhythm: RhythmId) => {
      if (
        shopPhaseRef.current !== 'none' ||
        userPausedRef.current ||
        bossFlashPharmRef.current !== null ||
        answerLockedRef.current ||
        shockingSinusRef.current ||
        activeBedRef.current === null
      ) {
        return;
      }
      const patient = bedsRef.current[activeBedRef.current];
      if (!patient) return;
      if (
        patient.eliminatedOptions.includes(selectedRhythm) ||
        patient.wrongTappedOptions.includes(selectedRhythm)
      ) {
        return;
      }

      // 1. CORRECT DIAGNOSIS
      if (selectedRhythm === patient.rhythmId) {
        if (patient.rhythmId === 'VF' || patient.rhythmId === 'VT') {
          shockingSinusRef.current = true;
          setShockingSinus(true);
          answerLockedRef.current = true;
          setAnswerLocked(true);
          setHighlightedCorrectId(patient.rhythmId);
          soundEngine.playDefibShock();
          hapticsEngine.vibrateDefibShock();
          flashPortraitMood('hyped', 1500);
          showMicroBubble(
            patient.rhythmId === 'VT' ? 'היפוך מסונכרן! ⚡' : 'דפיברילציה! ⚡',
            'gold'
          );

          const shockRes = updatePlayerStats((s) => {
            s.totalDefibShocks += 1;
          });
          setPlayerProfile(shockRes.profile);
          announceNewMedals(shockRes.newlyUnlockedMedals);
          if (shockRes.newlyUnlocked.length > 0) {
            announceUnlockedAchievements(shockRes.newlyUnlocked);
          }

          pendingTimeoutRef.current = window.setTimeout(() => {
            pendingTimeoutRef.current = null;
            shockingSinusRef.current = false;
            setShockingSinus(false);
            answerLockedRef.current = false;
            setAnswerLocked(false);
            setHighlightedCorrectId(null);
            finishClearPatient(patient, false, true);
          }, 750);
          return;
        }

        finishClearPatient(patient, false);
        return;
      }

      // 2. WRONG DIAGNOSIS
      // Check "גיבוי של אח בכיר" shield FIRST: absorbs mistake with ZERO deterioration & preserves combo!
      if (seniorBackupRef.current) {
        seniorBackupRef.current = false;
        setSeniorBackupActive(false);
        soundEngine.playShieldBlock();
        hapticsEngine.vibratePositiveEvent();

        const shieldedPatient: PatientInstance = {
          ...patient,
          wrongTappedOptions: [...patient.wrongTappedOptions, selectedRhythm],
        };
        const nextBeds = bedsRef.current.map((b, idx) =>
          idx === patient.bedIndex ? shieldedPatient : b
        );
        bedsRef.current = nextBeds;
        setBeds(nextBeds);

        spawnPopup('🛡️ גיבוי אח בכיר ספג את הטעות!', 'cyan');
        showToast('האח הבכיר תפס אותך בזמן — הרצף והיציבות נשמרו!', 'yigal', 2800);
        return;
      }

      const def = RHYTHMS[patient.rhythmId];
      const currentWave = waveNumberRef.current;

      waveMistakesRef.current += 1;
      comboRef.current = 0;
      setComboStreak(0);
      flashPortraitMood('oops', 1000);
      setShakeTick((t) => t + 1);

      if (yigalInspectionRef.current) {
        yigalInspectionRef.current = null;
        setYigalInspection(null);
      }

      mistakesRef.current.push({
        id: `err-${Date.now()}-${Math.random()}`,
        wave: currentWave,
        correctRhythm: patient.rhythmId,
        tappedRhythm: selectedRhythm,
        reason: 'wrong_answer',
      });
      const errProfile = recordRhythmAttempt(patient.rhythmId, false);
      setPlayerProfile(errProfile.profile);

      // FIRST WRONG ANSWER on this patient: NO heart loss -> sharp deterioration + non-spoiler hint
      if (patient.wrongAttempts === 0) {
        soundEngine.playError(false);
        hapticsEngine.vibrateError(false);

        const newStability =
          patient.stability > 24
            ? Math.max(16, patient.stability - 26)
            : Math.max(10, patient.stability - 8);

        const updatedPatient: PatientInstance = {
          ...patient,
          stability: newStability,
          deteriorationMult: 1.85,
          wrongAttempts: 1,
          wrongTappedOptions: [...patient.wrongTappedOptions, selectedRhythm],
        };

        const nextBeds = bedsRef.current.map((b, idx) =>
          idx === patient.bedIndex ? updatedPatient : b
        );
        bedsRef.current = nextBeds;
        setBeds(nextBeds);

        spawnPopup('⚠️ הידרדרות! נסה שוב (½ תגמול)', 'amber');
        showToast(def.hintOnFirstMistake, 'warning', 3800);
        return;
      }

      // SECOND WRONG ANSWER on the same patient: deduct 1 Heart + green reveal!
      soundEngine.playError(true);
      hapticsEngine.vibrateError(true);
      outcomesRef.current.push('🟥');

      const newHearts = Math.max(0, heartsRef.current - 1);
      heartsRef.current = newHearts;
      setHearts(newHearts);

      const markedPatient: PatientInstance = {
        ...patient,
        wrongAttempts: patient.wrongAttempts + 1,
        wrongTappedOptions: [...patient.wrongTappedOptions, selectedRhythm],
      };
      const markedBeds = bedsRef.current.map((b, idx) =>
        idx === patient.bedIndex ? markedPatient : b
      );
      bedsRef.current = markedBeds;
      setBeds(markedBeds);

      answerLockedRef.current = true;
      setAnswerLocked(true);
      setHighlightedCorrectId(patient.rhythmId);
      showToast(def.cueOnMistake, 'error', 3600);
      spawnPopup('💔 -1 לב', 'red');

      pendingTimeoutRef.current = window.setTimeout(() => {
        pendingTimeoutRef.current = null;
        answerLockedRef.current = false;
        setAnswerLocked(false);
        setHighlightedCorrectId(null);
        setToast(null);

        if (heartsRef.current <= 0) {
          triggerGameOver();
          return;
        }

        // Boss recovery on 2nd mistake so Storm / MCI / Yigal Rounds never soft-lock!
        const boss = activeBossRef.current;
        if (boss?.type === 'storm') {
          const recovered: PatientInstance = {
            ...patient,
            stability: 75,
            wrongAttempts: 0,
            deteriorationMult: 1.0,
            wrongTappedOptions: [],
          };
          const recBeds: (PatientInstance | null)[] = [recovered, null, null, null];
          bedsRef.current = recBeds;
          setBeds(recBeds);
          return;
        }

        streamsRef.current.delete(patient.uid);
        ecgTimesRef.current.delete(patient.uid);

        let clearedBeds = bedsRef.current.map((b, idx) => (idx === patient.bedIndex ? null : b));

        if (boss?.type === 'mci') {
          if (mciBackupQueueRef.current.length > 0 && doorsClosedSecRef.current <= 0) {
            const nextR = mciBackupQueueRef.current.shift()!;
            clearedBeds = clearedBeds.map((b, idx) =>
              idx === patient.bedIndex ? createPatientForBed(idx, nextR, { isBossPatient: true }) : b
            );
          }
          const nextBoss = {
            ...boss,
            step: boss.step + 1,
            mciRemainingSpawns: mciBackupQueueRef.current.length,
          };
          activeBossRef.current = nextBoss;
          setActiveBoss(nextBoss);
          bedsRef.current = clearedBeds;
          setBeds(clearedBeds);
          if (!clearedBeds.some(Boolean) && mciBackupQueueRef.current.length === 0) {
            completeBossVictory(0);
            return;
          }
        } else if (boss?.type === 'yigal_rounds') {
          if (yigalBossQueueRef.current.length > 0) {
            const nextR = yigalBossQueueRef.current.shift()!;
            clearedBeds = [createPatientForBed(0, nextR, { isBossPatient: true }), null, null, null];
            bedsRef.current = clearedBeds;
            setBeds(clearedBeds);
            activeBedRef.current = 0;
            setActiveBedIndex(0);
            return;
          }
          bedsRef.current = clearedBeds;
          setBeds(clearedBeds);
          if (bossDiagnosedCountRef.current > 0) {
            completeBossVictory(0);
          } else {
            endBossWithoutVictory();
          }
          return;
        } else {
          bedsRef.current = clearedBeds;
          setBeds(clearedBeds);
        }

        const nextUrgent = findNextUrgentBed(clearedBeds);
        activeBedRef.current = nextUrgent;
        setActiveBedIndex(nextUrgent);
        if (nextUrgent === null) {
          nextSpawnTimerRef.current = 0.65;
        } else {
          applyAutoSwitchGuard(nextUrgent);
        }
      }, 680);
    },
    [
      finishClearPatient,
      showToast,
      spawnPopup,
      triggerGameOver,
      applyAutoSwitchGuard,
      announceUnlockedAchievements,
      announceNewMedals,
      createPatientForBed,
      completeBossVictory,
      endBossWithoutVictory,
      flashPortraitMood,
      showMicroBubble,
    ]
  );

  // Desktop Keyboard Shortcuts (including Escape for anti-cheat Free Pause!)
  useEffect(() => {
    if (screen !== 'playing') return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && shopPhaseRef.current === 'none' && !bossFlashPharmRef.current) {
        e.preventDefault();
        handleTogglePause();
        return;
      }
      if (
        shopPhaseRef.current !== 'none' ||
        userPausedRef.current ||
        bossFlashPharmRef.current !== null ||
        shockingSinusRef.current
      ) {
        return;
      }
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (e.key >= '1' && e.key <= '4') {
        const idx = Number(e.key) - 1;
        const currBed = activeBedRef.current;
        if (currBed === null) return;
        const pt = bedsRef.current[currBed];
        if (!pt || !pt.options[idx]) return;
        e.preventDefault();
        handleSelectAnswer(pt.options[idx]);
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        setFreezeSignal((s) => s + 1);
        return;
      }

      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        const occupied = bedsRef.current
          .map((b, i) => (b ? i : -1))
          .filter((i) => i !== -1);
        if (occupied.length <= 1) return;
        e.preventDefault();
        const currPos = occupied.indexOf(activeBedRef.current ?? occupied[0]);
        const delta = e.key === 'ArrowLeft' ? 1 : -1;
        const nextIdx = occupied[(currPos + delta + occupied.length) % occupied.length];
        handleSelectBed(nextIdx);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, handleSelectAnswer, handleSelectBed, handleTogglePause]);

  // Pre-Shop Bonus Quiz Result Handler (Pure Bonus — ZERO penalty on mistake!)
  const handlePreShopBonusResult = (questionId: string, isCorrect: boolean) => {
    const res = recordBonusQuizAttempt(questionId, isCorrect, MIDTERM_BONUS_QUESTIONS.length);
    setPlayerProfile(res.profile);
    announceNewMedals(res.newlyUnlockedMedals);

    if (isCorrect) {
      setCoins((c) => c + PRE_SHOP_BONUS_COINS);
      coinsEarnedRef.current += PRE_SHOP_BONUS_COINS;
      setTotalCoinsEarned(coinsEarnedRef.current);
      soundEngine.playBonusCoin();
      hapticsEngine.vibrateSuccess();
    } else {
      soundEngine.playError(false);
    }
  };

  // Dr. Yigal Morning Rounds Boss Flash Pharmacology Completion
  const handleBossFlashPharmComplete = (isCorrect: boolean) => {
    bossFlashPharmRef.current = null;
    setBossFlashPharm(null);
    if (isCorrect) {
      soundEngine.playMedalJingle('gold');
      completeBossVictory(500); // Extra x2 boss score bonus!
    } else {
      completeBossVictory(0); // Zero heart loss — still completes boss!
    }
  };

  const handleBuyItem = (itemId: ShopItemId) => {
    const def = SHOP_ITEMS_BY_ID[itemId];
    if (!def) return;
    const price = getCurrentShopItemPrice(itemId, purchaseCounts);
    if (coins < price) return;

    if (def.kind === 'passive') {
      const pId = itemId as PassiveUpgradeId;
      if (ownedPassives[pId]) return;
      soundEngine.playShopBuy();
      hapticsEngine.vibrateCarouselSnap();
      setCoins((c) => c - price);
      const nextPassives = { ...ownedPassives, [pId]: true };
      ownedPassivesRef.current = nextPassives;
      setOwnedPassives(nextPassives);
      setPurchaseCounts((pc) => ({ ...pc, [itemId]: (pc[itemId] ?? 0) + 1 }));
      return;
    }

    const cId = itemId as ConsumableItemId;
    if (inventory[cId] >= def.maxOwned) return;

    soundEngine.playShopBuy();
    hapticsEngine.vibrateSuccess();
    setCoins((c) => c - price);
    setInventory((inv) => ({ ...inv, [cId]: inv[cId] + 1 }));
    setPurchaseCounts((pc) => ({ ...pc, [itemId]: (pc[itemId] ?? 0) + 1 }));
  };

  const handleContinueFromShop = () => {
    shopPhaseRef.current = 'none';
    setShopPhase('none');
    setPreShopQuestion(null);

    // If next wave is a Boss Wave (3, 6, 9...), launch the announced Boss immediately!
    if (isBossWave(waveNumberRef.current) && upcomingBossRef.current) {
      launchBossWave(upcomingBossRef.current, waveNumberRef.current);
      return;
    }

    const cfg = getWaveConfigByWave(waveNumberRef.current, difficultyRef.current);
    const hasAny = bedsRef.current.some(Boolean);
    if (!hasAny) {
      const seeded = spawnPatientIntoEmptyBed(bedsRef.current, cfg.maxBeds, true);
      bedsRef.current = seeded;
      setBeds(seeded);
      nextSpawnTimerRef.current = cfg.spawnIntervalMs / 1000;
    }

    graceSecRef.current = 1.0;
    setGraceSec(1.0);
  };

  const handleUsePowerUp = (itemId: ShopItemId) => {
    if (shopPhase !== 'none' || userPaused || answerLocked || shockingSinus) return;
    const itemDef = SHOP_ITEMS_BY_ID[itemId];
    if (!itemDef || itemDef.kind !== 'consumable') return;
    const cId = itemId as ConsumableItemId;
    if (inventory[cId] <= 0) return;

    if (cId === 'pocket_note') {
      if (activeBedIndex === null) return;
      const patient = bedsRef.current[activeBedIndex];
      if (!patient || patient.usedPocketNote) return;
      const updated = { ...patient, usedPocketNote: true };
      const nextBeds = bedsRef.current.map((b, idx) => (idx === patient.bedIndex ? updated : b));
      bedsRef.current = nextBeds;
      setBeds(nextBeds);
      setInventory((inv) => ({ ...inv, pocket_note: inv.pocket_note - 1 }));
      soundEngine.playFiftyFifty();
      hapticsEngine.vibrateSuccess();
      showToast(itemDef.toastText, 'info', 2500);
      return;
    }

    if (cId === 'senior_backup') {
      if (seniorBackupRef.current) return;
      seniorBackupRef.current = true;
      setSeniorBackupActive(true);
      setInventory((inv) => ({ ...inv, senior_backup: inv.senior_backup - 1 }));
      soundEngine.playShieldBlock();
      hapticsEngine.vibratePositiveEvent();
      showToast(itemDef.toastText, 'yigal', 2600);
      return;
    }

    if (cId === 'clinical_freeze') {
      if (clinicalFreezeSecRef.current > 0 || clinicalFreezeCdRef.current > 0) return;
      clinicalFreezeSecRef.current = 7.0;
      setClinicalFreezeSec(7.0);
      setInventory((inv) => ({ ...inv, clinical_freeze: inv.clinical_freeze - 1 }));
      soundEngine.playClinicalFreeze();
      hapticsEngine.vibratePositiveEvent();
      showToast(itemDef.toastText, 'info', 2600);
      return;
    }

    if (cId === 'close_doors') {
      if (doorsClosedSecRef.current > 0) return;
      doorsClosedSecRef.current = 15.0;
      setDoorsClosedSec(15.0);
      setInventory((inv) => ({ ...inv, close_doors: inv.close_doors - 1 }));
      soundEngine.playFiftyFifty();
      hapticsEngine.vibratePositiveEvent();
      showToast(itemDef.toastText, 'warning', 2600);
      return;
    }

    if (cId === 'coffee_b10' || cId === 'coffee_b5') {
      if (activeCoffeeRef.current !== null) return;
      const isB5 = cId === 'coffee_b5';
      const buff: ActiveCoffeeBuff = {
        type: cId,
        label: isB5 ? 'בניין 5' : 'בניין 10',
        drainFactor: isB5 ? 0.4 : 0.6,
        remainingSec: isB5 ? 13 : 9,
        totalSec: isB5 ? 13 : 9,
      };
      activeCoffeeRef.current = buff;
      setActiveCoffee(buff);
      setInventory((inv) => ({ ...inv, [cId]: inv[cId] - 1 }));
      soundEngine.playCoffeeSlowMo();
      hapticsEngine.vibratePositiveEvent();
      if (activeExcelRef.current !== null) {
        const comboUnlock = updatePlayerStats((s) => {
          s.usedCoffeeWithExcel = true;
        });
        setPlayerProfile(comboUnlock.profile);
        if (comboUnlock.newlyUnlocked.length > 0) {
          announceUnlockedAchievements(comboUnlock.newlyUnlocked);
          return;
        }
      }
      showToast(itemDef.toastText, 'coffee', 2800);
      return;
    }

    if (cId === 'excel') {
      if (activeExcelRef.current !== null) return;
      const buff: ActiveExcelBuff = {
        remainingSec: 12,
        totalSec: 12,
        coinMultiplier: 1.5,
      };
      activeExcelRef.current = buff;
      setActiveExcel(buff);
      setInventory((inv) => ({ ...inv, excel: inv.excel - 1 }));
      soundEngine.playExcelBoost();
      hapticsEngine.vibratePositiveEvent();
      if (activeCoffeeRef.current !== null) {
        const comboUnlock = updatePlayerStats((s) => {
          s.usedCoffeeWithExcel = true;
        });
        setPlayerProfile(comboUnlock.profile);
        if (comboUnlock.newlyUnlocked.length > 0) {
          announceUnlockedAchievements(comboUnlock.newlyUnlocked);
          return;
        }
      }
      showToast(itemDef.toastText, 'info', 2800);
      return;
    }

    if (cId === 'shift_nurse') {
      if (activeBedIndex === null) return;
      const patient = bedsRef.current[activeBedIndex];
      if (!patient || patient.usedFiftyFifty) return;

      const remainingWrong = patient.options.filter(
        (id) =>
          id !== patient.rhythmId &&
          !patient.eliminatedOptions.includes(id) &&
          !patient.wrongTappedOptions.includes(id)
      );
      if (remainingWrong.length <= 1) return;

      const countToRemove = Math.min(2, remainingWrong.length - 1);
      const toEliminate = shuffleArray(remainingWrong).slice(0, countToRemove);

      const updated: PatientInstance = {
        ...patient,
        usedFiftyFifty: true,
        eliminatedOptions: [...patient.eliminatedOptions, ...toEliminate],
      };

      const nextBeds = bedsRef.current.map((b, idx) => (idx === patient.bedIndex ? updated : b));
      bedsRef.current = nextBeds;
      setBeds(nextBeds);
      setInventory((inv) => ({ ...inv, shift_nurse: inv.shift_nurse - 1 }));
      soundEngine.playFiftyFifty();
      hapticsEngine.vibrateSuccess();
      showToast(itemDef.toastText, 'info', 2600);
      return;
    }

    if (cId === 'yigal') {
      if (activeBedIndex === null) return;
      const patient = bedsRef.current[activeBedIndex];
      if (!patient) return;

      setInventory((inv) => ({ ...inv, yigal: inv.yigal - 1 }));
      soundEngine.playYigalHeroic();
      hapticsEngine.vibratePositiveEvent();
      showToast(itemDef.toastText, 'yigal', 2800);

      answerLockedRef.current = true;
      setAnswerLocked(true);
      setHighlightedCorrectId(patient.rhythmId);

      pendingTimeoutRef.current = window.setTimeout(() => {
        pendingTimeoutRef.current = null;
        answerLockedRef.current = false;
        setAnswerLocked(false);
        setHighlightedCorrectId(null);
        finishClearPatient(patient, true);
      }, 600);
    }
  };

  const hasDangerBed =
    screen === 'playing' &&
    !isIntermission &&
    !userPaused &&
    !shockingSinus &&
    clinicalFreezeSec <= 0 &&
    beds.some((b) => b !== null && (b.stability < 25 || RHYTHMS[b.rhythmId].isCardiacArrest));

  const hasStressedBed =
    screen === 'playing' &&
    !isIntermission &&
    !userPaused &&
    beds.some((b) => b !== null && (b.stability < 40 || RHYTHMS[b.rhythmId].isCardiacArrest));

  const hasSosBed =
    screen === 'playing' &&
    !isIntermission &&
    !userPaused &&
    beds.some((b) => b !== null && RHYTHMS[b.rhythmId].isCardiacArrest);

  const liveAvatarExpression: AvatarExpression =
    portraitFlashMood ?? (hasStressedBed ? 'stressed' : 'calm');

  const activeStream = activePatient ? (streamsRef.current.get(activePatient.uid) ?? null) : null;

  const canUseFiftyFifty = (() => {
    if (!activePatient || activePatient.usedFiftyFifty) return false;
    const activeWrong = activePatient.options.filter(
      (id) =>
        id !== activePatient.rhythmId &&
        !activePatient.eliminatedOptions.includes(id) &&
        !activePatient.wrongTappedOptions.includes(id)
    );
    return activeWrong.length >= 2;
  })();

  const canUsePocketNote = Boolean(activePatient && !activePatient.usedPocketNote);

  const hasPowerUpBar =
    activeCoffee !== null ||
    activeExcel !== null ||
    clinicalFreezeSec > 0 ||
    doorsClosedSec > 0 ||
    seniorBackupActive ||
    (Object.values(inventory) as number[]).some((n) => n > 0);

  const ownedPassiveList = PASSIVE_ITEM_IDS.filter((id) => ownedPassives[id]);

  const progressCurrent = activeBoss ? activeBoss.step : waveClears;
  const progressTarget = activeBoss ? activeBoss.totalSteps : waveConfig.targetPatients;
  const progressRemaining = Math.max(0, progressTarget - progressCurrent);

  const displayMaxBeds =
    activeBoss?.type === 'storm' || activeBoss?.type === 'yigal_rounds' ? 1 : waveConfig.maxBeds;

  const activePocketNoteCue =
    activePatient && activePatient.usedPocketNote ? POCKET_NOTE_CUES[activePatient.rhythmId] : null;

  const stormPhaseBadge =
    activeBoss?.type === 'storm'
      ? `🌪️ סערה חשמלית • שלב ${activeBoss.step}/${activeBoss.totalSteps}`
      : null;

  return (
    <div className="relative flex-1 min-h-0 w-full overflow-hidden flex flex-col bg-[#070b10] text-slate-100">
      {/* Pulsing Red Danger Vignette (<25% stability or SOS arrest present) */}
      {hasDangerBed && (
        <div className="pointer-events-none fixed inset-0 max-w-md mx-auto z-40 animate-vignette-danger" />
      )}

      {/* Clutch Mode ("לב אחרון"): subtle thin crimson edge frame without obstructing ECG */}
      {screen === 'playing' && !isIntermission && !userPaused && hearts === 1 && (
        <div className="pointer-events-none fixed inset-0 max-w-md mx-auto z-30 animate-clutch-frame" />
      )}

      {/* Golden/Amber Coffee Slow-Mo Border Glow */}
      {screen === 'playing' && !isIntermission && !userPaused && activeCoffee && (
        <div className="pointer-events-none fixed inset-0 max-w-md mx-auto z-40 animate-coffee-glow" />
      )}

      {screen === 'lobby' && (
        <InternalMedLobby
          profile={playerProfile}
          difficulty={difficulty}
          muted={muted}
          monitorTheme={monitorTheme}
          onSelectDifficulty={setDifficulty}
          onToggleMonitorTheme={handleToggleMonitorTheme}
          onToggleMute={handleToggleMute}
          onUnlockAudio={handleUnlockLobbyAudio}
          onOpenProfile={onOpenProfile}
          onOpenLeaderboard={() => {
            soundEngine.setHomeMusicActive(false);
            onOpenLeaderboard();
          }}
          onBackToHub={() => {
            soundEngine.setHomeMusicActive(false);
            onBackToHub();
          }}
          onStartShift={(chosen) => startNewShift(chosen)}
          onStartBlitz={() => {
            soundEngine.unlock();
            soundEngine.setHomeMusicActive(false);
            setScreen('blitz');
          }}
          onOpenPractice={() => {
            soundEngine.unlock();
            soundEngine.setHomeMusicActive(false);
            setScreen('practice');
          }}
          onOpenPharmacology={() => {
            soundEngine.unlock();
            soundEngine.setHomeMusicActive(false);
            setScreen('pharmacology');
          }}
          onOpenFlashcards={() => {
            soundEngine.unlock();
            soundEngine.setHomeMusicActive(false);
            setScreen('flashcards');
          }}
        />
      )}

      {screen === 'practice' && (
        <PracticeModeScreen
          monitorTheme={monitorTheme}
          muted={muted}
          onToggleMonitorTheme={handleToggleMonitorTheme}
          onToggleMute={handleToggleMute}
          onExit={() => setScreen('lobby')}
        />
      )}

      {screen === 'pharmacology' && (
        <PharmacologyModeScreen
          profile={playerProfile}
          muted={muted}
          onToggleMute={handleToggleMute}
          onProfileUpdated={setPlayerProfile}
          onExit={() => setScreen('lobby')}
        />
      )}

      {screen === 'blitz' && (
        <BlitzModeScreen
          monitorTheme={monitorTheme}
          muted={muted}
          playerProfile={playerProfile}
          onToggleMonitorTheme={handleToggleMonitorTheme}
          onToggleMute={handleToggleMute}
          onProfileUpdated={setPlayerProfile}
          onExit={() => setScreen('lobby')}
        />
      )}

      {screen === 'flashcards' && (
        <FlashcardsModeScreen
          monitorTheme={monitorTheme}
          muted={muted}
          onToggleMonitorTheme={handleToggleMonitorTheme}
          onExit={() => setScreen('lobby')}
        />
      )}

      {screen === 'playing' && (
        <div
          key={shakeTick > 0 ? `shake-${shakeTick}` : 'steady'}
          className={`flex-1 min-h-0 flex flex-col overflow-hidden ${
            shakeTick > 0 ? 'animate-er-shake' : ''
          }`}
        >
          {/* 1. Top Status Bar (with Live Reaction Portrait + Free Anti-Cheat Pause Button!) */}
          <TopStatusBar
            avatar={playerProfile.avatar}
            expression={liveAvatarExpression}
            coffeeActive={activeCoffee !== null && !isIntermission}
            excelActive={activeExcel !== null && !isIntermission}
            frostActive={clinicalFreezeSec > 0 && !isIntermission}
            sosActive={hasSosBed}
            littmannEquipped={ownedPassives.passive_littmann}
            microBubble={isIntermission || userPaused ? null : microBubble}
            wave={waveConfig.wave}
            isBossWave={activeBoss !== null}
            difficulty={difficulty}
            score={score}
            coins={coins}
            comboStreak={comboStreak}
            hearts={hearts}
            maxHearts={maxHearts}
            muted={muted}
            paused={userPaused}
            onToggleMute={handleToggleMute}
            onTogglePause={isIntermission ? undefined : handleTogglePause}
          />

          {/* 1b. Sleek Thin Progress Bar + Passive Build Strip + Yigal Inspection Tracker */}
          {!isIntermission && (
            <div className="shrink-0 px-2.5 py-0.5 bg-[#080d14] border-b border-slate-800/80 flex items-center justify-between gap-2">
              <div className="flex-1 flex items-center gap-2 min-w-0">
                <div className="flex-1 h-1.5 rounded-full bg-slate-800/90 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-[width] duration-300 ${
                      activeBoss
                        ? 'bg-gradient-to-l from-rose-500 to-amber-400'
                        : 'bg-gradient-to-l from-amber-400 to-emerald-400'
                    }`}
                    style={{
                      width: `${Math.min(100, (progressCurrent / Math.max(1, progressTarget)) * 100)}%`,
                    }}
                  />
                </div>
                <span className="text-[9.5px] font-bold text-slate-400 shrink-0">
                  {activeBoss
                    ? `${BOSS_DEFINITIONS[activeBoss.type].emoji} ${activeBoss.title} (${progressCurrent}/${progressTarget})`
                    : progressRemaining === 1
                      ? 'עוד מטופל 1 לחדר הצוות!'
                      : `עוד ${progressRemaining} לחדר הצוות`}
                </span>
              </div>

              {/* Owned Run Passives Mini Build Strip */}
              {ownedPassiveList.length > 0 && (
                <div className="flex items-center gap-1 shrink-0" title="שדרוגים קבועים פעילים במשמרת">
                  {ownedPassiveList.map((pid) => (
                    <div
                      key={pid}
                      title={SHOP_ITEMS_BY_ID[pid].title}
                      className="rounded-full ring-1 ring-amber-400/70"
                    >
                      <ItemIcon id={pid} size={17} />
                    </div>
                  ))}
                </div>
              )}

              {yigalInspection && (
                <span className="shrink-0 pl-1.5 pr-0.5 py-[1px] rounded-full bg-emerald-500/20 border border-emerald-400/70 text-emerald-200 text-[9.5px] font-black font-mono-num flex items-center gap-1">
                  <DrYigalAvatar
                    size={16}
                    mood={
                      yigalInspection.progress === 0
                        ? 'inspecting'
                        : yigalInspection.progress >= 2
                          ? 'impressed'
                          : 'confident'
                    }
                    showNameTag={false}
                  />
                  <span>
                    ביקורת: {yigalInspection.progress}/{yigalInspection.target}
                  </span>
                </span>
              )}
            </div>
          )}

          {/* 2. ER Queue Strip — ALWAYS visible even during Pre-Shop Quiz & Carousel Shop (frozen!) */}
          <ErQueueStrip
            maxBeds={displayMaxBeds}
            beds={beds}
            activeBedIndex={activeBedIndex}
            streamsRef={streamsRef}
            ecgTimesRef={ecgTimesRef}
            monitorTheme={monitorTheme}
            burekasHealTick={burekasHealTick}
            onSelectBed={handleSelectBed}
            frozenForShop={isIntermission || userPaused}
            gracePaused={
              graceSec > 0 || shockingSinus || yigalIntroActive || clinicalFreezeSec > 0
            }
          />

          {/* 3. Pre-Shop Bonus Quiz -> Carousel Shop -> OR Active Monitor + Answer Pad */}
          {shopPhase === 'bonus_quiz' && preShopQuestion ? (
            <PreShopBonusModal
              question={preShopQuestion}
              coins={coins}
              onAnswerResult={handlePreShopBonusResult}
              onProceedToShop={() => {
                shopPhaseRef.current = 'carousel';
                setShopPhase('carousel');
              }}
            />
          ) : shopPhase === 'carousel' ? (
            <ShiftShopModal
              avatar={playerProfile.avatar}
              waveCompleted={shopWaveMeta.completed}
              nextWave={shopWaveMeta.next}
              cleanWaveAwarded={shopWaveMeta.cleanWaveAwarded}
              bossDefeatedTitle={shopWaveMeta.bossDefeatedTitle}
              upcomingBoss={upcomingBoss}
              offerIds={shopOfferIds}
              coins={coins}
              inventory={inventory}
              ownedPassives={ownedPassives}
              purchaseCounts={purchaseCounts}
              onBuy={handleBuyItem}
              onContinue={handleContinueFromShop}
            />
          ) : (
            <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden">
              {/* Anti-Cheat Free Pause Floating Action Overlay (Monitor underneath is completely blurred & concealed!) */}
              {userPaused && (
                <div className="absolute inset-0 z-50 bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-5">
                  <div className="w-full max-w-[300px] rounded-3xl bg-[#0e1726] border border-amber-400/55 p-5 text-center shadow-2xl space-y-3 animate-medal-pop">
                    <h3 className="text-lg font-black text-white">⏸️ המשמרת בהפסקה</h3>
                    <p className="text-[11.5px] text-slate-300 leading-snug">
                      כל השעונים נעצרו והמוניטור מוסתר זמנית למניעת ספירת משבצות חינמית.
                    </p>
                    <button
                      type="button"
                      onClick={handleTogglePause}
                      className="w-full py-3 rounded-2xl bg-gradient-to-l from-emerald-500 to-green-400 text-slate-950 font-black text-sm flex items-center justify-center gap-1.5 shadow-lg active:scale-95"
                    >
                      <Play className="w-4 h-4 fill-slate-950" />
                      <span>המשך משמרת</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (pendingTimeoutRef.current !== null) {
                          window.clearTimeout(pendingTimeoutRef.current);
                          pendingTimeoutRef.current = null;
                        }
                        if (switchGuardTimerRef.current !== null) {
                          window.clearTimeout(switchGuardTimerRef.current);
                          switchGuardTimerRef.current = null;
                        }
                        answerLockedRef.current = false;
                        setAnswerLocked(false);
                        shockingSinusRef.current = false;
                        setShockingSinus(false);
                        setHighlightedCorrectId(null);
                        setUserPaused(false);
                        userPausedRef.current = false;
                        soundEngine.setFlatlineActive(false);
                        setScreen('lobby');
                      }}
                      className="w-full py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-300 font-bold text-xs flex items-center justify-center gap-1.5"
                    >
                      <Home className="w-3.5 h-3.5" />
                      <span>צא ללובי פנימית</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Dramatic Flashing Center Entrance Card for Dr. Yigal's Inspection (~1.3s frozen!) */}
              {yigalIntroActive && (
                <div className="pointer-events-none absolute inset-0 z-50 bg-slate-950/70 backdrop-blur-[2px] flex items-center justify-center p-4">
                  <div className="w-full max-w-[310px] rounded-3xl bg-gradient-to-b from-[#0e1f35] via-[#0b1526] to-[#080f1c] border-2 border-sky-400 px-4 py-4 flex flex-col items-center text-center animate-yigal-intro">
                    <span className="px-2.5 py-0.5 rounded-full bg-sky-500/20 border border-sky-400/60 text-sky-200 text-[10px] font-black tracking-wide mb-2">
                      📢 כריזה במיון • ביקורת פתע!
                    </span>
                    <DrYigalAvatar size={86} mood="inspecting" showNameTag />
                    <h3 className="text-[17px] font-black text-white mt-2 leading-tight">
                      ד״ר יגאל בא לביקורת!
                    </h3>
                    <p className="text-[12px] font-bold text-amber-300 mt-1 leading-snug">
                      3 תשובות נכונות רצופות בלי טעות = +{RARE_EVENT_CONFIG.yigalBonusCoins} 🪙 בונוס!
                    </p>
                    <span className="text-[10px] text-slate-400 mt-1">
                      (המיטות מוקפאות לרגע — בהצלחה!)
                    </span>
                  </div>
                </div>
              )}

              {/* Non-Blocking Glistening Medal Unlock Banner during active shift */}
              {medalBanner && !eventBanner && (
                <div
                  key={`${medalBanner.medalId}-${medalBanner.tier}`}
                  className="pointer-events-none absolute top-1.5 inset-x-3 z-50 rounded-xl border border-amber-400/80 bg-gradient-to-l from-amber-950/95 via-[#131d2f]/95 to-slate-950/95 px-2.5 py-1.5 shadow-2xl backdrop-blur-md flex items-center justify-center gap-2 animate-medal-pop"
                >
                  <MetallicMedal tier={medalBanner.tier} emoji={medalBanner.emoji} size={28} />
                  <div className="min-w-0 text-right">
                    <div className="text-[11px] font-black text-amber-200 leading-tight truncate">
                      נפתחה מדליית {TIER_LABELS_HE[medalBanner.tier]}! · {medalBanner.title}
                    </div>
                    <div className="text-[9.5px] font-bold text-slate-300 truncate">
                      {medalBanner.description}
                    </div>
                  </div>
                </div>
              )}

              {/* Rare ER Event / Boss Entrance Alert Banner */}
              {eventBanner && (
                <div
                  key={eventBanner.id}
                  className={`pointer-events-none absolute top-1.5 inset-x-3 z-50 rounded-xl border px-3 py-1.5 text-center shadow-2xl backdrop-blur-md ${
                    eventBanner.kind === 'burekas'
                      ? 'bg-emerald-950/95 border-emerald-400/80 text-emerald-100'
                      : eventBanner.kind === 'yigal_inspect'
                        ? 'bg-sky-950/95 border-sky-400/80 text-sky-100'
                        : 'bg-amber-950/95 border-amber-400/85 text-amber-100'
                  }`}
                >
                  <div className="text-[12px] font-black leading-tight">{eventBanner.title}</div>
                  <div className="text-[10.5px] font-semibold opacity-90 mt-0.5">
                    {eventBanner.subtitle}
                  </div>
                </div>
              )}

              {/* Post-shop / Boss 1.0s Re-orientation Grace Banner */}
              {graceSec > 0 && !userPaused && (
                <div className="pointer-events-none absolute top-[92px] left-1/2 -translate-x-1/2 z-40 px-3 py-1 rounded-full bg-emerald-950/95 border border-emerald-400/80 text-emerald-200 text-[11px] font-black shadow-lg">
                  {activeBoss ? `⚔️ מתכוננים לבוס... (${graceSec.toFixed(1)}s)` : `חוזרים למשמרת... (${graceSec.toFixed(1)}s)`}
                </div>
              )}

              {/* Floating Animated Score / Coin Popups */}
              {popups.map((p) => (
                <div
                  key={p.id}
                  className={`pointer-events-none absolute top-[44%] left-1/2 z-50 px-3 py-1 rounded-full font-extrabold text-[13px] whitespace-nowrap border shadow-xl animate-float-up ${
                    p.tone === 'emerald'
                      ? 'bg-emerald-950/95 border-emerald-400 text-emerald-200'
                      : p.tone === 'cyan'
                        ? 'bg-sky-950/95 border-sky-400 text-sky-200'
                        : p.tone === 'amber'
                          ? 'bg-amber-950/95 border-amber-400 text-amber-200'
                          : 'bg-rose-950/95 border-rose-500 text-rose-200'
                  }`}
                >
                  {p.text}
                </div>
              ))}

              {/* Clinical Cue / Item Toast */}
              {toast && (
                <div
                  key={toast.id}
                  className={`pointer-events-none absolute ${
                    hasPowerUpBar ? 'bottom-[192px]' : 'bottom-[150px]'
                  } inset-x-3 z-50 px-3 py-2 rounded-xl border text-[11.5px] leading-snug font-bold text-center shadow-2xl backdrop-blur-md ${
                    toast.tone === 'error'
                      ? 'bg-rose-950/95 border-rose-500/80 text-rose-100'
                      : toast.tone === 'warning'
                        ? 'bg-amber-950/95 border-amber-500/80 text-amber-100'
                        : toast.tone === 'coffee'
                          ? 'bg-amber-950/95 border-amber-400/80 text-amber-100'
                          : toast.tone === 'yigal'
                            ? 'bg-emerald-950/95 border-emerald-400/85 text-emerald-100'
                            : 'bg-sky-950/95 border-sky-400/80 text-sky-100'
                  }`}
                >
                  {toast.text}
                </div>
              )}

              {/* Patient Symptom Dialogue Strip + Vitals */}
              <SymptomStrip patient={activePatient} heartPulseTick={heartPulseTick} />

              {/* Main 60fps ECG Monitor (Anti-Cheat Pause Blur + Clinical Freeze + Pocket Note + Caliper) */}
              <MainEcgMonitor
                patient={activePatient}
                stream={activeStream}
                ecgTimesRef={ecgTimesRef}
                paused={isIntermission || userPaused || bossFlashPharm !== null}
                blurForPause={userPaused}
                pocketNoteCue={activePocketNoteCue}
                clinicalFreezeSec={clinicalFreezeSec}
                stormPhaseBadge={stormPhaseBadge}
                monitorTheme={monitorTheme}
                onToggleMonitorTheme={handleToggleMonitorTheme}
                onRWaveTrigger={handleRWaveTrigger}
                clearFlashTick={clearFlashTick}
                freezeSignal={freezeSignal}
                switchedBedNotice={switchedBedNotice}
                shockingSinus={shockingSinus}
              />

              {/* Owned Consumables Power-Up Bar (Custom SVG Icons + Active Timers & Cooldowns) */}
              <PowerUpBar
                inventory={inventory}
                activeCoffee={activeCoffee}
                activeExcel={activeExcel}
                clinicalFreezeSec={clinicalFreezeSec}
                clinicalFreezeCooldownSec={clinicalFreezeCooldownSec}
                doorsClosedSec={doorsClosedSec}
                seniorBackupActive={seniorBackupActive}
                canUseFiftyFifty={canUseFiftyFifty}
                canUsePocketNote={canUsePocketNote}
                hasActivePatient={activePatient !== null}
                locked={answerLocked || shockingSinus || userPaused}
                onUseItem={handleUsePowerUp}
              />

              {/* 2x2 Tactile Answer Pad */}
              <AnswerPad
                patient={activePatient}
                highlightedCorrectId={highlightedCorrectId}
                locked={answerLocked || shockingSinus || userPaused}
                onSelectAnswer={handleSelectAnswer}
              />
            </div>
          )}

          {/* Dr. Yigal Morning Rounds Boss Flash Pharmacology Modal */}
          {bossFlashPharm && (
            <BossFlashPharmModal
              question={bossFlashPharm.question}
              rhythmLabel={bossFlashPharm.rhythmLabel}
              onComplete={handleBossFlashPharmComplete}
            />
          )}
        </div>
      )}

      {screen === 'gameover' && runSummary && (
        <EndOfRunScreen
          summary={runSummary}
          monitorTheme={monitorTheme}
          playerProfile={playerProfile}
          leaderboardRefreshKey={leaderboardRefreshKey}
          onPlayAgain={() => startNewShift(difficulty)}
          onOpenPodium={onOpenLeaderboard}
          onGoHome={() => setScreen('lobby')}
        />
      )}
    </div>
  );
}

export default CardiologyModule;
