// The floating island: grassy top, rocky underside and the stone footpath.

import { memo, useMemo } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import { BufferAttribute, BufferGeometry, Color, MeshStandardMaterial } from 'three';
import { TAU, clamp, mix, smoothstep } from './math';
import { PATH_HALF_WIDTH, PATH_RUNS } from './paths';
import { WATER_Y, heightAt, lakeE, rimRadius, riverDistance } from './terrain';

/** Rings of vertices from the centre to the edge. Ring k has 6k vertices, so triangles stay evenly sized. */
const RINGS = 52;
const EDGE_VERTS = 6 * RINGS;

const groundMat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0 });
const rockMat = new MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
const pathMat = new MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.92,
  polygonOffset: true,
  polygonOffsetFactor: -2,
  polygonOffsetUnits: -2,
});

// ───────── colours ─────────

const C = {
  grassDark: new Color('#8aa47f'),
  grass: new Color('#a0b993'),
  grassLight: new Color('#b7cba6'),
  meadowWarm: new Color('#c6caa0'),
  sand: new Color('#e0d4b6'),
  bed: new Color('#b4c3ae'),
  lip: new Color('#88a676'),
  soil: new Color('#a08a6c'),
  stones: ['#d9cdb6', '#cbbda3', '#e0d5c0', '#c0b096', '#d3c6ad'].map((c) => new Color(c)),
  path: new Color('#e9e0cf'),
  pathEdge: new Color('#d3c7b1'),
};

const tmp = new Color();

function groundColor(x: number, y: number, z: number, out: Color) {
  const n = 0.5 + 0.5 * Math.sin(x * 1.3 + z * 0.7) * Math.sin(z * 1.1 - x * 0.4 + 1.7);
  const t = clamp((y - 0.05) * 0.55 + n * 0.45, 0, 1);
  out.copy(C.grassDark).lerp(C.grass, smoothstep(0, 0.5, t)).lerp(C.grassLight, smoothstep(0.5, 1, t));
  // Sunny, warmer patches of meadow.
  const warm = 0.5 + 0.5 * Math.sin(x * 0.55 - 1.2) * Math.cos(z * 0.6 + 0.4);
  out.lerp(C.meadowWarm, smoothstep(0.75, 1, warm) * 0.45);
  // Sandy shore and bed, only round the lake and the stream (not the island's edge).
  const wet = Math.max(smoothstep(1.45, 1.1, lakeE(x, z)), smoothstep(1.05, 0.7, riverDistance(x, z)));
  if (wet > 0 && y < WATER_Y + 0.16) out.lerp(C.sand, wet * smoothstep(WATER_Y + 0.16, WATER_Y + 0.04, y));
  if (wet > 0 && y < WATER_Y - 0.04) out.lerp(C.bed, wet * smoothstep(WATER_Y - 0.04, WATER_Y - 0.2, y));
  return out;
}

// ───────── grassy top ─────────

/** Stitch two concentric rings of vertices together with triangles facing up. */
function zipper(idx: number[], a0: number, na: number, b0: number, nb: number) {
  if (na === 1) {
    for (let j = 0; j < nb; j++) idx.push(a0, b0 + j, b0 + ((j + 1) % nb));
    return;
  }
  let i = 0;
  let j = 0;
  while (i < na || j < nb) {
    const ia = a0 + (i % na);
    const jb = b0 + (j % nb);
    if (j < nb && (i >= na || (j + 1) / nb <= (i + 1) / na)) {
      idx.push(ia, jb, b0 + ((j + 1) % nb));
      j++;
    } else {
      idx.push(ia, jb, a0 + ((i + 1) % na));
      i++;
    }
  }
}

