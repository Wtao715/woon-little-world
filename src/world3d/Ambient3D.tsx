// Slow, quiet life round the island: drifting clouds (some below it, so it reads as floating),
// a few small rocks hanging in the air, and birds circling high above.

import { memo, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BufferAttribute, BufferGeometry, MeshStandardMaterial, type Group } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { environment } from '../env/store';
import { Merged } from './Merged';
import { rng } from './math';
import { custom, type Part } from './parts';
import type { V3 } from './layout';
import { lumpy } from './shapes';

const cloudMat = new MeshStandardMaterial({
  color: '#ffffff',
  roughness: 1,
  emissive: '#eef4fb',
  emissiveIntensity: 0.32,
});
// Transparent from the start (birds fade out at night), so fading never needs a new shader.
const birdMat = new MeshStandardMaterial({ color: '#5d6a80', roughness: 0.8, transparent: true });

function cloudGeometry(seed: number) {
  const rand = rng(seed);
  const parts: BufferGeometry[] = [];
  const n = 5 + Math.floor(rand() * 3);
  for (let i = 0; i < n; i++) {
    const r = 0.7 + rand() * 0.7;
    const g = lumpy(r, 2, seed + i, 0.08);
    g.scale(1, 0.62, 0.9);
    g.translate((i - n / 2) * 0.85 + rand() * 0.3, rand() * 0.35 - (i === 0 || i === n - 1 ? 0.15 : 0), (rand() - 0.5) * 0.8);
    parts.push(g);
  }
  // Each puff keeps the smooth normals it was made with, so the cloud stays soft.
  // (Recomputing normals after merging would give every triangle its own flat normal: a faceted look.)
  const merged = mergeGeometries(parts);
  parts.forEach((g) => g.dispose());
  return merged;
}

type Cloud = { angle: number; r: number; y: number; scale: number; geo: BufferGeometry; speed: number };

function wingGeometry() {
  // One wing: a slim swept triangle from the body outwards, with a back face so it shows from below
  // too (cheaper than a double-sided material, which would need its own shader).
  const g = new BufferGeometry();
  const a = [0, 0, 0.05];
  const b = [0, 0, -0.06];
  const c = [0.2, 0.02, -0.04];
  g.setAttribute('position', new BufferAttribute(new Float32Array([...a, ...b, ...c, ...a, ...c, ...b]), 3));
  g.computeVertexNormals();
  return g;
}

/**
 * A small fragment of the island hanging in the air: a rocky body that tapers underneath,
 * with a flat grassy cap, so it reads as a broken-off piece of the island rather than a pebble.
 */
function islet(seed: number) {
  const body = lumpy(1, 2, seed, 0.2);
  const pos = body.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    if (y > 0) {
      y *= 0.22; // flat top
    } else {
      const k = 1 - 0.5 * Math.min(1, -y); // narrower towards the bottom
      x *= k;
      z *= k;
      y *= 1.45;
    }
    pos.setXYZ(i, x, y, z);
  }
  body.computeVertexNormals();
  const cap = lumpy(1, 2, seed + 7, 0.06);
  cap.scale(1.05, 0.13, 1.05);
  cap.translate(0, 0.2, 0);
  return { body, cap };
}

function buildIslets(): Part[] {
  const spots: [number, number, number, number][] = [
    // x, y, z, size
    [12.2, -2.6, -3.5, 0.55],
    [-11.6, -3.4, 2.5, 0.42],
    [-4.0, -4.6, 11.4, 0.34],
    [7.6, -5.4, -9.6, 0.5],
  ];
  return spots.flatMap(([x, y, z, s], i) => {
    const { body, cap } = islet(i * 3.3 + 1);
    const rot: V3 = [0.06 * (i - 1.5), i * 1.7, 0.05 * i];
    const scale: V3 = [s * 1.25, s, s * 1.1];
    const parts = [custom('stoneDark', body, [x, y, z], rot, scale), custom('leaf', cap, [x, y, z], rot, scale)];
    if (i === 0) {
      // the largest one carries a little shrub
      const shrub = lumpy(0.3, 2, 9, 0.12);
      shrub.scale(1, 0.75, 1);
      parts.push(custom('leafDark', shrub, [x + 0.12, y + s * 0.36, z - 0.06]));
    }
    return parts;
  });
}

