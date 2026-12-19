import { Suspense, useCallback, useState } from 'react';
import { GoldenStethoscopeLogo } from './core/components/GoldenStethoscopeLogo';
import { HubHomeScreen, HubTheme } from './core/components/HubHomeScreen';
import { LeaderboardScreen } from './core/components/LeaderboardScreen';
import { OnboardingModal } from './core/components/OnboardingModal';
import { ProfileTab, StaffBadgeModal } from './core/components/StaffBadgeModal';
import { COURSE_BY_ID } from './core/data/courses';
import { hapticsEngine } from './core/engine/haptics';
import { soundEngine } from './core/engine/sound';
import {
  loadPlayerProfile,
  purchaseCosmeticItem,
  recordLastVisited,
  savePlayerProfile,
} from './core/services/playerProfile';
import type {
  AchYakarProfile,
  AvatarConfig,
  ChallengeInfo,
  CourseId,
  MonitorTheme,
  RhythmId,
} from './core/types/platform';
import { LazyInternalMed1, LazyPharmacology1, isCourseImplemented } from './courses/registry';

const THEME_STORAGE_KEY = 'ach_yakar_theme_v1';

const RHYTHM_HEBREW_NAMES: Record<RhythmId, string> = {
  NSR: 'קצב סינוס תקין (NSR)',
  SINUS_TACHY: 'סינוס טכיקרדיה',
  SINUS_BRADY: 'סינוס ברדיקרדיה',
  SINUS_ARRHYTHMIA: 'סינוס אריתמיה',
  SINUS_ARREST: 'דום סינוס',
  APB: 'פעימה עלייתית מוקדמת (APB)',
  PVC: 'פעימה חדרית מוקדמת (PVC)',
  AFIB: 'פרפור פרוזדורים (AFib)',
  AFLUTTER: 'רפרוף פרוזדורים (AFlutter)',
  SVT: 'טכיקרדיה על-חדרית (SVT)',
  AV_BLOCK_1: 'חסם AV דרגה 1',
  MOBITZ_1: 'מוביץ 1 (ונקבך)',
  MOBITZ_2: 'מוביץ 2',
  AV_BLOCK_3: 'חסם AV מלא (דרגה 3)',
  VT: 'טכיקרדיה חדרית (VT)',
  VF: 'פרפור חדרים (VF)',
  ASYSTOLE: 'אסיסטולה',
};

type RootView = 'hub' | 'course' | 'leaderboard';

function readSavedHubTheme(): HubTheme {
  try {
    const val = localStorage.getItem(THEME_STORAGE_KEY);
    if (val === 'pink' || val === 'light' || val === 'dark') return val;
    return 'dark';
  } catch {
    return 'dark';
  }
}

function parseIncomingChallenge(): ChallengeInfo | null {
  if (typeof window === 'undefined') return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const targetRaw = Number(params.get('target'));
    if (!Number.isFinite(targetRaw) || targetRaw <= 0) return null;
    const challengerRaw = params.get('challenger')?.trim().slice(0, 20);
    const courseRaw = params.get('course')?.trim();
    const validCourses: CourseId[] = [
      'internal_med_1',
      'pharmacology_1',
      'surgical_1',
      'pediatrics_1',
      'geriatrics',
      'clinical_principles',
    ];
    const courseId =
      courseRaw && validCourses.includes(courseRaw as CourseId)
        ? (courseRaw as CourseId)
        : undefined;
    return {
      challenger: challengerRaw || 'חבר שלך',
      targetScore: Math.min(999999, Math.round(targetRaw)),
      courseId,
    };
  } catch {
    return null;
  }
}

const CourseLoaderFallback = () => (
  <div className="flex-1 flex flex-col items-center justify-center bg-[#070b10] gap-3">
    <div className="p-3 rounded-2xl bg-amber-500/15 border border-amber-400/45 animate-pulse">
      <GoldenStethoscopeLogo size={46} />
    </div>
    <span className="text-xs font-black text-amber-200">טוען מחלקה...</span>
  </div>
);

