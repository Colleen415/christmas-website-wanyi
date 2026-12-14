/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback } from 'react';
import { LivingRoomScene } from './components/LivingRoomScene';
import { ParticleTreeScene } from './components/ParticleTreeScene';
import { SnowGlobeScene } from './components/SnowGlobeScene';
import { useBgmPlayer } from './hooks/useBgmPlayer';
import { useSceneManager } from './hooks/useSceneManager';

export default function App() {
  const {
    sceneState,
    openSnowGlobe,
    returnToLivingRoom,
    beginTreeReveal,
    startTreeBloom,
    completeTreeReveal,
    returnToSnowGlobe,
  } = useSceneManager();

  const {
    isPlaying,
    isMuted,
    unlockAndFadeIn,
    togglePlay,
    toggleMute,
    stopWithFade,
  } = useBgmPlayer();

  const handleReturnToLivingRoom = useCallback(() => {
    stopWithFade();
    returnToLivingRoom();
  }, [returnToLivingRoom, stopWithFade]);

  const handleReturnToSnowGlobe = useCallback(() => {
    stopWithFade();
    returnToSnowGlobe();
  }, [returnToSnowGlobe, stopWithFade]);

  const showTree =
    sceneState.currentScene === 'particle-tree' ||
    sceneState.transitionState === 'revealing-tree';

  const showSnowGlobe =
    sceneState.currentScene === 'snow-globe' ||
    sceneState.transitionState === 'revealing-tree';

  if (showTree || showSnowGlobe) {
    return (
      <div className="relative h-dvh w-screen overflow-hidden bg-[#040c17]">
        {showTree && (
          <ParticleTreeScene
            hasFormedBefore={sceneState.hasTreeFormed}
            holdFormation={sceneState.isHoldingTreeBloom}
            isMusicPlaying={isPlaying}
            isMusicMuted={isMuted}
            onToggleMusicPlay={togglePlay}
            onToggleMusicMute={toggleMute}
            onReturnToSnowGlobe={handleReturnToSnowGlobe}
            onReturnToLivingRoom={handleReturnToLivingRoom}
          />
        )}

        {showSnowGlobe && (
          <SnowGlobeScene
            onReturn={handleReturnToLivingRoom}
            onRevealTree={beginTreeReveal}
            onStartTreeBloom={startTreeBloom}
            onCompleteReveal={completeTreeReveal}
            onPrepareAudio={unlockAndFadeIn}
            isExiting={sceneState.transitionState === 'exiting-globe'}
            isRevealingTree={sceneState.transitionState === 'revealing-tree'}
          />
        )}
      </div>
    );
  }

  return (
    <LivingRoomScene
      onOpenSnowGlobe={openSnowGlobe}
      isEnteringGlobe={sceneState.transitionState === 'entering-globe'}
    />
  );
}
