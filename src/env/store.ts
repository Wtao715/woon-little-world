// The island's environment: the current Malaysia time, Auto or Preview, and the look on screen.
//
// One small store outside React. The UI reads the state (it changes about once a minute) through
// useEnvironmentState(); the 3D island and the CSS read `environment.values` directly and check
// `environment.version`, so a change never re-renders the 3D scene.

import { useSyncExternalStore } from 'react';
import type { PeriodId } from '../data/dayNight';
import { applyEnvironmentCss } from './applyCss';
import { envAt, lerpEnv, periodAt, previewMinute, type EnvValues } from './interpolate';
import { formatClock, malaysiaMinutes, toMinutes } from './malaysiaTime';
import { starHooks, starTiming, type StarStatus } from './shootingStars';

export type EnvMode = 'auto' | 'preview';

export type EnvState = {
  mode: EnvMode;
  preview: PeriodId | null;
  /** The real Malaysia time (minutes since midnight), also while previewing. */
  minute: number;
  /** The real time as "06:42 PM". */
  clock: string;
  /** The period of the real time. */
  actual: PeriodId;
  /** The period on screen: the preview, or the real one. */
  period: PeriodId;
};

/** Easing when a preview starts or ends, or after returning to a background tab. */
const CHANGE_MS = 1600;
/** Easing of the small step each minute. */
const TICK_MS = 1200;

/** Development only: ?myt=21:00 pins Malaysia time (used by tests). Stripped from production builds. */
function devTime(): number | null {
  if (!import.meta.env.DEV) return null;
  const v = new URLSearchParams(window.location.search).get('myt');
  return v && /^\d{1,2}:\d{2}$/.test(v) ? toMinutes(v) : null;
}
const pinned = devTime();
const readMinute = () => pinned ?? malaysiaMinutes(new Date());

function make(mode: EnvMode, preview: PeriodId | null, minute: number): EnvState {
  const actual = periodAt(minute);
  return { mode, preview, minute, clock: formatClock(minute), actual, period: preview ?? actual };
}

let state = make('auto', null, readMinute());

/** The look currently on screen. Read it in animation loops; `version` changes whenever it does. */
export const environment: { values: EnvValues; version: number } = { values: envAt(state.minute), version: 1 };

const stateListeners = new Set<() => void>();
const valueListeners = new Set<() => void>();

function setState(next: EnvState) {
  state = next;
  stateListeners.forEach((l) => l());
}

function setValues(v: EnvValues) {
  environment.values = v;
  environment.version += 1;
  valueListeners.forEach((l) => l());
}

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let raf = 0;
/** Ease from what is on screen to `target` (instantly with reduced motion or in a hidden tab). */
function transitionTo(target: EnvValues, ms: number) {
  cancelAnimationFrame(raf);
  if (ms <= 0 || reducedMotion() || document.hidden) {
    setValues(target);
    return;
  }
  const from = environment.values;
  const start = performance.now();
  const step = (now: number) => {
    const t = Math.min(1, Math.max(0, (now - start) / ms));
    setValues(t < 1 ? lerpEnv(from, target, t * t * (3 - 2 * t)) : target);
    if (t < 1) raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
}

const targetFor = (s: EnvState) => envAt(s.mode === 'preview' && s.preview ? previewMinute(s.preview) : s.minute);

/** Re-read the clock; in Auto mode, move the island to the new time. */
function refresh(ms: number) {
  const minute = readMinute();
  if (minute === state.minute) return;
  setState(make(state.mode, state.preview, minute));
  if (state.mode === 'auto') transitionTo(targetFor(state), ms);
}

/** Show a period regardless of the time (until Return to Auto or a reload). */
export function setPreview(id: PeriodId) {
  if (state.mode === 'preview' && state.preview === id) return;
  setState(make('preview', id, readMinute()));
  transitionTo(targetFor(state), CHANGE_MS);
}

/** Follow the real Malaysia time again. */
export function returnToAuto() {
  if (state.mode === 'auto') return;
  setState(make('auto', null, readMinute()));
  transitionTo(targetFor(state), CHANGE_MS);
}

/**
 * Starts the clock (a timer aligned to each new minute, paused while the tab is hidden) and keeps the
 * CSS in step. Call once, early (App does, before the first paint). Returns a stop function.
 */
export function startEnvironment(): () => void {
  let timer = 0;
  const schedule = () => {
    window.clearTimeout(timer);
    if (document.hidden) return;
    timer = window.setTimeout(
      () => {
        refresh(TICK_MS);
        schedule();
      },
      60_000 - (Date.now() % 60_000) + 50,
    );
  };
  const onVisibility = () => {
    if (document.hidden) {
      window.clearTimeout(timer);
      return;
    }
    refresh(CHANGE_MS); // the tab may have been away for hours
    schedule();
  };
  const apply = () => applyEnvironmentCss(environment.values, { period: state.period, mode: state.mode });
  stateListeners.add(apply);
  valueListeners.add(apply);
  refresh(0);
  apply();
  schedule();
  document.addEventListener('visibilitychange', onVisibility);
  return () => {
    window.clearTimeout(timer);
    document.removeEventListener('visibilitychange', onVisibility);
    stateListeners.delete(apply);
    valueListeners.delete(apply);
  };
}

const subscribeState = (fn: () => void) => {
  stateListeners.add(fn);
  return () => stateListeners.delete(fn);
};
const getState = () => state;

/** The current time, mode and period, for code outside React (the character's daily routine reads it). */
export const getEnvironmentState = getState;

/** Time, mode and period for the UI (re-renders about once a minute, or when a preview changes). */
export const useEnvironmentState = () => useSyncExternalStore(subscribeState, getState);

/** Called whenever the look on screen changes (each minute, and every frame of a transition). */
export function subscribeEnvironment(fn: () => void) {
  valueListeners.add(fn);
  return () => {
    valueListeners.delete(fn);
  };
}

// ───────── development-only hooks for automated tests (removed from production builds) ─────────

declare global {
  interface Window {
    __wlwEnv?: {
      state: () => EnvState;
      values: () => EnvValues;
      version: () => number;
      setPreview: (id: PeriodId) => void;
      returnToAuto: () => void;
      envAt: (minute: number) => EnvValues;
      periodAt: (minute: number) => PeriodId;
      shootingStar: () => boolean;
      stars: () => StarStatus | null;
      setStarTiming: (t: Partial<typeof starTiming>) => void;
    };
  }
}

if (import.meta.env.DEV) {
  window.__wlwEnv = {
    state: () => state,
    values: () => environment.values,
    version: () => environment.version,
    setPreview,
    returnToAuto,
    envAt,
    periodAt,
    shootingStar: () => starHooks.fire?.() ?? false,
    stars: () => starHooks.status?.() ?? null,
    setStarTiming: (t) => Object.assign(starTiming, t),
  };
}
