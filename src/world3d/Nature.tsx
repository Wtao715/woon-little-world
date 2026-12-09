// Trees, shrubs, rocks, flowers and path lamps.
//
// Each kind is drawn with instancing: hundreds of copies of one shape in a single GPU draw call,
// each with its own position, size and slight colour variation. Placement uses a seeded random
// generator so the island is identical on every visit.

import { memo, useLayoutEffect, useMemo, useRef } from 'react';
import {
  BoxGeometry,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DodecahedronGeometry,
  Euler,
  IcosahedronGeometry,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Vector2,
  Vector3,
  type Material,
} from 'three';
import { SPOTS, doorPoint } from './layout';
import { MAT } from './materials';
import { DEG, TAU, angleOf, fromPolar, rng } from './math';
import { BRIDGE, PATH_LOOP, pathDistance } from './paths';
import { LIGHTHOUSE, WATERFALL, heightAt, isLand, lakeE, rimRadius, riverDistance } from './terrain';
import { lumpy } from './shapes';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type Inst = { x: number; y: number; z: number; sx: number; sy: number; sz: number; ry: number; color?: string };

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

// ───────── shapes ─────────

/** A tree crown made of a few overlapping soft blobs: [radius, x, y, z] each. */
function crown(seed: number, blobs: [number, number, number, number][]) {
  const parts = blobs.map(([r, x, y, z], i) => lumpy(r, 2, seed + i * 1.37, 0.12).translate(x, y, z));
  const geo = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  return geo;
}

const geos = {
  /** orchard trees: one neat round crown */
  canopy: lumpy(1, 2, 4.2, 0.13),
  /** woodland trees: two irregular crown shapes, so neighbours never look identical */
  crownWide: crown(4.2, [
    [0.8, 0, 0.08, 0],
    [0.6, 0.5, -0.16, 0.18],
    [0.56, -0.42, -0.12, -0.3],
    [0.5, -0.08, 0.44, 0.26],
  ]),
  crownTall: crown(7.7, [
    [0.7, 0, -0.1, 0],
    [0.58, 0.1, 0.48, -0.06],
    [0.5, -0.38, -0.24, 0.2],
    [0.42, 0.34, -0.3, -0.24],
  ]),
  trunk: new CylinderGeometry(0.045, 0.07, 1, 6).translate(0, 0.5, 0),
  cypress: new LatheGeometry(
    [
      [0, 0],
      [0.2, 0.12],
      [0.27, 0.5],
      [0.24, 0.95],
      [0.15, 1.35],
      [0.05, 1.6],
      [0, 1.68],
    ].map(([r, y]) => new Vector2(r, y)),
    10,
  ),
  shrub: lumpy(1, 1, 2.2, 0.16),
  rock: new DodecahedronGeometry(1, 0),
  flower: new IcosahedronGeometry(0.03, 0),
  post: new CylinderGeometry(0.016, 0.022, 0.62, 6).translate(0, 0.31, 0),
  lampHead: new BoxGeometry(0.075, 0.1, 0.075).translate(0, 0.66, 0),
  lampCap: new BoxGeometry(0.11, 0.02, 0.11).translate(0, 0.72, 0),
};

const mats = {
  leaf: new MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 }),
  // (A plain dodecahedron already has one flat normal per face, so no flatShading flag is needed:
  // each extra shader variant costs compile time on first load.)
  rock: new MeshStandardMaterial({ color: '#ffffff', roughness: 1 }),
  flower: new MeshStandardMaterial({ color: '#ffffff', roughness: 0.7 }),
};

// ───────── instanced layer ─────────

type LayerProps = {
  geometry: BufferGeometry;
  material: Material;
  items: Inst[];
  /** Raise each instance by its height scale × this amount (to seat lathe shapes etc.). */
  lift?: number;
  castShadow?: boolean;
  receiveShadow?: boolean;
};

function Layer({ geometry, material, items, lift = 0, castShadow = true, receiveShadow = false }: LayerProps) {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const mat4 = new Matrix4();
    const q = new Quaternion();
    const e = new Euler();
    const c = new Color();
    items.forEach((it, i) => {
      e.set(0, it.ry, 0);
      q.setFromEuler(e);
      mat4.compose(new Vector3(it.x, it.y + lift * it.sy, it.z), q, new Vector3(it.sx, it.sy, it.sz));
      m.setMatrixAt(i, mat4);
      if (it.color) m.setColorAt(i, c.set(it.color));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }, [items, lift]);
  if (!items.length) return null;
  return (
    <instancedMesh
      ref={ref}
      args={[geometry, material, items.length]}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
    />
  );
}

export const Nature = memo(function Nature() {
  const { orchard, trees, cypress, shrubs, rocks, flowers } = useMemo(scatter, []);
  const lampList = useMemo(lamps, []);
  // Trunks share the tree placements; crowns sit on top of them.
  const { trunks, round, wide, tall } = useMemo(() => {
    const crownAt = (t: Inst) => ({ ...t, y: t.y + t.sy * 1.1 + t.sy * 0.55 });
    return {
      trunks: [...orchard, ...trees].map((t) => ({ ...t, sx: 1, sz: 1, sy: t.sy * 1.1, color: undefined })),
      round: orchard.map(crownAt),
      wide: trees.filter((_, i) => i % 2 === 0).map(crownAt),
      tall: trees.filter((_, i) => i % 2 === 1).map(crownAt),
    };
  }, [orchard, trees]);
  return (
    <group>
      <Layer geometry={geos.trunk} material={MAT.bark} items={trunks} />
      <Layer geometry={geos.canopy} material={mats.leaf} items={round} receiveShadow />
      <Layer geometry={geos.crownWide} material={mats.leaf} items={wide} receiveShadow />
      <Layer geometry={geos.crownTall} material={mats.leaf} items={tall} receiveShadow />
      <Layer geometry={geos.cypress} material={mats.leaf} items={cypress} receiveShadow />
      <Layer geometry={geos.shrub} material={mats.leaf} items={shrubs} receiveShadow />
      <Layer geometry={geos.rock} material={mats.rock} items={rocks} receiveShadow />
      <Layer geometry={geos.flower} material={mats.flower} items={flowers} castShadow={false} />
      <Layer geometry={geos.post} material={MAT.frame} items={lampList} />
      <Layer geometry={geos.lampHead} material={MAT.glow} items={lampList} castShadow={false} />
      <Layer geometry={geos.lampCap} material={MAT.frame} items={lampList} />
    </group>
  );
});
