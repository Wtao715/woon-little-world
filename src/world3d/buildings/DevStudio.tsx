// Dev Studio: a two-storey studio. Glass ground floor with glowing screens, a white upper floor that
// cantilevers over the entrance with a ribbon window, and a </> sign on the roof.

import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { MeshStandardMaterial } from 'three';
import { Merged } from '../Merged';
import { block, box, cyl, mergeParts, sphere, type Part } from '../parts';
import { onSide, windowZ } from './kit';
import type { BuildingProps } from './types';

const BASE = 0.08;
const G = 0.92; // ground-floor height
const U = 0.92; // upper-floor height

const screenMat = new MeshStandardMaterial({
  color: '#dcefff',
  emissive: '#7fbcf5',
  emissiveIntensity: 0.9,
  roughness: 0.4,
});

function build(): Part[] {
  const p: Part[] = [];
  const up = BASE + G + 0.05;
  // Plinth
  p.push(block('stoneDark', [3.05, BASE, 2.45], [0, 0, 0.12]));
  // Ground floor: solid core at the back, glass to the front
  p.push(block('concrete', [2.7, G, 0.9], [0.05, BASE, -0.4]));
  p.push(block('concrete', [0.55, G, 0.8], [-1.0, BASE, 0.35]));
  p.push(...windowZ(2.05, G - 0.08, [0.4, BASE + G / 2, 0.55], { mullions: 4, see: true }));
  p.push(block('wall', [2.0, 0.02, 0.9], [0.4, BASE, 0.1])); // floor inside
  // Desks with screens behind the glass
  for (const x of [-0.25, 0.4, 1.05]) {
    p.push(block('wallPure', [0.46, 0.03, 0.28], [x, BASE + 0.36, 0.2]));
    p.push(block('frame', [0.03, 0.36, 0.03], [x, BASE, 0.2]));
    p.push(box('frame', [0.32, 0.21, 0.03], [x, BASE + 0.54, 0.12]));
  }
  // Slim columns under the cantilever
  for (const x of [-0.95, 1.35]) p.push(cyl('frame', 0.035, 0.035, G + 0.05, [x, BASE + (G + 0.05) / 2, 1.0], { segs: 10 }));
  // Floor slab and upper floor
  p.push(block('wallPure', [3.0, 0.07, 2.0], [0.2, BASE + G, 0.12]));
  p.push(block('wall', [2.9, U, 1.9], [0.2, up, 0.12]));
  // Ribbon window across the front of the upper floor
  p.push(...windowZ(2.6, 0.42, [0.2, up + 0.48, 1.075], { mullions: 7 }));
  // Side ribbon (right), and windows to the back and left
  p.push(...onSide('right', windowZ(1.5, 0.42, [-0.1, up + 0.48, 1.66])));
  p.push(...onSide('left', windowZ(1.1, 0.42, [0.1, up + 0.48, 1.26])));
  p.push(...onSide('back', windowZ(1.9, 0.38, [-0.2, up + 0.48, 0.84], { mullions: 3 })));
  p.push(...onSide('back', windowZ(1.2, 0.5, [0.0, BASE + 0.5, 0.86])));
  // Roof: parapet edge and plant room
  const roof = up + U;
  p.push(block('wallPure', [3.0, 0.07, 2.0], [0.2, roof, 0.12]));
  p.push(block('concrete', [0.6, 0.26, 0.5], [0.9, roof + 0.07, -0.35]));
  p.push(block('metal', [0.22, 0.12, 0.22], [0.5, roof + 0.07, -0.45]));
  // The </> sign standing on the roof
  const sy = roof + 0.07;
  p.push(block('frame', [0.04, 0.12, 0.04], [-0.95, sy, 0.75]));
  p.push(block('frame', [0.04, 0.12, 0.04], [-0.35, sy, 0.75]));
  p.push(box('wallPure', [0.86, 0.34, 0.05], [-0.65, sy + 0.29, 0.75]));
  const cz = 0.79;
  const cy = sy + 0.29;
  const bar = (x: number, y: number, rz: number, len = 0.14) => box('blue', [len, 0.035, 0.02], [x, y, cz], [0, 0, rz]);
  p.push(bar(-0.92, cy + 0.035, 0.62), bar(-0.92, cy - 0.035, -0.62));
  p.push(box('blue', [0.035, 0.22, 0.02], [-0.65, cy, cz], [0, 0, -0.42]));
  p.push(bar(-0.38, cy + 0.035, -0.62), bar(-0.38, cy - 0.035, 0.62));
  // Planters by the door
  p.push(block('concrete', [0.34, 0.22, 0.34], [1.25, BASE, 1.15]));
  p.push(sphere('leaf', 0.17, [1.25, BASE + 0.32, 1.15], { scale: [1, 1.1, 1] }));
  p.push(block('concrete', [0.34, 0.22, 0.34], [-1.15, BASE, 1.15]));
  p.push(sphere('leafDark', 0.15, [-1.15, BASE + 0.3, 1.15]));
  return p;
}

function screens(): Part[] {
  return [-0.25, 0.4, 1.05].map((x) => box('glow', [0.29, 0.18, 0.012], [x, BASE + 0.54, 0.14]));
}

export function DevStudio({ animate, hovered, active }: BuildingProps) {
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const boost = hovered || active ? 0.35 : 0;
    screenMat.emissiveIntensity = 0.85 + boost + (animate ? 0.15 * Math.sin(t * 1.7) : 0);
  });
  return (
    <group>
      <Merged build={build} />
      <ScreenFaces />
    </group>
  );
}

function ScreenFaces() {
  // Screens use their own material so they can pulse without touching the shared palette.
  const geo = useMemo(() => mergeParts(screens())[0].geo, []);
  return <mesh geometry={geo} material={screenMat} />;
}
