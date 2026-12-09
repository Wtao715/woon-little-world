// The shape of the island, as plain functions.
//
// `heightAt(x, z)` is the single source of truth for the ground: the terrain mesh, footpaths,
// buildings, trees and water all ask it how high the ground is, so everything sits exactly on it.

import { LAKE, LIGHTHOUSE_ANGLE, SPOTS } from './layout';
import { angleDiff, angleOf, bump, fromPolar, mix, polylineDistance, smin, smoothstep } from './math';

export const WATER_Y = 0;
export const ISLAND_R = 10.4;

/** Radius of the island's edge in a given direction: an organic, slightly irregular outline. */
export function rimRadius(angle: number) {
  let r =
    ISLAND_R +
    0.42 * Math.sin(3 * angle + 0.6) +
    0.26 * Math.sin(5 * angle + 2.1) +
    0.12 * Math.sin(9 * angle + 0.4);
  // A rocky point at the back for the lighthouse.
  const d = angleDiff(angle, LIGHTHOUSE_ANGLE);
  r += 0.95 * Math.exp(-((d / 0.15) ** 2));
  return r;
}

/** Rolling meadow, hills and the knoll the Security Lab stands on (before levelling and water). */
function baseHeight(x: number, z: number) {
  let h =
    0.3 +
    0.14 * Math.sin(x * 0.45 + 1.3) * Math.cos(z * 0.38 - 0.6) +
    0.07 * Math.sin(x * 0.93 - z * 0.61 + 2.1) +
    0.035 * Math.sin(x * 1.9 + z * 1.4 + 0.7);
  h += 1.15 * bump(x, z, KNOLL[0], KNOLL[1], 1.9);
  h += 0.55 * bump(x, z, -6.9, -5.9, 1.7);
  h += 0.3 * bump(x, z, -7.6, 1.6, 1.5);
  const r = Math.hypot(x, z);
  const t = r / rimRadius(angleOf(x, z));
  h -= 0.22 * smoothstep(0.84, 1.0, t);
  return h;
}

const KNOLL = (() => {
  const lab = SPOTS.find((s) => s.id === 'security-lab')!;
  return [lab.x, lab.z] as const;
})();

// ───────── lake & river ─────────

/** Normalised distance from the lake centre: < ~0.92 is water. Slightly wobbly so the shore looks natural. */
export function lakeE(x: number, z: number) {
  const dx = x - LAKE.x;
  const dz = z - LAKE.z;
  const s = Math.sin(LAKE.rot);
  const c = Math.cos(LAKE.rot);
  const u = dx * s + dz * c;
  const v = dx * c - dz * s;
  const phi = Math.atan2(v, u);
  const wobble = 1 + 0.06 * Math.sin(3 * phi + 1) + 0.04 * Math.sin(5 * phi + 2);
  return Math.sqrt((u / LAKE.a) ** 2 + (v / LAKE.b) ** 2) * wobble;
}

/** Smooth a polyline (uniform Catmull-Rom) into a denser one. */
function smoothPolyline(pts: [number, number][], per = 8): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < per; k++) {
      const t = k / per;
      const t2 = t * t;
      const t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/** The stream that leaves the lake and pours off the island's right-hand edge as a waterfall. */
export const RIVER: [number, number][] = smoothPolyline([
  [3.75, 2.25],
  [4.9, 2.0],
  [6.15, 2.35],
  [7.4, 2.05],
  [8.6, 1.72],
  [9.75, 1.55],
  [11.6, 1.38],
]);
export const RIVER_HALF_WIDTH = 0.39; // where the water meets the banks

const riverBox = (() => {
  const xs = RIVER.map((p) => p[0]);
  const zs = RIVER.map((p) => p[1]);
  return { x0: Math.min(...xs) - 1.5, x1: Math.max(...xs) + 1.5, z0: Math.min(...zs) - 1.5, z1: Math.max(...zs) + 1.5 };
})();

export function riverDistance(x: number, z: number) {
  if (x < riverBox.x0 || x > riverBox.x1 || z < riverBox.z0 || z > riverBox.z1) return Infinity;
  return polylineDistance(x, z, RIVER);
}

/** Where the river leaves the island: the top of the waterfall. */
export const WATERFALL = (() => {
  for (let i = 0; i < RIVER.length - 1; i++) {
    const [x, z] = RIVER[i + 1];
    if (Math.hypot(x, z) >= rimRadius(angleOf(x, z))) {
      const [px, pz] = RIVER[i];
      // Refine between the two samples.
      let lo = 0;
      let hi = 1;
      for (let k = 0; k < 20; k++) {
        const m = (lo + hi) / 2;
        const mx = mix(px, x, m);
        const mz = mix(pz, z, m);
        if (Math.hypot(mx, mz) >= rimRadius(angleOf(mx, mz))) hi = m;
        else lo = m;
      }
      const ex = mix(px, x, lo);
      const ez = mix(pz, z, lo);
      const len = Math.hypot(x - px, z - pz);
      return { x: ex, z: ez, dirX: (x - px) / len, dirZ: (z - pz) / len };
    }
  }
  throw new Error('River never reaches the edge');
})();

// ───────── levelled ground ─────────

export const LIGHTHOUSE = (() => {
  const [x, z] = fromPolar(LIGHTHOUSE_ANGLE, rimRadius(LIGHTHOUSE_ANGLE) - 0.95);
  return { x, z };
})();

type Pad = { x: number; z: number; r: number; y: number };
const PAD_BLEND = 0.9;

const PADS: Pad[] = [
  ...SPOTS.map((s) => ({ x: s.x, z: s.z, r: s.padR, y: baseHeight(s.x, s.z) })),
  { x: LIGHTHOUSE.x, z: LIGHTHOUSE.z, r: 0.75, y: baseHeight(LIGHTHOUSE.x, LIGHTHOUSE.z) },
];

/** Ground height at (x, z), including levelled building plots, the lake basin and the river channel. */
export function heightAt(x: number, z: number) {
  let h = baseHeight(x, z);
  for (const p of PADS) {
    const d = Math.hypot(x - p.x, z - p.z);
    if (d < p.r + PAD_BLEND) h = mix(p.y, h, smoothstep(p.r, p.r + PAD_BLEND, d));
  }
  const e = lakeE(x, z);
  if (e < 1.8) h = smin(h, WATER_Y - 0.42 + 0.5 * e * e, 0.14);
  const dr = riverDistance(x, z);
  if (dr < 1.3) h = smin(h, WATER_Y - 0.24 + 0.62 * (dr / 0.62) ** 2, 0.1);
  return h;
}

/** Height of a place's levelled plot (where its building stands). */
export const groundY = (x: number, z: number) => heightAt(x, z);

/** True if (x, z) is dry land comfortably inside the island's edge. */
export function isLand(x: number, z: number, margin = 0.5) {
  const r = Math.hypot(x, z);
  if (r > rimRadius(angleOf(x, z)) - margin) return false;
  return heightAt(x, z) > WATER_Y + 0.12;
}
