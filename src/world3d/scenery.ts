// Where the scenery stands: trees, shrubs, rocks, flowers, path lamps and benches.
//
// Placement only (plain numbers, no meshes). It is shared by the components that draw the scenery
// (Nature, Landmarks) and by the character's navigation, so the obstacles it walks round always match
// what is on screen. Placement uses a seeded random generator, so the island is identical on every visit.

import { SPOTS, doorPoint } from './layout';
import { DEG, TAU, angleOf, fromPolar, rng } from './math';
import { BRIDGE, PATH_LOOP, pathDistance } from './paths';
import { LIGHTHOUSE, WATERFALL, heightAt, isLand, lakeE, rimRadius, riverDistance } from './terrain';

export type Inst = { x: number; y: number; z: number; sx: number; sy: number; sz: number; ry: number; color?: string };

// ───────── where things may grow ─────────

const DOORS = SPOTS.map((s) => doorPoint(s));

function clearOf(x: number, z: number, clearance: number) {
  if (!isLand(x, z, 0.55)) return false;
  for (const s of SPOTS) if (Math.hypot(x - s.x, z - s.z) < s.padR + 0.35 + clearance) return false;
  if (pathDistance(x, z) < 0.5 + clearance) return false;
  if (riverDistance(x, z) < 0.75 + clearance) return false;
  if (lakeE(x, z) < 1.2) return false;
  if (Math.hypot(x - LIGHTHOUSE.x, z - LIGHTHOUSE.z) < 1.3 + clearance) return false;
  if (Math.hypot(x - WATERFALL.x, z - WATERFALL.z) < 1.2) return false;
  return true;
}

const ORCHARD = (() => {
  const a = 138 * DEG;
  const [cx, cz] = fromPolar(a, 6.9);
  const pts: [number, number][] = [];
  for (let i = -1; i <= 1; i++) {
    for (let j = -1.5; j <= 1.5; j++) {
      // rows run round the island
      const u = i * 0.78;
      const v = j * 0.78;
      pts.push([cx + u * Math.sin(a) + v * Math.cos(a), cz + u * Math.cos(a) - v * Math.sin(a)]);
    }
  }
  return pts;
})();

function scatter() {
  const rand = rng(11);
  const orchard: Inst[] = [];
  const trees: Inst[] = [];
  const cypress: Inst[] = [];
  const shrubs: Inst[] = [];
  const rocks: Inst[] = [];
  const flowers: Inst[] = [];
  const leafTones = ['#8ea883', '#7f9b75', '#9bb38c', '#71906a', '#a5b996', '#869f86'];
  const taken: [number, number, number][] = [];
  const free = (x: number, z: number, r: number) => taken.every(([tx, tz, tr]) => Math.hypot(x - tx, z - tz) > r + tr);
  const randomPoint = () => {
    const a = rand() * TAU;
    const r = Math.sqrt(rand()) * (rimRadius(a) - 0.6);
    return fromPolar(a, r);
  };

  // Orchard rows behind the Security Lab
  for (const [x, z] of ORCHARD) {
    if (!clearOf(x, z, 0.1)) continue;
    const s = 0.34 + rand() * 0.06;
    orchard.push({ x, y: heightAt(x, z), z, sx: s, sy: s * 0.95, sz: s, ry: rand() * TAU, color: '#a2b98c' });
    taken.push([x, z, 0.35]);
  }

  // Woodland: denser towards the back and the edges, open in the middle so buildings stay visible.
  let tries = 0;
  while (trees.length < 44 && tries++ < 4000) {
    const [x, z] = randomPoint();
    const r = Math.hypot(x, z);
    const back = -z / 10; // 1 at the back, -1 at the front
    // Trees gather towards the edge (framing the island) and thin out in the middle.
    const want = 0.12 + 0.3 * Math.max(0, back) + 0.9 * Math.max(0, r / 10 - 0.62);
    if (rand() > want) continue;
    if (!clearOf(x, z, 0.4) || !free(x, z, 0.5)) continue;
    const s = 0.4 + rand() * 0.26;
    trees.push({ x, y: heightAt(x, z), z, sx: s, sy: s * (0.9 + rand() * 0.25), sz: s, ry: rand() * TAU, color: leafTones[Math.floor(rand() * leafTones.length)] });
    taken.push([x, z, s * 0.8]);
  }
  tries = 0;
  while (cypress.length < 20 && tries++ < 4000) {
    const [x, z] = randomPoint();
    if (!clearOf(x, z, 0.15) || !free(x, z, 0.25)) continue;
    const s = 0.75 + rand() * 0.45;
    cypress.push({ x, y: heightAt(x, z) - 0.02, z, sx: s, sy: s * (0.9 + rand() * 0.35), sz: s, ry: rand() * TAU, color: rand() > 0.5 ? '#6a8762' : '#77906c' });
    taken.push([x, z, 0.28 * s]);
  }
  tries = 0;
  while (shrubs.length < 70 && tries++ < 5000) {
    const [x, z] = randomPoint();
    if (!clearOf(x, z, -0.25) || !free(x, z, 0.12)) continue;
    const s = 0.14 + rand() * 0.16;
    shrubs.push({ x, y: heightAt(x, z), z, sx: s * 1.3, sy: s * 0.8, sz: s * 1.2, ry: rand() * TAU, color: leafTones[Math.floor(rand() * leafTones.length)] });
    taken.push([x, z, s]);
  }
  // Rocks: some along the edge, some by the water
  tries = 0;
  while (rocks.length < 30 && tries++ < 3000) {
    const a = rand() * TAU;
    const edge = rand() < 0.65;
    const r = edge ? rimRadius(a) - 0.55 - rand() * 0.5 : Math.sqrt(rand()) * (rimRadius(a) - 1);
    const [x, z] = fromPolar(a, r);
    const nearWater = riverDistance(x, z) < 1.1 || (lakeE(x, z) > 1.0 && lakeE(x, z) < 1.35);
    if (!edge && !nearWater) continue;
    if (!isLand(x, z, 0.35) || pathDistance(x, z) < 0.55 || !free(x, z, 0.1)) continue;
    if (SPOTS.some((s) => Math.hypot(x - s.x, z - s.z) < s.padR + 0.3)) continue;
    const s = 0.1 + rand() * 0.16;
    rocks.push({ x, y: heightAt(x, z) + s * 0.25, z, sx: s * (1 + rand() * 0.6), sy: s * 0.7, sz: s, ry: rand() * TAU, color: rand() > 0.5 ? '#cdbfa7' : '#bdb09a' });
  }
  // Wildflowers in small drifts
  const tones = ['#f6f0e1', '#e8b86d', '#d9a090', '#b3a6d6', '#fbf7ee', '#9fc0e4'];
  tries = 0;
  let drifts = 0;
  while (drifts < 30 && tries++ < 2000) {
    const [cx, cz] = randomPoint();
    if (!clearOf(cx, cz, 0)) continue;
    drifts++;
    const tone = tones[Math.floor(rand() * tones.length)];
    for (let i = 0; i < 7; i++) {
      const x = cx + (rand() - 0.5) * 0.7;
      const z = cz + (rand() - 0.5) * 0.7;
      if (!clearOf(x, z, -0.3)) continue;
      flowers.push({ x, y: heightAt(x, z) + 0.035, z, sx: 1, sy: 1, sz: 1, ry: 0, color: tone });
    }
  }
  return { orchard, trees, cypress, shrubs, rocks, flowers };
}