export function App() {
  const [profile, setProfile] = useState<AchYakarProfile>(() => loadPlayerProfile());
  const [hubTheme, setHubTheme] = useState<HubTheme>(() => readSavedHubTheme());
  const monitorTheme: MonitorTheme = hubTheme === 'pink' ? 'pink' : 'dark';
  const [muted, setMuted] = useState(false);
  const [challenge] = useState<ChallengeInfo | null>(() => parseIncomingChallenge());

  const [view, setView] = useState<RootView>('hub');
  const [activeCourseId, setActiveCourseId] = useState<CourseId>('internal_med_1');
  const [leaderboardScope, setLeaderboardScope] = useState<'overall' | CourseId>('overall');
  const [profileModalTab, setProfileModalTab] = useState<ProfileTab | null>(null);

  const needsOnboarding = profile.displayName.trim().length === 0;

  const handleUnlockAudio = useCallback(() => {
    soundEngine.unlock();
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      hapticsEngine.setEnabled(!next);
      return next;
    });
  }, []);

  const handleCycleHubTheme = useCallback(() => {
    setHubTheme((prev) => {
      const next: HubTheme = prev === 'dark' ? 'light' : prev === 'light' ? 'pink' : 'dark';
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // Ignore storage restrictions
      }
      return next;
    });
  }, []);

  const handleToggleMonitorTheme = useCallback(() => {
    setHubTheme((prev) => {
      const next: HubTheme = prev === 'pink' ? 'dark' : 'pink';
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // Ignore storage restrictions
      }
      return next;
    });
  }, []);

  const handleCompleteOnboarding = useCallback((displayName: string, avatar: AvatarConfig) => {
    soundEngine.unlock();
    setProfile((prev) => {
      const updated: AchYakarProfile = { ...prev, displayName, avatar };
      savePlayerProfile(updated);
      return updated;
    });
  }, []);

  const handleUpdateAvatar = useCallback((avatar: AvatarConfig) => {
    setProfile((prev) => {
      const updated: AchYakarProfile = { ...prev, avatar };
      savePlayerProfile(updated);
      return updated;
    });
  }, []);

  const handleRenameOnce = useCallback((newName: string) => {
    setProfile((prev) => {
      if (prev.nameChangeUsed) return prev;
      const updated: AchYakarProfile = {
        ...prev,
        displayName: newName.trim().slice(0, 16),
        nameChangeUsed: true,
      };
      savePlayerProfile(updated);
      return updated;
    });
  }, []);

  const handlePurchaseCosmetic = useCallback((itemId: string): boolean => {
    const res = purchaseCosmeticItem(itemId);
    if (res.success) {
      setProfile(res.profile);
      soundEngine.playShopBuy();
      soundEngine.playMedalJingle('gold');
      hapticsEngine.vibratePositiveEvent();
      return true;
    }
    soundEngine.playError(false);
    return false;
  }, []);

  const handleOpenCourse = useCallback((courseId: CourseId) => {
    if (!isCourseImplemented(courseId)) return;
    const course = COURSE_BY_ID[courseId];
    const updated = recordLastVisited(
      courseId,
      courseId === 'internal_med_1' ? 'פנימית · קרדיולוגיה' : course.shortTitle
    );
    setProfile(updated);
    setActiveCourseId(courseId);
    setView('course');
  }, []);

  const handleOpenLeaderboard = useCallback((scope: 'overall' | CourseId) => {
    soundEngine.setHomeMusicActive(false);
    setLeaderboardScope(scope);
    setView('leaderboard');
  }, []);

  const handleBackToHub = useCallback(() => {
    soundEngine.setHomeMusicActive(false);
    soundEngine.setFlatlineActive(false);
    setView('hub');
  }, []);

  return (
    <div
      dir="rtl"
      className="relative max-w-md mx-auto h-[100dvh] w-full overflow-hidden flex flex-col bg-[#070b10] text-slate-100 shadow-2xl border-x border-slate-900"
    >
      {/* First-Visit Unified Onboarding */}
      {needsOnboarding && (
        <OnboardingModal
          initialAvatar={profile.avatar}
          incomingChallenge={challenge}
          onComplete={handleCompleteOnboarding}
        />
      )}

      {/* Root Views: Hub -> Active Course Module -> Two-Tier 3D Podium */}
      {view === 'hub' && (
        <HubHomeScreen
          profile={profile}
          challenge={challenge}
          muted={muted}
          hubTheme={hubTheme}
          onUnlockAudio={handleUnlockAudio}
          onToggleMute={handleToggleMute}
          onCycleHubTheme={handleCycleHubTheme}
          onOpenProfile={() => setProfileModalTab('customize')}
          onOpenMedals={() => setProfileModalTab('medals')}
          onOpenCosmeticsShop={() => setProfileModalTab('shop')}
          onOpenLeaderboard={() => handleOpenLeaderboard('overall')}
          onOpenCourse={handleOpenCourse}
        />
      )}

      {view === 'course' && activeCourseId === 'internal_med_1' && (
        <Suspense fallback={<CourseLoaderFallback />}>
          <LazyInternalMed1
            profile={profile}
            monitorTheme={monitorTheme}
            muted={muted}
            onToggleMonitorTheme={handleToggleMonitorTheme}
            onToggleMute={handleToggleMute}
            onUnlockAudio={handleUnlockAudio}
            onProfileUpdated={setProfile}
            onOpenProfile={() => setProfileModalTab('customize')}
            onOpenLeaderboard={() => handleOpenLeaderboard('internal_med_1')}
            onBackToHub={handleBackToHub}
          />
        </Suspense>
      )}

      {view === 'course' && activeCourseId === 'pharmacology_1' && (
        <Suspense fallback={<CourseLoaderFallback />}>
          <LazyPharmacology1
            profile={profile}
            muted={muted}
            onUnlockAudio={handleUnlockAudio}
            onToggleMute={handleToggleMute}
            onProfileUpdated={setProfile}
            onOpenProfile={() => setProfileModalTab('customize')}
            onOpenLeaderboard={() => handleOpenLeaderboard('pharmacology_1')}
            onBackToHub={handleBackToHub}
          />
        </Suspense>
      )}

      {view === 'leaderboard' && (
        <LeaderboardScreen
          currentPlayerId={profile.playerId}
          initialScope={leaderboardScope}
          onBack={handleBackToHub}
        />
      )}

      {/* Unified Profile + Cosmetics Shop + Medals + Stats Modal */}
      {profileModalTab && (
        <StaffBadgeModal
          profile={profile}
          initialTab={profileModalTab}
          rhythmNameLookup={(id) => RHYTHM_HEBREW_NAMES[id]}
          onUpdateAvatar={handleUpdateAvatar}
          onRenameOnce={handleRenameOnce}
          onPurchaseCosmetic={handlePurchaseCosmetic}
          onClose={() => setProfileModalTab(null)}
        />
      )}
    </div>
  );
}

export default App;