function buildTop() {
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const starts = [0];
  const counts = [1];
  const add = (x: number, z: number) => {
    const y = heightAt(x, z);
    pos.push(x, y, z);
    groundColor(x, y, z, tmp);
    col.push(tmp.r, tmp.g, tmp.b);
  };
  add(0, 0);
  for (let k = 1; k <= RINGS; k++) {
    const n = 6 * k;
    starts.push(pos.length / 3);
    counts.push(n);
    for (let j = 0; j < n; j++) {
      const a = (j / n) * TAU;
      const r = rimRadius(a) * (k / RINGS);
      add(r * Math.sin(a), r * Math.cos(a));
    }
  }
  for (let k = 1; k <= RINGS; k++) zipper(idx, starts[k - 1], counts[k - 1], starts[k], counts[k]);
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

// ───────── rocky underside ─────────

/** Each row of the cliff: radius (as a fraction of the edge), height, and how rugged it is. */
const PROFILE: { s: number; y: number | ((rim: number) => number); rough: number }[] = [
  { s: 1, y: (rim) => rim, rough: 0 },
  { s: 1.008, y: (rim) => rim - 0.07, rough: 0 },
  { s: 1.004, y: (rim) => rim - 0.17, rough: 0.01 },
  { s: 0.998, y: -0.3, rough: 0.02 },
  { s: 0.996, y: -0.7, rough: 0.08 },
  { s: 0.99, y: -1.15, rough: 0.16 },
  { s: 0.975, y: -1.7, rough: 0.24 },
  { s: 0.945, y: -2.3, rough: 0.32 },
  { s: 0.89, y: -2.95, rough: 0.38 },
  { s: 0.8, y: -3.6, rough: 0.4 },
  { s: 0.67, y: -4.3, rough: 0.38 },
  { s: 0.52, y: -4.95, rough: 0.32 },
  { s: 0.37, y: -5.55, rough: 0.25 },
  { s: 0.23, y: -6.1, rough: 0.17 },
  { s: 0.11, y: -6.6, rough: 0.09 },
];
const TIP_Y = -7.0;

const rockNoise = (a: number, y: number) =>
  0.55 * Math.sin(5 * a + y * 1.3 + 0.4) +
  0.35 * Math.sin(11 * a - y * 2.1 + 1.2) +
  0.25 * Math.sin(19 * a + y * 0.7 + 2.5) +
  0.2 * Math.sin(3 * a - y * 0.9);

function buildUnderside() {
  const n = EDGE_VERTS;
  const rows = PROFILE.length;
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j < n; j++) {
    const a = (j / n) * TAU;
    const R = rimRadius(a);
    const ex = R * Math.sin(a);
    const ez = R * Math.cos(a);
    const rimY = heightAt(ex, ez);
    let lastY = Infinity;
    PROFILE.forEach((row, k) => {
      const target = typeof row.y === 'function' ? row.y(rimY) : row.y;
      const y = Math.min(target, lastY - 0.05);
      lastY = y;
      const depth = clamp(-y / 7, 0, 1);
      const r = R * row.s + row.rough * rockNoise(a, y);
      // Let the lower rock drift off-centre so the tip is not perfectly symmetrical.
      const ox = 0.55 * depth * depth;
      const oz = -0.4 * depth * depth;
      pos.push(r * Math.sin(a) + ox, y + row.rough * 0.25 * Math.sin(7 * a + y), r * Math.cos(a) + oz);
      if (k === 0) groundColor(ex, rimY, ez, tmp);
      else if (k < 3) tmp.copy(C.lip);
      else if (k === 3) tmp.copy(C.soil);
      else {
        const band = Math.floor((y + 0.35 * Math.sin(3 * a + y)) * 1.7);
        tmp.copy(C.stones[((band % 5) + 5) % 5]);
        tmp.multiplyScalar(mix(1, 0.8, depth));
      }
      col.push(tmp.r, tmp.g, tmp.b);
    });
  }
  const tip = pos.length / 3;
  pos.push(0.55, TIP_Y, -0.4);
  tmp.copy(C.stones[3]).multiplyScalar(0.68);
  col.push(tmp.r, tmp.g, tmp.b);

  for (let j = 0; j < n; j++) {
    const a = j * rows;
    const b = ((j + 1) % n) * rows;
    for (let k = 0; k < rows - 1; k++) {
      // Faces point outwards.
      idx.push(a + k, a + k + 1, b + k);
      idx.push(b + k, a + k + 1, b + k + 1);
    }
    idx.push(a + rows - 1, tip, b + rows - 1);
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

// ───────── footpath ─────────

function buildPath() {
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const W = PATH_HALF_WIDTH;
  const across = [
    { o: -W, dy: -0.02, c: C.pathEdge },
    { o: -W + 0.05, dy: 0, c: C.path },
    { o: W - 0.05, dy: 0, c: C.path },
    { o: W, dy: -0.02, c: C.pathEdge },
  ];
  for (const run of PATH_RUNS) {
    const base = pos.length / 3;
    run.forEach(([x, z], i) => {
      const [px, pz] = run[Math.max(0, i - 1)];
      const [nx, nz] = run[Math.min(run.length - 1, i + 1)];
      const len = Math.hypot(nx - px, nz - pz) || 1;
      // Perpendicular to the direction of travel.
      const sx = (nz - pz) / len;
      const sz = -(nx - px) / len;
      const shade = 0.97 + 0.03 * Math.sin(i * 0.9);
      for (const v of across) {
        const vx = x + sx * v.o;
        const vz = z + sz * v.o;
        pos.push(vx, heightAt(vx, vz) + 0.04 + v.dy, vz);
        tmp.copy(v.c).multiplyScalar(shade);
        col.push(tmp.r, tmp.g, tmp.b);
      }
    });
    const m = across.length;
    for (let i = 0; i < run.length - 1; i++) {
      for (let k = 0; k < m - 1; k++) {
        const a = base + i * m + k;
        const b = base + (i + 1) * m + k;
        idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  // Make sure the path faces the sky whichever way it was stitched.
  const nrm = geo.getAttribute('normal');
  if (nrm.count && nrm.getY(0) < 0) {
    for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
    geo.setIndex(idx);
    geo.computeVertexNormals();
  }
  geo.computeBoundingSphere();
  return geo;
}

type Props = {
  /** Called for a click (not a drag) on open ground, with the point that was clicked. */
  onGroundClick: (x: number, z: number) => void;
};

export const Island = memo(function Island({ onGroundClick }: Props) {
  const top = useMemo(buildTop, []);
  const underside = useMemo(buildUnderside, []);
  const path = useMemo(buildPath, []);

  // The ground takes part in picking so that hills hide the buildings behind them.
  const stop = (e: ThreeEvent<PointerEvent>) => e.stopPropagation();
  const click = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta <= 6) onGroundClick(e.point.x, e.point.z);
  };

  return (
    <group>
      <mesh
        geometry={top}
        material={groundMat}
        receiveShadow
        userData={{ ground: true }}
        onPointerMove={stop}
        onPointerOver={stop}
        onClick={click}
      />
      <mesh geometry={underside} material={rockMat} receiveShadow />
      <mesh geometry={path} material={pathMat} receiveShadow />
    </group>
  );
});
