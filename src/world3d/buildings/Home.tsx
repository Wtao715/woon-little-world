// My Home: a modern pitched-roof house with timber cladding, a full-height window and a small garden.

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MeshStandardMaterial, Shape, type Mesh } from 'three';
import { Merged } from '../Merged';
import { block, box, cyl, extrude, sphere, type Part } from '../parts';
import { onSide, slats, windowZ } from './kit';
import type { BuildingProps } from './types';

const W = 2.1; // width (x)
const D = 1.6; // depth (z)
const H = 1.12; // wall height
const BASE = 0.08; // plinth top
const RISE = 0.6; // roof rise to the ridge
const PITCH = Math.atan2(RISE, D / 2);

function build(): Part[] {
  const p: Part[] = [];
  const top = BASE + H;
  // Plinth and terrace
  p.push(block('stoneDark', [2.75, BASE, 2.25], [0, 0, 0.1]));
  p.push(block('timber', [0.75, 0.05, 1.5], [1.48, 0, 0.05]));
  // Walls
  p.push(block('wall', [W, H, D], [0, BASE, 0]));
  // Gable ends (a triangular prism under the roof)
  const gable = new Shape();
  gable.moveTo(-D / 2, 0);
  gable.lineTo(D / 2, 0);
  gable.lineTo(0, RISE);
  gable.closePath();
  p.push(extrude('wall', gable, W, [0, top, 0], [0, -Math.PI / 2, 0]));
  // Roof: two slim slabs with deep overhangs
  const slope = Math.hypot(D / 2, RISE) + 0.24;
  const along = 0.12;
  for (const s of [1, -1]) {
    const cz = s * (D / 4 + along * Math.cos(PITCH)) + s * 0.022;
    const cy = top + RISE / 2 - along * Math.sin(PITCH) + 0.03;
    p.push(box('roof', [W + 0.36, 0.07, slope], [0, cy, cz], [s * PITCH, 0, 0]));
  }
  p.push(box('roofDark', [W + 0.38, 0.06, 0.08], [0, top + RISE + 0.02, 0]));
  // Chimney flue
  p.push(block('concrete', [0.2, 0.78, 0.2], [0.62, top + 0.05, -0.32]));
  p.push(block('frame', [0.24, 0.04, 0.24], [0.62, top + 0.83, -0.32]));

  // Front: blue door with a canopy, a big lit window, and a strip of timber cladding
  const fz = D / 2;
  p.push(block('blue', [0.4, 0.8, 0.04], [-0.55, BASE, fz + 0.01]));
  p.push(box('gold', [0.03, 0.03, 0.03], [-0.42, BASE + 0.42, fz + 0.04]));
  p.push(box('wallPure', [0.66, 0.05, 0.34], [-0.55, BASE + 0.92, fz + 0.15]));
  p.push(...windowZ(0.9, 0.74, [0.42, BASE + 0.55, fz + 0.005], { mullions: 1 }));
  p.push(...slats(0.28, H - 0.02, [-0.93, BASE + H / 2, fz + 0.012]));
  // Right side: fully clad in timber, with a tall window
  p.push(...onSide('right', [...slats(D - 0.02, H - 0.02, [0, BASE + H / 2, W / 2 + 0.012], 0.085)]));
  p.push(...onSide('right', windowZ(0.38, 0.78, [0.2, BASE + 0.55, W / 2 + 0.045])));
  // Left side: gable window and a lower window
  p.push(...onSide('left', windowZ(0.34, 0.34, [0, top + 0.22, W / 2 + 0.005], { lit: false })));
  p.push(...onSide('left', windowZ(0.62, 0.5, [-0.2, BASE + 0.55, W / 2 + 0.005], { mullions: 1 })));
  // Back: two windows
  p.push(...onSide('back', windowZ(0.5, 0.55, [-0.5, BASE + 0.6, fz + 0.005])));
  p.push(...onSide('back', windowZ(0.5, 0.55, [0.45, BASE + 0.6, fz + 0.005])));

  // Garden: low wall, hedge and a slim lamp
  p.push(block('wallPure', [0.95, 0.24, 0.09], [0.62, BASE, 1.13]));
  p.push(sphere('leafDark', 0.17, [-1.05, BASE + 0.14, 0.98], { scale: [1.3, 0.85, 1] }));
  p.push(sphere('leaf', 0.13, [-1.18, BASE + 0.12, 0.62], { scale: [1.2, 0.9, 1] }));
  p.push(sphere('leaf', 0.15, [1.05, BASE + 0.32, 1.12], { scale: [1.4, 0.8, 0.9] }));
  p.push(cyl('frame', 0.018, 0.018, 0.5, [-1.12, BASE + 0.25, 1.12], { segs: 8 }));
  p.push(box('glow', [0.07, 0.09, 0.07], [-1.12, BASE + 0.53, 1.12]));
  return p;
}

const puffMats = [0, 1, 2].map(
  () => new MeshStandardMaterial({ color: '#ffffff', roughness: 1, transparent: true, opacity: 0, depthWrite: false }),
);

export function Home({ animate }: BuildingProps) {
  const puffs = useRef<(Mesh | null)[]>([]);
  const chimneyTop = useMemo(() => BASE + H + 0.9, []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    puffs.current.forEach((m, i) => {
      if (!m) return;
      const life = animate ? (t * 0.16 + i / 3) % 1 : 0.35 + i * 0.2;
      m.position.set(0.62 + life * 0.25, chimneyTop + life * 0.85, -0.32 - life * 0.12);
      m.scale.setScalar(0.07 + life * 0.13);
      puffMats[i].opacity = Math.sin(life * Math.PI) * 0.5;
    });
  });

  return (
    <group>
      <Merged build={build} />
      {puffMats.map((mat, i) => (
        <mesh
          key={i}
          ref={(m) => {
            puffs.current[i] = m;
          }}
          material={mat}
        >
          <icosahedronGeometry args={[1, 1]} />
        </mesh>
      ))}
    </group>
  );
}
