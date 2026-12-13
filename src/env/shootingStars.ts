// Shooting-star timing and flight paths: pure helpers, so the randomness can be tested on its own.

import { SHOOTING_STARS } from '../data/dayNight';

/** Live copy of the timing (development tests may shorten it through window.__wlwEnv). */
export const starTiming = { ...SHOOTING_STARS, pairDelay: [...SHOOTING_STARS.pairDelay], duration: [...SHOOTING_STARS.duration] } as {
  minDelay: number;
  maxDelay: number;
  pairChance: number;
  pairDelay: [number, number];
  duration: [number, number];
};

type Rand = () => number;
const between = (r: Rand, a: number, b: number) => a + (b - a) * r();
const DEG = Math.PI / 180;

/** Wait before the next shooting star: random, never a fixed rhythm. */
export const nextDelay = (r: Rand = Math.random) => between(r, starTiming.minDelay, starTiming.maxDelay);
/** Occasionally a second star follows the first. */
export const wantsPair = (r: Rand = Math.random) => r() < starTiming.pairChance;
export const pairDelay = (r: Rand = Math.random) => between(r, starTiming.pairDelay[0], starTiming.pairDelay[1]);

/** One flight across the sky, in pixels of the sky layer. The head moves from (x0, y0) to (x1, y1). */
export type Flight = { x0: number; y0: number; x1: number; y1: number; rot: number; tail: number; duration: number };

/**
 * A round area a streak keeps clear of (the moon, or a sun still up), in pixels of the sky layer: a streak
 * never comes within r of its centre, and stays a further `margin` away whenever the sky allows it.
 */
export type Keepout = { x: number; y: number; r: number; margin: number };

function flight(w: number, h: number, r: Rand): Flight {
  const top = Math.max(80, h * 0.09); // clear of the top bar
  const duration = between(r, starTiming.duration[0], starTiming.duration[1]);
  let x0: number;
  let y0: number;
  let dir: 1 | -1;
  let angle: number;
  let run: number;
  if (w / Math.max(1, h) >= 1.25) {
    // Wide screens: the open sky to the left or right of the island.
    const zoneW = Math.min(w * 0.17, 280);
    const left = r() < 0.5;
    const zx = left ? w * 0.02 : w * 0.98 - zoneW;
    dir = r() < 0.5 ? 1 : -1;
    angle = 22 + r() * 14;
    run = zoneW * (0.7 + r() * 0.25);
    const slack = zoneW - run;
    x0 = dir > 0 ? zx + r() * slack : zx + zoneW - r() * slack;
    y0 = top + r() * Math.max(10, h * 0.38 - top);
  } else {
    // Tall screens: the band of sky between the top bar and the island.
    const bandBottom = Math.max(top + 60, h * 0.19);
    x0 = w * (0.15 + r() * 0.7);
    dir = x0 > w / 2 ? -1 : 1;
    const room = dir > 0 ? w * 0.96 - x0 : x0 - w * 0.04;
    run = Math.min(room, w * (0.28 + r() * 0.14));
    y0 = top + r() * (bandBottom - top) * 0.45;
    angle = Math.min(12 + r() * 12, Math.atan2(bandBottom - y0, run) / DEG);
  }
  const rad = angle * DEG;
  const dist = run / Math.cos(rad);
  return {
    x0,
    y0,
    x1: x0 + dir * run,
    y1: y0 + dist * Math.sin(rad),
    rot: dir > 0 ? angle : 180 - angle,
    tail: Math.min(130, Math.max(64, dist * 0.42)),
    duration,
  };
}

/** How far a flight passes outside a keepout's radius (negative: inside it). Covers the tail at the start too. */
export function clearance(f: Flight, k: Keepout): number {
  const dx = f.x1 - f.x0;
  const dy = f.y1 - f.y0;
  const len = Math.hypot(dx, dy) || 1;
  const ax = f.x0 - (dx / len) * f.tail;
  const ay = f.y0 - (dy / len) * f.tail;
  const bx = f.x1 - ax;
  const by = f.y1 - ay;
  const t = Math.max(0, Math.min(1, ((k.x - ax) * bx + (k.y - ay) * by) / (bx * bx + by * by || 1)));
  return Math.hypot(k.x - (ax + t * bx), k.y - (ay + t * by)) - k.r;
}

/**
 * Plan a flight that stays in open sky. The island fills the middle of the screen, so on wide screens
 * stars cross the open sky to the left or right of it; on tall screens, the band of sky above it.
 * (They are drawn behind the island anyway, so they can never pass in front of a building.)
 * A streak also keeps clear of the moon (and of a sun still up): several paths are tried and the first
 * one clear of it is used, else the clearest; if none passes at a respectful distance, there is no
 * flight this time (null), and the next star comes later.
 */
export function planFlight(w: number, h: number, r: Rand = Math.random, keepouts: readonly Keepout[] = []): Flight | null {
  if (!keepouts.length) return flight(w, h, r);
  let best: Flight | null = null;
  let bestClear = -Infinity;
  for (let i = 0; i < 64; i++) {
    const f = flight(w, h, r);
    const c = Math.min(...keepouts.map((k) => clearance(f, k) - k.margin));
    if (c >= 0) return f;
    if (c > bestClear) {
      best = f;
      bestClear = c;
    }
  }
  const pick = best;
  return pick && keepouts.every((k) => clearance(pick, k) >= 0) ? pick : null;
}

export type StarStatus = { scheduled: boolean; active: number; fired: number; lastDelay: number | null };

/** Hooks the mounted sky registers, for the development-only trigger and tests. */
export const starHooks: { fire?: () => boolean; status?: () => StarStatus } = {};