function lamps(): Inst[] {
  const out: Inst[] = [];
  let since = 99;
  for (let i = 0; i < PATH_LOOP.length; i++) {
    const [x, z] = PATH_LOOP[i];
    since++;
    if (since < 30) continue;
    const [nx, nz] = PATH_LOOP[(i + 1) % PATH_LOOP.length];
    const len = Math.hypot(nx - x, nz - z) || 1;
    // Offset to the outside of the loop.
    let ox = (nz - z) / len;
    let oz = -(nx - x) / len;
    if (ox * x + oz * z < 0) {
      ox = -ox;
      oz = -oz;
    }
    const lx = x + ox * 0.5;
    const lz = z + oz * 0.5;
    if (DOORS.some(([dx, dz]) => Math.hypot(lx - dx, lz - dz) < 1.0)) continue;
    if (BRIDGE && Math.hypot(lx - BRIDGE.x, lz - BRIDGE.z) < 1.2) continue;
    if (!isLand(lx, lz, 0.3) || riverDistance(lx, lz) < 0.7) continue;
    out.push({ x: lx, y: heightAt(lx, lz), z: lz, sx: 1, sy: 1, sz: 1, ry: angleOf(ox, oz) });
    since = 0;
  }
  return out;
}

let scattered: ReturnType<typeof scatter> | null = null;
/** Orchard, woodland, cypresses, shrubs, rocks and wildflowers (worked out once, then shared). */
export const getScatter = () => (scattered ??= scatter());

let lampList: Inst[] | null = null;
/** Lamp posts along the footpath (worked out once, then shared). */
export const getLamps = () => (lampList ??= lamps());

export type BenchSpot = { x: number; y: number; z: number; /** turned to face outwards (local +Z) */ yaw: number };

function benches(): BenchSpot[] {
  // A bench beside the path at a few scenic points: by the lake, the orchard and the lighthouse.
  const marks = [52, 140, 205, 300].map((deg) => {
    // nearest path point to that bearing
    let best = PATH_LOOP[0];
    let bestD = Infinity;
    for (const pt of PATH_LOOP) {
      const d = Math.abs(Math.atan2(Math.sin(Math.atan2(pt[0], pt[1]) - deg * DEG), Math.cos(Math.atan2(pt[0], pt[1]) - deg * DEG)));
      if (d < bestD) {
        bestD = d;
        best = pt;
      }
    }
    return best;
  });
  return marks.map(([px, pz]) => {
    const a = Math.atan2(px, pz);
    // Just inside the path, facing outwards to the view.
    const [x, z] = fromPolar(a, Math.hypot(px, pz) - 0.62);
    return { x, y: heightAt(x, z), z, yaw: a };
  });
}

let benchList: BenchSpot[] | null = null;
/** The four path benches (worked out once, then shared). */
export const getBenches = () => (benchList ??= benches());

/** Height of the footbridge where it meets the banks; its deck arches up to 0.2 above this in the middle. */
export function bridgeBaseY() {
  if (!BRIDGE) return 0;
  const dx = Math.sin(BRIDGE.yaw) * (BRIDGE.span / 2);
  const dz = Math.cos(BRIDGE.yaw) * (BRIDGE.span / 2);
  return Math.max(heightAt(BRIDGE.x - dx, BRIDGE.z - dz), heightAt(BRIDGE.x + dx, BRIDGE.z + dz)) + 0.02;
}
