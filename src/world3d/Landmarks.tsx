// Scenery that is not a portfolio place: the lighthouse on the rocky point at the back,
// the footbridge over the stream, and a few benches along the path.

import { memo, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { MeshStandardMaterial, Shape } from 'three';
import { environment } from '../env/store';
import { LIGHTHOUSE_ANGLE } from './layout';
import { Merged } from './Merged';
import { DEG, fromPolar } from './math';
import { block, box, cyl, extrude, lathe, moved, type Part } from './parts';
import { BRIDGE, PATH_LOOP } from './paths';
import { LIGHTHOUSE, heightAt } from './terrain';

function buildLighthouse(): Part[] {
  const p: Part[] = [];
  p.push(cyl('stoneDark', 0.62, 0.66, 0.1, [0, 0.05, 0], { segs: 32 }));
  p.push(lathe('wallPure', [[0.44, 0], [0.42, 0.25], [0.33, 1.7], [0.3, 2.2], [0, 2.2]], [0, 0.1, 0], 32));
  // Two soft-blue bands, matching the taper
  const r = (y: number) => 0.42 - ((y - 0.25) / 1.45) * 0.09;
  for (const y of [0.75, 1.45]) p.push(cyl('blue', r(y + 0.12) + 0.008, r(y - 0.12) + 0.008, 0.24, [0, 0.1 + y, 0], { segs: 32, open: true }));
  // Gallery, lantern room and cap
  const g = 0.1 + 2.2;
  p.push(cyl('frame', 0.44, 0.44, 0.05, [0, g + 0.025, 0], { segs: 32 }));
  p.push(cyl('frame', 0.42, 0.42, 0.12, [0, g + 0.11, 0], { segs: 32, open: true }));
  p.push(cyl('glass', 0.22, 0.22, 0.34, [0, g + 0.22, 0], { segs: 24, open: true }));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    p.push(box('frame', [0.02, 0.34, 0.02], [Math.sin(a) * 0.22, g + 0.22, Math.cos(a) * 0.22]));
  }
  p.push(cyl('roofDark', 0.02, 0.29, 0.26, [0, g + 0.52, 0], { segs: 24 }));
  p.push(cyl('frame', 0.012, 0.012, 0.16, [0, g + 0.72, 0], { segs: 6 }));
  // Door and two small windows
  p.push(box('timberDark', [0.2, 0.36, 0.04], [0, 0.28, 0.43]));
  p.push(box('frame', [0.09, 0.14, 0.03], [0, 1.15, 0.37]), box('frame', [0.08, 0.12, 0.03], [0, 1.75, 0.33]));
  // Keeper's cottage beside it
  const cottage: Part[] = [];
  cottage.push(block('wall', [0.8, 0.42, 0.56], [0, 0.04, 0]));
  const roof = new Shape();
  roof.moveTo(-0.34, 0);
  roof.lineTo(0.34, 0);
  roof.lineTo(0, 0.3);
  roof.closePath();
  cottage.push(extrude('roofDark', roof, 0.9, [0, 0.46, 0], [0, -Math.PI / 2, 0]));
  cottage.push(box('window', [0.18, 0.16, 0.01], [0.18, 0.26, 0.285]), box('timberDark', [0.16, 0.3, 0.02], [-0.18, 0.19, 0.29]));
  p.push(...moved(cottage, [0.95, 0, 0.1], [0, -0.25, 0]));
  return p;
}

function buildBridge(): Part[] {
  if (!BRIDGE) return [];
  const p: Part[] = [];
  const n = 9;
  const span = BRIDGE.span;
  const arch = 0.2;
  const at = (s: number) => arch * Math.sin(Math.PI * s);
  for (let i = 0; i < n; i++) {
    const s = (i + 0.5) / n;
    const z = (s - 0.5) * span;
    const slope = Math.atan2(arch * Math.PI * Math.cos(Math.PI * s), span);
    p.push(box('timber', [0.7, 0.05, span / n + 0.015], [0, at(s), z], [-slope, 0, 0]));
  }
  for (const x of [-0.34, 0.34]) {
    for (let i = 0; i <= 4; i++) {
      const s = i / 4;
      p.push(box('timberDark', [0.03, 0.26, 0.03], [x, at(s) + 0.13, (s - 0.5) * span]));
    }
    for (let i = 0; i < 8; i++) {
      const s0 = i / 8;
      const s1 = (i + 1) / 8;
      const y = (at(s0) + at(s1)) / 2 + 0.26;
      const slope = Math.atan2(at(s1) - at(s0), span / 8);
      p.push(box('timber', [0.035, 0.03, span / 8 + 0.01], [x, y, ((s0 + s1) / 2 - 0.5) * span], [-slope, 0, 0]));
    }
  }
  return p;
}

function buildBenches(): Part[] {
  // A bench beside the path at a few scenic points: by the lake, the orchard and the lighthouse.
  const p: Part[] = [];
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
  for (const [px, pz] of marks) {
    const a = Math.atan2(px, pz);
    // Just inside the path, facing outwards to the view.
    const [x, z] = fromPolar(a, Math.hypot(px, pz) - 0.62);
    const y = heightAt(x, z);
    const bench: Part[] = [
      block('timber', [0.5, 0.035, 0.16], [0, 0.2, 0]),
      block('timber', [0.5, 0.12, 0.03], [0, 0.26, -0.08]),
      block('frame', [0.03, 0.2, 0.14], [-0.21, 0, 0]),
      block('frame', [0.03, 0.2, 0.14], [0.21, 0, 0]),
    ];
    p.push(...moved(bench, [x, y, z], [0, a, 0]));
  }
  return p;
}

const lampMat = new MeshStandardMaterial({ color: '#fff6e3', emissive: '#ffd49a', emissiveIntensity: 1.2 });

export const Landmarks = memo(function Landmarks({ animate }: { animate: boolean }) {
  const lighthouseY = useMemo(() => heightAt(LIGHTHOUSE.x, LIGHTHOUSE.z), []);
  const bridgeY = useMemo(() => {
    if (!BRIDGE) return 0;
    const dx = Math.sin(BRIDGE.yaw) * (BRIDGE.span / 2);
    const dz = Math.cos(BRIDGE.yaw) * (BRIDGE.span / 2);
    return Math.max(heightAt(BRIDGE.x - dx, BRIDGE.z - dz), heightAt(BRIDGE.x + dx, BRIDGE.z + dz)) + 0.02;
  }, []);
  useFrame((state) => {
    // The lighthouse lamp pulses as before, a little brighter after dark (lamps are 0.8 in the morning).
    const night = environment.values.lights.lamps / 0.8;
    lampMat.emissiveIntensity = (animate ? 1.0 + 0.5 * Math.sin(state.clock.elapsedTime * 1.2) : 1.2) * night;
  });
  return (
    <group>
      <group position={[LIGHTHOUSE.x, lighthouseY, LIGHTHOUSE.z]} rotation-y={LIGHTHOUSE_ANGLE}>
        <Merged build={buildLighthouse} />
        <mesh material={lampMat} position={[0, 2.52, 0]}>
          <cylinderGeometry args={[0.12, 0.12, 0.22, 16]} />
        </mesh>
      </group>
      {BRIDGE && (
        <group position={[BRIDGE.x, bridgeY, BRIDGE.z]} rotation-y={BRIDGE.yaw}>
          <Merged build={buildBridge} />
        </group>
      )}
      <Merged build={buildBenches} />
    </group>
  );
});
