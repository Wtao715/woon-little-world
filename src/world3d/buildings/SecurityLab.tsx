// Security Lab: an observatory on the knoll. Concrete drum with a ribbon window, a white dome that
// slowly turns (its slit and telescope sweep round; a faint scanner beam joins in on hover), and an entrance pavilion
// with a shield emblem and an antenna mast.

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  CylinderGeometry,
  DoubleSide,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Shape,
  type Mesh,
  type Group,
} from 'three';
import { Merged } from '../Merged';
import { block, box, cyl, extrude, sphere, type Part } from '../parts';
import { windowZ } from './kit';
import type { BuildingProps } from './types';

const BASE = 0.08;
const DRUM_R = 1.02;
const DRUM_H = 0.95;
const DZ = -0.32; // drum centre (z)
const TOP = BASE + DRUM_H;

const TILT = (50 * Math.PI) / 180; // telescope: 40° above the horizon

function shield() {
  const s = new Shape();
  s.moveTo(-0.15, 0.17);
  s.quadraticCurveTo(0, 0.21, 0.15, 0.17);
  s.lineTo(0.15, 0.02);
  s.quadraticCurveTo(0.14, -0.12, 0, -0.2);
  s.quadraticCurveTo(-0.14, -0.12, -0.15, 0.02);
  s.closePath();
  return s;
}

function build(): Part[] {
  const p: Part[] = [];
  // Plinth and forecourt
  p.push(cyl('stoneDark', 1.32, 1.36, BASE, [0, BASE / 2, DZ], { segs: 48 }));
  p.push(block('stone', [1.5, 0.05, 0.9], [0, 0, 1.0]));
  // Drum with a ribbon window
  p.push(cyl('concrete', DRUM_R, DRUM_R, DRUM_H, [0, BASE + DRUM_H / 2, DZ], { segs: 48 }));
  p.push(cyl('window', DRUM_R + 0.006, DRUM_R + 0.006, 0.17, [0, BASE + 0.6, DZ], { segs: 48, open: true }));
  p.push(cyl('glass', DRUM_R + 0.02, DRUM_R + 0.02, 0.19, [0, BASE + 0.6, DZ], { segs: 48, open: true }));
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    p.push(box('frame', [0.025, 0.19, 0.03], [Math.sin(a) * (DRUM_R + 0.025), BASE + 0.6, DZ + Math.cos(a) * (DRUM_R + 0.025)], [0, a, 0]));
  }
  p.push(cyl('wallPure', DRUM_R + 0.07, DRUM_R + 0.07, 0.06, [0, TOP, DZ], { segs: 48 }));
  // Entrance pavilion
  p.push(block('concrete', [1.25, 0.72, 0.85], [0.05, BASE, 0.75]));
  p.push(block('wallPure', [1.42, 0.06, 1.0], [0.05, BASE + 0.72, 0.78]));
  p.push(...windowZ(0.42, 0.58, [-0.22, BASE + 0.3, 1.175], { see: false, mullions: 1 }));
  p.push(...windowZ(0.3, 0.24, [0.42, BASE + 0.25, 1.175], { lit: false }));
  // Shield emblem with a check mark
  p.push(extrude('teal', shield(), 0.035, [0.42, BASE + 0.53, 1.2], undefined, 0.006));
  p.push(box('paper', [0.06, 0.028, 0.02], [0.385, BASE + 0.505, 1.235], [0, 0, -0.785]));
  p.push(box('paper', [0.14, 0.028, 0.02], [0.45, BASE + 0.54, 1.235], [0, 0, 0.9]));
  // Antenna mast and a small dish on the pavilion roof
  const roof = BASE + 0.78;
  p.push(cyl('frame', 0.018, 0.024, 1.05, [0.5, roof + 0.525, 0.5], { segs: 8 }));
  for (const y of [0.35, 0.62, 0.86]) p.push(box('frame', [0.26 - y * 0.12, 0.014, 0.014], [0.5, roof + y, 0.5]));
  p.push(sphere('metal', 0.17, [-0.35, roof + 0.16, 0.65], { thetaLength: 1.1, rot: [-0.9, 0.4, 0], segs: [20, 8] }));
  p.push(cyl('frame', 0.02, 0.02, 0.16, [-0.35, roof + 0.06, 0.65], { segs: 6 }));
  // Bench and planting on the forecourt
  p.push(block('timber', [0.5, 0.04, 0.16], [-0.85, 0.2, 1.05]));
  p.push(block('concrete', [0.06, 0.2, 0.14], [-1.05, 0, 1.05]), block('concrete', [0.06, 0.2, 0.14], [-0.65, 0, 1.05]));
  p.push(sphere('leafDark', 0.18, [0.98, 0.16, 0.95], { scale: [1.2, 0.9, 1] }));
  return p;
}

