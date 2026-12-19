import React, { useState } from 'react';
import type { AchYakarProfile, Pharm1DifficultyId, Pharm1UnitId } from '../../core/types/platform';
import { PharmacologyLobby } from './PharmacologyLobby';
import { MedRoomShiftScreen } from './components/MedRoomShiftScreen';
import { PharmBlitzScreen } from './components/PharmBlitzScreen';
import { PharmFlashcardsScreen } from './components/PharmFlashcardsScreen';
import { PharmMonographScreen } from './components/PharmMonographScreen';
import { PharmPracticeScreen } from './components/PharmPracticeScreen';
import type { Pharm1Screen } from './types';

export interface PharmacologyCourseProps {
  profile: AchYakarProfile;
  muted: boolean;
  onUnlockAudio: () => void;
  onToggleMute: () => void;
  onProfileUpdated: (profile: AchYakarProfile) => void;
  onOpenProfile: () => void;
  onOpenLeaderboard: () => void;
  onBackToHub: () => void;
}

export const PharmacologyCourse: React.FC<PharmacologyCourseProps> = ({
  profile,
  muted,
  onUnlockAudio,
  onToggleMute,
  onProfileUpdated,
  onOpenProfile,
  onOpenLeaderboard,
  onBackToHub,
}) => {
  const [screen, setScreen] = useState<Pharm1Screen>('lobby');
  const [difficulty, setDifficulty] = useState<Pharm1DifficultyId>('ward_nurse');
  const [practiceUnitFilter, setPracticeUnitFilter] = useState<Pharm1UnitId | undefined>(undefined);

  if (screen === 'medroom') {
    return (
      <MedRoomShiftScreen
        profile={profile}
        difficulty={difficulty}
        onProfileUpdated={onProfileUpdated}
        onOpenLeaderboard={onOpenLeaderboard}
        onExit={() => setScreen('lobby')}
      />
    );
  }

  if (screen === 'blitz') {
    return (
      <PharmBlitzScreen
        onProfileUpdated={onProfileUpdated}
        onExit={() => setScreen('lobby')}
      />
    );
  }

  if (screen === 'practice') {
    return (
      <PharmPracticeScreen
        profile={profile}
        initialUnitFilter={practiceUnitFilter}
        onProfileUpdated={onProfileUpdated}
        onExit={() => {
          setPracticeUnitFilter(undefined);
          setScreen('lobby');
        }}
      />
    );
  }

  if (screen === 'flashcards') {
    return <PharmFlashcardsScreen onExit={() => setScreen('lobby')} />;
  }

  if (screen === 'monographs') {
    return <PharmMonographScreen onExit={() => setScreen('lobby')} />;
  }

  return (
    <PharmacologyLobby
      profile={profile}
      muted={muted}
      onUnlockAudio={onUnlockAudio}
      onToggleMute={onToggleMute}
      onOpenProfile={onOpenProfile}
      onBackToHub={onBackToHub}
      onStartMedRoom={(diff) => {
        setDifficulty(diff);
        setScreen('medroom');
      }}
      onStartBlitz={() => setScreen('blitz')}
      onOpenPractice={(unitFilter) => {
        setPracticeUnitFilter(unitFilter);
        setScreen('practice');
      }}
      onOpenFlashcards={() => setScreen('flashcards')}
      onOpenMonographs={() => setScreen('monographs')}
      onOpenLeaderboard={onOpenLeaderboard}
    />
  );
};

export default PharmacologyCourse;
