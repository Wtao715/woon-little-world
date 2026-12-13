// Automation Office: a sawtooth-roof workshop with solar panels, two meshing gears on its side wall,
// and a spreadsheet-like grid window whose cells light up in sequence.

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BoxGeometry, Color, ExtrudeGeometry, InstancedMesh, MeshBasicMaterial, Object3D, Path, Shape, type Mesh } from 'three';
import { Merged } from '../Merged';
import { MAT } from '../materials';
import { block, box, extrude, sphere, type Part } from '../parts';
import { onSide, windowZ } from './kit';
import type { BuildingProps } from './types';

const BASE = 0.08;
const W = 2.6;
const D = 1.8;
const H = 0.95;
const TOP = BASE + H;
const TOOTH = W / 3;
const RISE = 0.42;

const GRID = { cols: 4, rows: 3, w: 1.24, h: 0.6, x: 0.32, y: BASE + 0.52 };

function build(): Part[] {
  const p: Part[] = [];
  p.push(block('stoneDark', [3.05, BASE, 2.35], [0, 0, 0.12]));
  p.push(block('wall', [W, H, D], [0, BASE, 0]));
  // Sawtooth roof: three ridges, each with clerestory glazing and solar panels on the slope
  const slope = Math.hypot(TOOTH, RISE);
  const ang = Math.atan2(RISE, TOOTH);
  for (let i = 0; i < 3; i++) {
    const x0 = -W / 2 + i * TOOTH;
    const tri = new Shape();
    tri.moveTo(0, 0);
    tri.lineTo(TOOTH, 0);
    tri.lineTo(0, RISE);
    tri.closePath();
    p.push(extrude('roof', tri, D + 0.06, [x0, TOP, 0]));
    p.push(box('glass', [0.012, RISE - 0.06, D - 0.12], [x0 - 0.008, TOP + RISE / 2, 0]));
    p.push(box('window', [0.006, RISE - 0.1, D - 0.2], [x0 + 0.004, TOP + RISE / 2 - 0.02, 0]));
    const cx = x0 + TOOTH / 2 + Math.sin(ang) * 0.02;
    const cy = TOP + RISE / 2 + Math.cos(ang) * 0.02;
    p.push(box('solar', [slope * 0.84, 0.02, D - 0.3], [cx, cy, 0], [0, 0, -ang]));
    for (let k = -1; k <= 1; k++) {
      p.push(box('metal', [slope * 0.84, 0.024, 0.012], [cx, cy, k * 0.25 + 0.1], [0, 0, -ang]));
    }
  }
  p.push(box('wallPure', [W + 0.06, 0.05, D + 0.08], [0, TOP + 0.01, 0]));

  // Front: door with canopy and the big grid window
  const fz = D / 2;
  p.push(...windowZ(0.44, 0.72, [-0.82, BASE + 0.37, fz], { see: false, mullions: 1 }));
  p.push(box('wallPure', [0.7, 0.05, 0.36], [-0.82, BASE + 0.8, fz + 0.17]));
  p.push(box('frame', [GRID.w + 0.04, GRID.h + 0.04, 0.008], [GRID.x, GRID.y, fz + 0.004]));
  p.push(...windowZ(GRID.w, GRID.h, [GRID.x, GRID.y, fz + 0.022], { see: true }));
  // Other sides
  p.push(...onSide('right', windowZ(0.9, 0.5, [0, BASE + 0.55, W / 2])));
  p.push(...onSide('back', windowZ(0.7, 0.5, [-0.6, BASE + 0.55, fz], { mullions: 1 })));
  p.push(...onSide('back', windowZ(0.7, 0.5, [0.6, BASE + 0.55, fz], { mullions: 1 })));
  p.push(...onSide('left', windowZ(0.3, 0.36, [0.68, BASE + 0.62, W / 2], { lit: false })));
  // Gear backplate on the left wall
  p.push(...onSide('left', [box('wallPure', [1.15, 0.84, 0.03], [-0.12, BASE + 0.52, W / 2 + 0.015])]));
  // Planting and a parcel trolley by the door
  p.push(sphere('leaf', 0.16, [-1.35, BASE + 0.14, 1.0], { scale: [1.2, 0.9, 1] }));
  p.push(block('timber', [0.26, 0.2, 0.22], [1.25, BASE, 1.05]));
  p.push(block('timber', [0.2, 0.15, 0.18], [1.25, BASE + 0.2, 1.05], [0, 0.4, 0]));
  return p;
}

