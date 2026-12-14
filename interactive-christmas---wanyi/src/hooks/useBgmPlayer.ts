import { useCallback, useEffect, useRef, useState } from 'react';
import { BGM_AUDIO_SRC } from '../types/scene';

const TARGET_VOLUME = 0.58;

export function useBgmPlayer() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fadeRafRef = useRef<number | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const isMutedRef = useRef(false);

  const cancelFade = useCallback(() => {
    if (fadeRafRef.current !== null) {
      cancelAnimationFrame(fadeRafRef.current);
      fadeRafRef.current = null;
    }
  }, []);

  const ensureAudio = useCallback(() => {
    if (!audioRef.current) {
      const audio = new Audio(BGM_AUDIO_SRC);
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = 0;
      audioRef.current = audio;
    }
    return audioRef.current;
  }, []);

  const fadeVolumeTo = useCallback(
    (target: number, durationMs: number, onDone?: () => void) => {
      cancelFade();
      const audio = audioRef.current;
      if (!audio) return;

      const startVol = audio.volume;
      const startTime = performance.now();

      const step = (now: number) => {
        const t = Math.min(1, (now - startTime) / Math.max(1, durationMs));
        const eased = 1 - Math.pow(1 - t, 2);
        audio.volume = Math.max(0, Math.min(1, startVol + (target - startVol) * eased));
        if (t < 1) {
          fadeRafRef.current = requestAnimationFrame(step);
        } else {
          fadeRafRef.current = null;
          onDone?.();
        }
      };

      fadeRafRef.current = requestAnimationFrame(step);
    },
    [cancelFade]
  );

  /**
   * Call synchronously inside the 2nd-click user gesture so mobile/desktop browsers
   * unlock audio playback cleanly, then swell volume smoothly as the tree reveals.
   */
  const unlockAndFadeIn = useCallback(() => {
    const audio = ensureAudio();
    audio.muted = isMutedRef.current;
    if (audio.paused) {
      audio.volume = 0.02;
      void audio
        .play()
        .then(() => {
          setIsPlaying(true);
          fadeVolumeTo(isMutedRef.current ? 0 : TARGET_VOLUME, 2400);
        })
        .catch(() => {
          setIsPlaying(false);
        });
    } else {
      setIsPlaying(true);
      fadeVolumeTo(isMutedRef.current ? 0 : TARGET_VOLUME, 1400);
    }
  }, [ensureAudio, fadeVolumeTo]);

  const togglePlay = useCallback(() => {
    const audio = ensureAudio();
    if (audio.paused) {
      audio.muted = isMutedRef.current;
      audio.volume = 0.05;
      void audio
        .play()
        .then(() => {
          setIsPlaying(true);
          fadeVolumeTo(isMutedRef.current ? 0 : TARGET_VOLUME, 600);
        })
        .catch(() => {
          setIsPlaying(false);
        });
    } else {
      fadeVolumeTo(0, 350, () => {
        audio.pause();
        setIsPlaying(false);
      });
    }
  }, [ensureAudio, fadeVolumeTo]);

  const toggleMute = useCallback(() => {
    const audio = ensureAudio();
    setIsMuted((prev) => {
      const next = !prev;
      isMutedRef.current = next;
      audio.muted = next;
      if (!next && !audio.paused) {
        fadeVolumeTo(TARGET_VOLUME, 350);
      }
      return next;
    });
  }, [ensureAudio, fadeVolumeTo]);

  const stopWithFade = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || audio.paused) return;
    fadeVolumeTo(0, 500, () => {
      audio.pause();
      audio.currentTime = 0;
      setIsPlaying(false);
    });
  }, [fadeVolumeTo]);

  useEffect(() => {
    return () => {
      cancelFade();
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
        audioRef.current = null;
      }
    };
  }, [cancelFade]);

  return {
    isPlaying,
    isMuted,
    unlockAndFadeIn,
    togglePlay,
    toggleMute,
    stopWithFade,
  };
}
