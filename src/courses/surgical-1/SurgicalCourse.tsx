import React, { useState } from 'react';
import type { AchYakarProfile } from '../../core/types/platform';
import { SurgicalLobby } from './SurgicalLobby';
import type { SurgicalScreen } from './types';

export interface SurgicalCourseProps {
  profile: AchYakarProfile;
  muted: boolean;
  onUnlockAudio: () => void;
  onToggleMute: () => void;
  onProfileUpdated: (profile: AchYakarProfile) => void;
  onOpenProfile: () => void;
  onOpenLeaderboard: () => void;
  onBackToHub: () => void;
}

/**
 * Modular entry router for Course 3: Adult Surgical Nursing (5 independent subtopics).
 * Ready to be lazy-loaded via `src/courses/registry.ts` as soon as Subtopic #1 passes Clinical QA.
 */
export const SurgicalCourse: React.FC<SurgicalCourseProps> = ({
  profile,
  muted,
  onUnlockAudio,
  onToggleMute,
  onOpenProfile,
  onOpenLeaderboard,
  onBackToHub,
}) => {
  const [screen, setScreen] = useState<SurgicalScreen>({ view: 'lobby' });

  if (screen.view === 'subtopic') {
    // Subtopic modules will mount cleanly right here as each of the 5 subtopics activates!
    return (
      <SurgicalLobby
        profile={profile}
        muted={muted}
        onUnlockAudio={onUnlockAudio}
        onToggleMute={onToggleMute}
        onOpenProfile={onOpenProfile}
        onBackToHub={onBackToHub}
        onOpenSubtopic={(subtopicId) => setScreen({ view: 'subtopic', subtopicId })}
        onOpenLeaderboard={onOpenLeaderboard}
      />
    );
  }

  return (
    <SurgicalLobby
      profile={profile}
      muted={muted}
      onUnlockAudio={onUnlockAudio}
      onToggleMute={onToggleMute}
      onOpenProfile={onOpenProfile}
      onBackToHub={onBackToHub}
      onOpenSubtopic={(subtopicId) => setScreen({ view: 'subtopic', subtopicId })}
      onOpenLeaderboard={onOpenLeaderboard}
    />
  );
};

export default SurgicalCourse;
