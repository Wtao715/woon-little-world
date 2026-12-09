// The footpath: one smooth loop round the island that passes every front door,
// with a gap where it crosses the river (a footbridge spans it).

import { CatmullRomCurve3, Vector3 } from 'three';
import { SPOTS, doorPoint } from './layout';
import { DEG, TAU, angleOf, fromPolar, polylineDistance } from './math';
import { RIVER_HALF_WIDTH, riverDistance } from './terrain';

export const PATH_HALF_WIDTH = 0.3;

const control = (() => {
  const pts = SPOTS.map((s) => {
    const [x, z] = doorPoint(s);
    return { a: angleOf(x, z), x, z };
  }).sort((p, q) => p.a - q.a);
  // Where two doors are far apart, add a waypoint so the path keeps a gentle curve inside the edge.
  const out: { a: number; x: number; z: number }[] = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % pts.length];
    out.push(p);
    let gap = q.a - p.a;
    if (gap <= 0) gap += TAU;
    if (gap > 50 * DEG) {
      const a = p.a + gap / 2;
      const [x, z] = fromPolar(a, 8.15);
      out.push({ a, x, z });
    }
  }
  return out;
})();

/** Evenly spaced points round the whole loop (closed: the last point joins the first). */
export const PATH_LOOP: [number, number][] = (() => {
  const curve = new CatmullRomCurve3(
    control.map((p) => new Vector3(p.x, 0, p.z)),
    true,
    'centripetal',
  );
  return curve.getSpacedPoints(440).slice(0, -1).map((v) => [v.x, v.z] as [number, number]);
})();

const crossesRiver = ([x, z]: [number, number]) => riverDistance(x, z) < RIVER_HALF_WIDTH + 0.5;

/** The path split into runs of dry ground (the river crossing is left out). */
export const PATH_RUNS: [number, number][][] = (() => {
  const n = PATH_LOOP.length;
  const start = PATH_LOOP.findIndex((p, i) => !crossesRiver(p) && crossesRiver(PATH_LOOP[(i + n - 1) % n]));
  const s0 = start < 0 ? 0 : start;
  const runs: [number, number][][] = [];
  let run: [number, number][] = [];
  for (let k = 0; k <= n; k++) {
    const p = PATH_LOOP[(s0 + k) % n];
    if (crossesRiver(p)) {
      if (run.length > 1) runs.push(run);
      run = [];
    } else run.push(p);
  }
  if (run.length > 1) runs.push(run);
  return runs;
})();

/** The footbridge over the river: centre, direction and span. */
export const BRIDGE = (() => {
  const n = PATH_LOOP.length;
  let a = -1;
  let b = -1;
  for (let i = 0; i < n; i++) {
    const here = crossesRiver(PATH_LOOP[i]);
    const prev = crossesRiver(PATH_LOOP[(i + n - 1) % n]);
    if (here && !prev) a = (i + n - 1) % n;
    if (!here && prev) b = i;
  }
  if (a < 0 || b < 0) return null;
  const [ax, az] = PATH_LOOP[a];
  const [bx, bz] = PATH_LOOP[b];
  return {
    x: (ax + bx) / 2,
    z: (az + bz) / 2,
    yaw: Math.atan2(bx - ax, bz - az),
    span: Math.hypot(bx - ax, bz - az) + 0.25,
  };
})();

const CLOSED_LOOP = [...PATH_LOOP, PATH_LOOP[0]];
export const pathDistance = (x: number, z: number) => polylineDistance(x, z, CLOSED_LOOP);
