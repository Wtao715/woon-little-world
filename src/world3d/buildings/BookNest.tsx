// BookNest: a round timber-and-glass bookshop wrapped round the trunk of a great tree.
// Shelves of books show through the glazing; a planted roof, a small sign, and the tree's canopy above.

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Euler, Quaternion, Vector3, type Group } from 'three';
import type { V3 } from '../layout';
import { Merged } from '../Merged';
import { box, custom, cyl, lathe, type Part } from '../parts';
import type { MatKey } from '../materials';
import { rng } from '../math';
import { lumpy } from '../shapes';
import type { BuildingProps } from './types';

const BASE = 0.08;
const R = 1.22; // pavilion radius
const H = 0.86; // pavilion height
const DOOR = 0.32; // half-angle of the door opening (radians), at the front

const quat = new Quaternion();
const euler = new Euler();
const UP = new Vector3(0, 1, 0);
/** Rotation that turns a vertical cylinder to point along (x, y, z). */
function aim(x: number, y: number, z: number): V3 {
  quat.setFromUnitVectors(UP, new Vector3(x, y, z).normalize());
  euler.setFromQuaternion(quat);
  return [euler.x, euler.y, euler.z];
}

const BOOK_MATS: MatKey[] = ['blue', 'teal', 'gold', 'sage', 'timber', 'roofDark', 'paper', 'timberDark'];

function build(): Part[] {
  const p: Part[] = [];
  const rand = rng(7);
  // Plinth
  p.push(cyl('stone', 1.6, 1.64, BASE, [0, BASE / 2, 0], { segs: 56 }));
  // Round display table with a ring of books
  p.push(cyl('timber', 0.98, 0.98, 0.28, [0, BASE + 0.14, 0], { segs: 48, open: true }));
  p.push(cyl('wallPure', 1.0, 1.0, 0.03, [0, BASE + 0.295, 0], { segs: 48 }));
  const n = 46;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < DOOR + 0.08) continue;
    const h = 0.13 + rand() * 0.08;
    const w = 0.045 + rand() * 0.025;
    const lean = rand() < 0.12 ? 0.18 : 0;
    p.push(
      box(BOOK_MATS[Math.floor(rand() * BOOK_MATS.length)], [w, h, 0.12], [Math.sin(a) * 0.88, BASE + 0.31 + h / 2, Math.cos(a) * 0.88], [0, a, lean]),
    );
  }
  // Glazed wall with timber mullions, leaving a doorway at the front
  p.push(cyl('glass', R, R, H, [0, BASE + H / 2, 0], { segs: 56, open: true, thetaStart: DOOR, thetaLength: Math.PI * 2 - DOOR * 2 }));
  for (let i = 0; i < 16; i++) {
    const a = DOOR + (i / 15) * (Math.PI * 2 - DOOR * 2);
    p.push(box('timber', [0.045, H, 0.05], [Math.sin(a) * (R + 0.01), BASE + H / 2, Math.cos(a) * (R + 0.01)], [0, a, 0]));
  }
  p.push(cyl('timber', R + 0.03, R + 0.03, 0.09, [0, BASE + H - 0.03, 0], { segs: 56, open: true }));
  // Door: glass leaf in a dark frame
  const dz = Math.cos(DOOR) * R;
  p.push(box('glass', [0.5, 0.7, 0.02], [0, BASE + 0.35, dz - 0.02]));
  p.push(box('timberDark', [0.04, 0.74, 0.05], [-0.27, BASE + 0.37, dz - 0.02]));
  p.push(box('timberDark', [0.04, 0.74, 0.05], [0.27, BASE + 0.37, dz - 0.02]));
  // Roof: timber disc, white fascia and a planted top
  p.push(cyl('timber', 1.56, 1.52, 0.09, [0, BASE + H + 0.045, 0], { segs: 56 }));
  p.push(cyl('wallPure', 1.575, 1.575, 0.045, [0, BASE + H + 0.02, 0], { segs: 56, open: true }));
  p.push(cyl('leafDark', 1.46, 1.5, 0.05, [0, BASE + H + 0.115, 0], { segs: 56 }));
  // Sign above the door: an open book
  const sy = BASE + H + 0.27;
  p.push(box('timberDark', [0.04, 0.2, 0.04], [-0.26, sy - 0.12, 1.32]), box('timberDark', [0.04, 0.2, 0.04], [0.26, sy - 0.12, 1.32]));
  p.push(box('timber', [0.74, 0.24, 0.05], [0, sy, 1.33]));
  p.push(box('paper', [0.17, 0.12, 0.02], [-0.085, sy, 1.37], [0, 0.25, -0.12]));
  p.push(box('paper', [0.17, 0.12, 0.02], [0.085, sy, 1.37], [0, -0.25, 0.12]));
  p.push(box('gold', [0.02, 0.14, 0.03], [0, sy - 0.005, 1.385]));

  // The tree: trunk rising through the roof, with branches
  p.push(lathe('bark', [[0.38, 0], [0.33, 0.45], [0.28, 1.4], [0.24, 2.35], [0.19, 2.95], [0.06, 3.35], [0, 3.4]], [0, BASE, 0], 14));
  const branches: [number, number, number, number][] = [
    // angle, tilt, length, start height
    [0.6, 0.8, 1.15, 2.3],
    [2.4, 0.75, 1.05, 2.5],
    [-1.9, 0.85, 1.1, 2.4],
    [-0.4, 0.55, 0.9, 2.75],
  ];
  for (const [a, tilt, len, y0] of branches) {
    const dx = Math.sin(a) * Math.sin(tilt);
    const dy = Math.cos(tilt);
    const dz2 = Math.cos(a) * Math.sin(tilt);
    p.push(cyl('bark', 0.05, 0.11, len, [dx * len * 0.5, BASE + y0 + dy * len * 0.5, dz2 * len * 0.5], { segs: 8, rot: aim(dx, dy, dz2) }));
  }
  return p;
}

function buildCanopy(): Part[] {
  const blobs: [number, number, number, number, MatKey][] = [
    [0, 3.75, 0, 1.15, 'leaf'],
    [0.95, 3.4, 0.45, 0.82, 'leafDark'],
    [-0.9, 3.45, 0.35, 0.86, 'leaf'],
    [0.35, 3.3, -0.95, 0.85, 'leafDark'],
    [-0.5, 3.55, -0.8, 0.8, 'leaf'],
    [0.2, 4.3, 0.15, 0.78, 'leaf'],
    [0.85, 3.25, 1.15, 0.55, 'leaf'],
  ];
  return blobs.map(([x, y, z, r, mat], i) => custom(mat, lumpy(r, 3, i * 1.7 + 0.3, 0.1), [x, BASE + y, z], undefined, [1, 0.82, 1]));
}

export function BookNest({ animate, hovered, active }: BuildingProps) {
  const canopy = useRef<Group>(null);
  useFrame((state) => {
    const g = canopy.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    const k = animate ? (hovered || active ? 1.8 : 1) : 0;
    g.rotation.z = Math.sin(t * 0.7) * 0.012 * k;
    g.rotation.x = Math.sin(t * 0.55 + 1) * 0.01 * k;
  });
  return (
    <group>
      <Merged build={build} />
      <group ref={canopy} position={[0, 2.6, 0]}>
        <group position={[0, -2.6, 0]}>
          <Merged build={buildCanopy} />
        </group>
      </group>
    </group>
  );
}
