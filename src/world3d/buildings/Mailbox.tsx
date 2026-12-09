// Mailbox: a modern post box at the head of a timber jetty on the lake. Its flag rises and a letter
// appears when the visitor points at it.

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import { Merged } from '../Merged';
import { block, box, cyl, sphere, type Part } from '../parts';
import type { BuildingProps } from './types';

const DECK_Y = -0.13; // the jetty sits a little lower than the bank, just above the water

function build(): Part[] {
  const p: Part[] = [];
  // Paved standing area
  p.push(cyl('stone', 0.56, 0.58, 0.05, [0, 0.025, 0.05], { segs: 32 }));
  // Post box
  p.push(block('frame', [0.07, 0.6, 0.07], [0, 0.05, 0]));
  p.push(block('frame', [0.22, 0.03, 0.22], [0, 0.05, 0]));
  p.push(block('blue', [0.4, 0.3, 0.56], [0, 0.65, 0]));
  p.push(cyl('blue', 0.2, 0.2, 0.56, [0, 0.95, 0], { rot: [Math.PI / 2, 0, 0], thetaStart: Math.PI / 2, thetaLength: Math.PI, segs: 20 }));
  p.push(box('frame', [0.24, 0.025, 0.02], [0, 0.85, 0.285]));
  p.push(box('wallPure', [0.16, 0.05, 0.012], [0, 0.73, 0.282]));
  // Jetty out into the lake (behind the post box, towards the island centre)
  p.push(box('timber', [0.62, 0.05, 2.1], [0, DECK_Y, -1.22]));
  for (let i = 0; i < 9; i++) p.push(box('timberDark', [0.6, 0.012, 0.02], [0, DECK_Y + 0.031, -0.25 - i * 0.24]));
  for (const x of [-0.27, 0.27]) {
    for (const z of [-0.55, -1.25, -1.95]) p.push(cyl('timberDark', 0.03, 0.03, 0.6, [x, DECK_Y - 0.3, z], { segs: 8 }));
  }
  // Lantern at the end of the jetty
  p.push(cyl('frame', 0.018, 0.022, 0.5, [0.24, DECK_Y + 0.27, -2.15], { segs: 8 }));
  p.push(box('glow', [0.07, 0.09, 0.07], [0.24, DECK_Y + 0.56, -2.15]));
  p.push(box('frame', [0.1, 0.02, 0.1], [0.24, DECK_Y + 0.615, -2.15]));
  // A small rowing boat tied alongside
  p.push(sphere('timber', 0.22, [-0.62, DECK_Y - 0.08, -1.55], { thetaStart: Math.PI / 2, thetaLength: Math.PI / 2, scale: [0.85, 0.5, 2.1], segs: [18, 6] }));
  p.push(box('wallPure', [0.3, 0.02, 0.07], [-0.62, DECK_Y - 0.03, -1.55]));
  // Planting by the path
  p.push(sphere('leaf', 0.13, [-0.42, 0.12, 0.28], { scale: [1.2, 0.85, 1] }));
  p.push(sphere('leafDark', 0.1, [0.43, 0.1, 0.3], { scale: [1.2, 0.85, 1] }));
  return p;
}

function buildFlag(): Part[] {
  return [box('gold', [0.022, 0.32, 0.035], [0, 0.16, 0]), box('gold', [0.022, 0.1, 0.13], [0, 0.27, 0.06])];
}

function buildLetter(): Part[] {
  return [
    box('paper', [0.24, 0.15, 0.012], [0, 0, 0]),
    box('wallPure', [0.15, 0.012, 0.014], [-0.055, 0.035, 0.006], [0, 0, -0.55]),
    box('wallPure', [0.15, 0.012, 0.014], [0.055, 0.035, 0.006], [0, 0, 0.55]),
    box('gold', [0.03, 0.03, 0.016], [0, 0.0, 0.008]),
  ];
}

export function Mailbox({ animate, hovered, active }: BuildingProps) {
  const flag = useRef<Group>(null);
  const letter = useRef<Group>(null);
  useFrame((state, dt) => {
    const on = hovered || active;
    const k = animate ? 1 - Math.exp(-dt * 7) : 1;
    const f = flag.current;
    if (f) f.rotation.x += ((on ? 0 : -Math.PI / 2) - f.rotation.x) * k;
    const l = letter.current;
    if (l) {
      const t = state.clock.elapsedTime;
      const s = l.scale.x + ((on ? 1 : 0.001) - l.scale.x) * k;
      l.scale.setScalar(s);
      l.visible = s > 0.01;
      l.position.y = 1.32 + (animate ? Math.sin(t * 2.2) * 0.035 : 0);
      l.rotation.y = animate ? Math.sin(t * 1.3) * 0.25 : 0;
    }
  });
  return (
    <group>
      <Merged build={build} />
      <group ref={flag} position={[0.215, 0.74, -0.12]} rotation-x={-Math.PI / 2}>
        <Merged build={buildFlag} />
      </group>
      <group ref={letter} position={[0, 1.32, 0.05]} scale={0.001} visible={false}>
        <Merged build={buildLetter} castShadow={false} />
      </group>
    </group>
  );
}