export const Ambient3D = memo(function Ambient3D({ animate }: { animate: boolean }) {
  const clouds = useMemo<Cloud[]>(() => {
    const rand = rng(5);
    const list: Cloud[] = [];
    const geos = [cloudGeometry(3), cloudGeometry(8), cloudGeometry(13)];
    const layout: [number, number, number][] = [
      // angle, radius, height
      [0.4, 19, -6.5],
      [1.9, 17, -8.5],
      [3.1, 20, -5.0],
      [4.3, 18, -9.0],
      [5.4, 21, -6.0],
      [2.5, 24, 5.5],
      [5.0, 25, 7.0],
      [0.9, 26, 3.0],
    ];
    layout.forEach(([angle, r, y], i) => {
      list.push({ angle, r, y, scale: 1 + rand() * 0.9, geo: geos[i % geos.length], speed: 0.008 + rand() * 0.006 });
    });
    return list;
  }, []);
  const cloudRefs = useRef<(Group | null)[]>([]);
  const rocks = useRef<Group>(null);
  const birds = useRef<(Group | null)[]>([]);
  const wing = useMemo(wingGeometry, []);
  const applied = useRef(0);

  useFrame((state) => {
    // Time of day: clouds take the light of the hour (no glow at night); birds roost after dark.
    if (applied.current !== environment.version) {
      applied.current = environment.version;
      const v = environment.values;
      cloudMat.emissive.set(v.clouds.emissive);
      cloudMat.emissiveIntensity = v.clouds.emissiveIntensity;
      birdMat.opacity = v.birds;
      birds.current.forEach((b) => {
        if (b) b.visible = v.birds > 0.02;
      });
    }
    const t = animate ? state.clock.elapsedTime : 0;
    clouds.forEach((c, i) => {
      const g = cloudRefs.current[i];
      if (!g) return;
      const a = c.angle + t * c.speed;
      g.position.set(Math.sin(a) * c.r, c.y + Math.sin(t * 0.2 + i) * 0.3, Math.cos(a) * c.r);
      g.rotation.y = a + Math.PI / 2;
    });
    if (rocks.current) rocks.current.position.y = Math.sin(t * 0.5) * 0.18;
    birds.current.forEach((b, i) => {
      if (!b) return;
      const a = t * (0.16 + i * 0.03) + i * 2.1;
      const r = 8 + i * 2.2;
      b.position.set(Math.sin(a) * r, 7.5 + i * 0.8 + Math.sin(t * 0.6 + i) * 0.3, Math.cos(a) * r);
      b.rotation.y = a + Math.PI / 2;
      const flap = animate ? Math.sin(t * 7 + i * 1.3) * 0.5 : 0.25;
      const [l, rgt] = b.children;
      if (l) l.rotation.z = flap;
      if (rgt) rgt.rotation.z = -flap;
    });
  });

  return (
    <group>
      {clouds.map((c, i) => (
        <group
          key={i}
          ref={(g) => {
            cloudRefs.current[i] = g;
          }}
          scale={c.scale}
        >
          <mesh geometry={c.geo} material={cloudMat} />
        </group>
      ))}
      <group ref={rocks}>
        <Merged build={buildIslets} castShadow={false} />
      </group>
      {[0, 1, 2].map((i) => (
        <group
          key={i}
          ref={(g) => {
            birds.current[i] = g;
          }}
          scale={1.3}
        >
          <mesh geometry={wing} material={birdMat} />
          <mesh geometry={wing} material={birdMat} scale={[-1, 1, 1]} />
        </group>
      ))}
    </group>
  );
});
