import { useCallback, useEffect, useMemo, useState } from 'react';

/** How long each step stays on screen while a flow plays. */
export const STEP_MS = 2800;

export type FlowPlayer = {
  step: number;
  playing: boolean;
  length: number;
  play: () => void;
  pause: () => void;
  next: () => void;
  prev: () => void;
  goTo: (i: number) => void;
  restart: () => void;
  reset: () => void;
};

/**
 * Step-through playback for a flow. Auto-advance uses one timeout per step and only while
 * playing, so nothing runs in the background. Any manual step pauses playback.
 */
export function useFlowPlayer(length: number): FlowPlayer {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const last = Math.max(0, length - 1);

  useEffect(() => {
    if (!playing) return;
    if (step >= last) {
      setPlaying(false);
      return;
    }
    const t = window.setTimeout(() => setStep((s) => Math.min(s + 1, last)), STEP_MS);
    return () => window.clearTimeout(t);
  }, [playing, step, last]);

  const play = useCallback(() => {
    setStep((s) => (s >= last ? 0 : s));
    setPlaying(true);
  }, [last]);
  const pause = useCallback(() => setPlaying(false), []);
  const next = useCallback(() => {
    setPlaying(false);
    setStep((s) => Math.min(s + 1, last));
  }, [last]);
  const prev = useCallback(() => {
    setPlaying(false);
    setStep((s) => Math.max(s - 1, 0));
  }, []);
  const goTo = useCallback(
    (i: number) => {
      setPlaying(false);
      setStep(Math.max(0, Math.min(i, last)));
    },
    [last],
  );
  const reset = useCallback(() => {
    setPlaying(false);
    setStep(0);
  }, []);

  return useMemo(
    () => ({ step: Math.min(step, last), playing, length, play, pause, next, prev, goTo, restart: reset, reset }),
    [step, last, playing, length, play, pause, next, prev, goTo, reset],
  );
}