function gearShape(rOuter: number, rInner: number, teeth: number, hole: number) {
  const s = new Shape();
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const pts: [number, number][] = [
      [a0, rInner],
      [a0 + step * 0.12, rOuter],
      [a0 + step * 0.44, rOuter],
      [a0 + step * 0.56, rInner],
    ];
    pts.forEach(([a, r], k) => {
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0 && k === 0) s.moveTo(x, y);
      else s.lineTo(x, y);
    });
  }
  s.closePath();
  const h = new Path();
  h.absarc(0, 0, hole, 0, Math.PI * 2, true);
  s.holes.push(h);
  return s;
}

function gearGeometry(r: number, teeth: number) {
  const g = new ExtrudeGeometry(gearShape(r, r - 0.07, teeth, r * 0.28), {
    depth: 0.05,
    bevelEnabled: true,
    bevelSize: 0.008,
    bevelThickness: 0.008,
    bevelSegments: 1,
    curveSegments: 12,
  });
  g.translate(0, 0, -0.025);
  return g;
}

const cellMat = new MeshBasicMaterial({ toneMapped: false });
const CELL_BASE = new Color('#dfe9dc');
const CELL_ON = new Color('#86b881');
const CELL_GOLD = new Color('#e8c27e');

export function AutomationOffice({ animate, hovered, active }: BuildingProps) {
  const big = useRef<Mesh>(null);
  const small = useRef<Mesh>(null);
  const cells = useRef<InstancedMesh>(null);
  const bigGeo = useMemo(() => gearGeometry(0.34, 12), []);
  const smallGeo = useMemo(() => gearGeometry(0.23, 8), []);
  const cellGeo = useMemo(() => new BoxGeometry(GRID.w / GRID.cols - 0.03, GRID.h / GRID.rows - 0.03, 0.006), []);
  const count = GRID.cols * GRID.rows;

  useEffect(() => {
    const m = cells.current;
    if (!m) return;
    const o = new Object3D();
    for (let r = 0; r < GRID.rows; r++) {
      for (let c = 0; c < GRID.cols; c++) {
        const i = r * GRID.cols + c;
        o.position.set(
          GRID.x - GRID.w / 2 + (c + 0.5) * (GRID.w / GRID.cols),
          GRID.y + GRID.h / 2 - (r + 0.5) * (GRID.h / GRID.rows),
          D / 2 + 0.011,
        );
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
        m.setColorAt(i, CELL_BASE);
      }
    }
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, []);

  const tmp = useMemo(() => new Color(), []);
  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const speed = hovered || active ? 1.9 : 0.55;
    if (animate && big.current && small.current) {
      big.current.rotation.z += dt * speed;
      small.current.rotation.z -= dt * speed * (12 / 8);
    }
    const m = cells.current;
    if (!m) return;
    // A highlight steps through the cells like a macro filling a sheet.
    const pos = animate ? (t * (hovered || active ? 4 : 1.6)) % count : -10;
    for (let i = 0; i < count; i++) {
      const d = (pos - i + count) % count;
      const glow = d < 1 ? 1 : Math.max(0, 1 - (d - 1) / 3);
      tmp.copy(CELL_BASE).lerp(i % 5 === 3 ? CELL_GOLD : CELL_ON, glow * 0.9);
      m.setColorAt(i, tmp);
    }
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });

  return (
    <group>
      <Merged build={build} />
      <instancedMesh ref={cells} args={[cellGeo, cellMat, count]} />
      <group position={[-W / 2 - 0.07, BASE + 0.46, 0.06]} rotation-y={-Math.PI / 2}>
        <mesh ref={big} geometry={bigGeo} material={MAT.sage} castShadow />
        <mesh geometry={hubGeo} material={MAT.wallPure} position-z={0.03} />
      </group>
      <group position={[-W / 2 - 0.07, BASE + 0.7, -0.38]} rotation-y={-Math.PI / 2}>
        <mesh ref={small} geometry={smallGeo} material={MAT.gold} castShadow rotation-z={0.2} />
        <mesh geometry={hubGeo} material={MAT.wallPure} position-z={0.03} />
      </group>
    </group>
  );
}

const hubGeo = new BoxGeometry(0.07, 0.07, 0.03);
