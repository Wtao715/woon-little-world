// Turns a time of day into the island's look by blending the keyframes in data/dayNight.ts.
// Pure functions (no React, no three.js), shared by the 3D island, the 2D map and the sky backdrop.

import { KEYFRAMES, PERIODS, SKY_ARCS, type EnvLook, type PeriodId } from '../data/dayNight';
import { toMinutes } from './malaysiaTime';

/** The look plus where the painted sun and moon sit on their arcs (p: 0 → 1 across, h: 0 → 1 height). */
export type EnvValues = EnvLook & { arc: { sunP: number; sunH: number; moonP: number; moonH: number } };

const DAY = 1440;
const wrap = (m: number) => ((m % DAY) + DAY) % DAY;

const keys = KEYFRAMES.map((k) => ({ at: toMinutes(k.at), look: k.look })).sort((a, b) => a.at - b.at);
const starts = PERIODS.map((p) => ({ id: p.id, at: toMinutes(p.start) })).sort((a, b) => a.at - b.at);

export const periodById = Object.fromEntries(PERIODS.map((p) => [p.id, p])) as Record<PeriodId, (typeof PERIODS)[number]>;

/** Which period a Malaysia minute falls in (the last period runs past midnight). */
export function periodAt(minute: number): PeriodId {
  const m = wrap(minute);
  let id = starts[starts.length - 1].id;
  for (const s of starts) if (m >= s.at) id = s.id;
  return id;
}

/** The minute shown when a period is previewed. */
export const previewMinute = (id: PeriodId) => toMinutes(periodById[id].preview);

// ───────── blending ─────────

const ease = (t: number) => t * t * (3 - 2 * t);

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const toHex = (v: number) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0');

export function lerpColor(a: string, b: string, t: number): string {
  if (a === b) return a;
  const x = hexToRgb(a);
  const y = hexToRgb(b);
  return `#${toHex(x[0] + (y[0] - x[0]) * t)}${toHex(x[1] + (y[1] - x[1]) * t)}${toHex(x[2] + (y[2] - x[2]) * t)}`;
}

/** Shortest way round between two angles in degrees. */
function lerpAngle(a: number, b: number, t: number) {
  let d = (b - a) % 360;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return a + d * t;
}

const ANGLES = new Set(['az']);

function blend(a: unknown, b: unknown, t: number, key: string): unknown {
  if (typeof a === 'number' && typeof b === 'number') return ANGLES.has(key) ? lerpAngle(a, b, t) : a + (b - a) * t;
  if (typeof a === 'string' && typeof b === 'string') return lerpColor(a, b, t);
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(a)) out[k] = blend((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], t, k);
    return out;
  }
  return t < 0.5 ? a : b;
}

/** Blend two complete environments (t = 0 → a, 1 → b). */
export function lerpEnv(a: EnvValues, b: EnvValues, t: number): EnvValues {
  const out = blend(a, b, t, '') as EnvValues;
  // A sun or moon that is not in the sky at one end fades in (or out) where it is, rather than
  // sweeping across the whole sky on the way.
  const hold = (body: 'sun' | 'moon') => {
    const p = body === 'sun' ? 'sunP' : 'moonP';
    const h = body === 'sun' ? 'sunH' : 'moonH';
    const from = a.celestial[body] < 0.02;
    const to = b.celestial[body] < 0.02;
    if (from === to) return;
    const keep = from ? b : a;
    out.arc[p] = keep.arc[p];
    out.arc[h] = keep.arc[h];
  };
  hold('sun');
  hold('moon');
  return out;
}

// ───────── sun and moon arcs ─────────

const SUN_RISE = toMinutes(SKY_ARCS.sunRise);
const SUN_SET = toMinutes(SKY_ARCS.sunSet);
const MOON_RISE = toMinutes(SKY_ARCS.moonRise);
const MOON_SET = toMinutes(SKY_ARCS.moonSet);

function arc(minute: number, rise: number, set: number) {
  const span = wrap(set - rise) || DAY;
  const p = wrap(minute - rise) / span;
  if (p > 1) {
    // Below the horizon: keep drifting a little past the nearer end and sink, so rising and setting
    // are continuous (no jump at the moment it crosses the horizon).
    const fromSet = wrap(minute - set);
    const toRise = wrap(rise - minute);
    const d = Math.min(fromSet, toRise) / span;
    const out = Math.min(d, 0.1);
    return { p: fromSet < toRise ? 1 + out : -out, h: -Math.min(d * 3, 0.3) };
  }
  return { p, h: Math.pow(Math.sin(Math.PI * p), 0.55) };
}

/** The island's look at a Malaysia minute (fractions allowed), blended between the nearest keyframes. */
export function envAt(minute: number): EnvValues {
  const m = wrap(minute);
  let i = keys.length - 1;
  for (let k = 0; k < keys.length; k++) if (keys[k].at <= m) i = k;
  const a = keys[i];
  const b = keys[(i + 1) % keys.length];
  const span = wrap(b.at - a.at) || DAY;
  const t = ease(wrap(m - a.at) / span);
  const look = blend(a.look, b.look, t, '') as EnvLook;
  const sun = arc(m, SUN_RISE, SUN_SET);
  const moon = arc(m, MOON_RISE, MOON_SET);
  return { ...look, arc: { sunP: sun.p, sunH: sun.h, moonP: moon.p, moonH: moon.h } };
}

/** Unit vector pointing from the island towards the light (same angle convention as layout.ts). */
export function lightDirection(azDeg: number, elDeg: number): [number, number, number] {
  const az = (azDeg * Math.PI) / 180;
  const el = (elDeg * Math.PI) / 180;
  const h = Math.cos(el);
  return [h * Math.sin(az), Math.sin(el), h * Math.cos(az)];
}