function buildDome(): Part[] {
  const p: Part[] = [];
  p.push(sphere('dome', 0.98, [0, 0, 0], { thetaLength: Math.PI / 2, segs: [40, 18] }));
  // Opening slit (towards +Z) and the telescope peeking out
  p.push(sphere('frame', 0.99, [0, 0, 0], { phiStart: Math.PI / 2 - 0.12, phiLength: 0.24, thetaLength: Math.PI / 2 + 0.02, segs: [4, 16] }));
  const dir = [0, Math.cos(TILT), Math.sin(TILT)];
  const c = 0.6;
  p.push(cyl('frame', 0.075, 0.09, 0.78, [0, 0.32 + dir[1] * c, dir[2] * c], { rot: [TILT, 0, 0], segs: 16 }));
  p.push(cyl('metal', 0.095, 0.095, 0.06, [0, 0.32 + dir[1] * 0.97, dir[2] * 0.97], { rot: [TILT, 0, 0], segs: 16 }));
  return p;
}

const beamMat = new MeshBasicMaterial({
  color: '#8fd6d1',
  transparent: true,
  opacity: 0,
  depthWrite: false,
  side: DoubleSide,
});
const blinkMat = new MeshStandardMaterial({ color: '#ffd2b8', emissive: '#ff8a5c', emissiveIntensity: 1 });

export function SecurityLab({ animate, hovered, active }: BuildingProps) {
  const dome = useRef<Group>(null);
  const beam = useRef<Mesh>(null);
  const beamLevel = useRef(0);
  const beamGeo = useMemo(() => {
    const g = new CylinderGeometry(0.62, 0.06, 2.8, 28, 1, true);
    g.translate(0, 1.4, 0);
    return g;
  }, []);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    if (dome.current && animate) dome.current.rotation.y += dt * (hovered || active ? 0.32 : 0.11);
    // The scanner beam only shows while the lab is hovered or open, fading in and out.
    const target = hovered || active ? 1 : 0;
    beamLevel.current = animate ? beamLevel.current + (target - beamLevel.current) * Math.min(1, dt * 4) : target;
    beamMat.opacity = 0.16 * beamLevel.current * (animate ? 0.85 + 0.15 * Math.sin(t * 2) : 1);
    if (beam.current) beam.current.visible = beamLevel.current > 0.01;
    blinkMat.emissiveIntensity = animate ? (Math.sin(t * 3.2) > 0.6 ? 1.6 : 0.25) : 0.8;
  });

  const tip = 0.32 + Math.cos(TILT) * 1.0;
  return (
    <group>
      <Merged build={build} />
      <group ref={dome} position={[0, TOP + 0.03, DZ]} rotation-y={0.5}>
        <Merged build={buildDome} />
        <mesh ref={beam} visible={false} geometry={beamGeo} material={beamMat} position={[0, tip, Math.sin(TILT) * 1.0]} rotation-x={TILT} renderOrder={3} />
      </group>
      <mesh material={blinkMat} position={[0.5, BASE + 0.78 + 1.07, 0.5]}>
        <sphereGeometry args={[0.035, 10, 8]} />
      </mesh>
    </group>
  );
}
