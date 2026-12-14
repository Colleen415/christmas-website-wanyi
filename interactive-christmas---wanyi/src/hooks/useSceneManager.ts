import { useCallback, useEffect, useRef, useState } from 'react';
import { type SceneId, type SceneManagerState } from '../types/scene';

const TRANSITION_MS = 680;

export function useSceneManager() {
  const [sceneState, setSceneState] = useState<
    SceneManagerState & { isHoldingTreeBloom: boolean }
  >({
    currentScene: 'living-room',
    transitionState: 'idle',
    hasTreeFormed: false,
    isHoldingTreeBloom: false,
  });

  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const transitionTo = useCallback((target: SceneId) => {
    setSceneState((prev) => {
      if (prev.currentScene === target || prev.transitionState !== 'idle') {
        return prev;
      }
      return {
        ...prev,
        transitionState: target === 'snow-globe' ? 'entering-globe' : 'exiting-globe',
      };
    });

    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }

    timerRef.current = window.setTimeout(() => {
      setSceneState((prev) => ({
        ...prev,
        currentScene: target,
        transitionState: 'idle',
      }));
      timerRef.current = null;
    }, TRANSITION_MS);
  }, []);

  const openSnowGlobe = useCallback(() => {
    transitionTo('snow-globe');
  }, [transitionTo]);

  const returnToLivingRoom = useCallback(() => {
    transitionTo('living-room');
  }, [transitionTo]);

  const beginTreeReveal = useCallback(() => {
    setSceneState((prev) => ({
      ...prev,
      transitionState: 'revealing-tree',
      hasTreeFormed: false,
      isHoldingTreeBloom: true,
    }));
  }, []);

  const startTreeBloom = useCallback(() => {
    setSceneState((prev) => ({
      ...prev,
      isHoldingTreeBloom: false,
    }));
  }, []);

  const completeTreeReveal = useCallback(() => {
    setSceneState((prev) => ({
      ...prev,
      currentScene: 'particle-tree',
      transitionState: 'idle',
      hasTreeFormed: true,
      isHoldingTreeBloom: false,
    }));
  }, []);

  const returnToSnowGlobe = useCallback(() => {
    setSceneState((prev) => ({
      ...prev,
      currentScene: 'snow-globe',
      transitionState: 'idle',
      isHoldingTreeBloom: false,
    }));
  }, []);

  return {
    sceneState,
    openSnowGlobe,
    returnToLivingRoom,
    beginTreeReveal,
    startTreeBloom,
    completeTreeReveal,
    returnToSnowGlobe,
  };
}
