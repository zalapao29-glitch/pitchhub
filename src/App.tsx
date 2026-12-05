/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { CareerHub } from './components/CareerHub';
import { PlayerCreator } from './components/PlayerCreator';
import { TitleScreen } from './components/TitleScreen';
import { CareerSave, GameScreen } from './types/game';
import { sfx } from './utils/audio';
import {
  clearActiveCareerSave,
  createNewCareer,
  loadFromLocalStorage,
  migrateSave,
  saveToLocalStorage,
} from './utils/engine';

export default function App() {
  const [screen, setScreen] = useState<GameScreen>('TITLE_MENU');
  const [careerSave, setCareerSave] = useState<CareerSave | null>(() => loadFromLocalStorage());

  useEffect(() => {
    if (screen === 'TITLE_MENU' || screen === 'CREATOR' || !careerSave) {
      sfx.setBgmMode('ambient');
    }
  }, [screen, careerSave]);

  useEffect(() => {
    if (careerSave) {
      saveToLocalStorage(careerSave);
    }
  }, [careerSave]);

  const handleUpdateSave = useCallback((next: CareerSave) => {
    setCareerSave(next);
  }, []);

  const handleCreateComplete = useCallback(
    (input: Parameters<typeof createNewCareer>[0]) => {
      const freshSave = createNewCareer(input);
      setCareerSave(freshSave);
      saveToLocalStorage(freshSave);
      setScreen('PLAYING');
    },
    []
  );

  const handleImportSave = useCallback((imported: CareerSave) => {
    const migrated = migrateSave(imported);
    setCareerSave(migrated);
    saveToLocalStorage(migrated);
    setScreen('PLAYING');
  }, []);

  const handleFinishRetirement = useCallback((target: 'new' | 'title') => {
    clearActiveCareerSave();
    setCareerSave(null);
    setScreen(target === 'new' ? 'CREATOR' : 'TITLE_MENU');
  }, []);

  if (screen === 'TITLE_MENU') {
    return (
      <TitleScreen
        existingSave={careerSave}
        onStartNew={() => setScreen('CREATOR')}
        onContinue={() => {
          if (careerSave) setScreen('PLAYING');
          else setScreen('CREATOR');
        }}
        onImportSave={handleImportSave}
      />
    );
  }

  if (screen === 'CREATOR') {
    return (
      <PlayerCreator
        onBack={() => setScreen('TITLE_MENU')}
        onComplete={handleCreateComplete}
      />
    );
  }

  if (!careerSave) {
    return (
      <PlayerCreator
        onBack={() => setScreen('TITLE_MENU')}
        onComplete={handleCreateComplete}
      />
    );
  }

  return (
    <CareerHub
      save={careerSave}
      onUpdateSave={handleUpdateSave}
      onStartNewCareer={() => setScreen('CREATOR')}
      onBackToTitle={() => setScreen('TITLE_MENU')}
      onFinishRetirement={handleFinishRetirement}
    />
  );
}
