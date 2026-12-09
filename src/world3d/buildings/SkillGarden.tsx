// Skill Garden: seven raised planters (one per skill category, in its colour) around a slim pergola.
// Flowers are drawn with instancing (one draw call for all of them) and sway gently.

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  Euler,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from 'three';
import { skillBeds } from '../../data/skills';
import { Merged } from '../Merged';
import { block, box, custom, cyl, moved, type Part } from '../parts';
import { DEG, rng } from '../math';
import { lumpy } from '../shapes';
import type { BuildingProps } from './types';

const RING = 1.2;
const BED_ANGLES = skillBeds.map((_, i) => (40 + i * (280 / (skillBeds.length - 1))) * DEG);
const PLANTER = { w: 0.6, h: 0.3, d: 0.42 };
const PER_BED = 7;

function build(): Part[] {
  const p: Part[] = [];
  p.push(cyl('stoneDark', 1.9, 1.92, 0.04, [0, 0.02, 0], { segs: 64 }));
  p.push(cyl('stone', 1.8, 1.8, 0.06, [0, 0.03, 0], { segs: 64 }));
  // Planters, each turned to face the centre
  BED_ANGLES.forEach((a) => {
    const parts = [
      block('wallPure', [PLANTER.w, PLANTER.h, PLANTER.d], [0, 0.06, 0]),
      block('soil', [PLANTER.w - 0.08, 0.02, PLANTER.d - 0.08], [0, 0.06 + PLANTER.h - 0.01, 0]),
    ];
    p.push(...moved(parts, [Math.sin(a) * RING, 0, Math.cos(a) * RING], [0, a, 0]));
  });
  // Pergola
  for (const x of [-0.42, 0.42]) for (const z of [-0.42, 0.42]) p.push(block('timber', [0.06, 1.2, 0.06], [x, 0.06, z]));
  for (const z of [-0.42, 0.42]) p.push(box('timber', [1.0, 0.06, 0.07], [0, 1.29, z]));
  for (const x of [-0.3, -0.1, 0.1, 0.3]) p.push(box('timberDark', [0.05, 0.05, 1.0], [x, 1.345, 0]));
  p.push(custom('leaf', lumpy(0.2, 2, 1.1, 0.15), [-0.38, 1.4, -0.38], undefined, [1.3, 0.7, 1.2]));
  p.push(custom('leafDark', lumpy(0.17, 2, 2.3, 0.15), [0.36, 1.38, 0.3], undefined, [1.2, 0.75, 1.3]));
  p.push(custom('leaf', lumpy(0.12, 2, 3.7, 0.15), [0.4, 1.1, 0.42], undefined, [0.7, 1.6, 0.7]));
  // Bench under the pergola
  p.push(block('timber', [0.58, 0.04, 0.2], [0, 0.32, -0.18]));
  p.push(block('wallPure', [0.05, 0.26, 0.18], [-0.24, 0.06, -0.18]), block('wallPure', [0.05, 0.26, 0.18], [0.24, 0.06, -0.18]));
  return p;
}

type Flower = { base: Vector3; h: number; phase: number; bed: number };

const stemMat = new MeshStandardMaterial({ color: '#6f9563', roughness: 0.9 });
const headMat = new MeshStandardMaterial({ color: '#ffffff', roughness: 0.65 });
const bandMat = new MeshStandardMaterial({ color: '#ffffff', roughness: 0.7 });

export function SkillGarden({ animate, hovered, active }: BuildingProps) {
  const stems = useRef<InstancedMesh>(null);
  const heads = useRef<InstancedMesh>(null);
  const bands = useRef<InstancedMesh>(null);

  const flowers = useMemo<Flower[]>(() => {
    const rand = rng(23);
    const list: Flower[] = [];
    BED_ANGLES.forEach((a, bed) => {
      for (let i = 0; i < PER_BED; i++) {
        const lx = (rand() - 0.5) * (PLANTER.w - 0.16);
        const lz = (rand() - 0.5) * (PLANTER.d - 0.16);
        // planter local → garden local
        const x = Math.sin(a) * RING + lx * Math.cos(a) + lz * Math.sin(a);
        const z = Math.cos(a) * RING - lx * Math.sin(a) + lz * Math.cos(a);
        list.push({ base: new Vector3(x, 0.06 + PLANTER.h, z), h: 0.1 + rand() * 0.13, phase: rand() * 6.28, bed });
      }
    });
    return list;
  }, []);

  const geos = useMemo(
    () => ({
      stem: new CylinderGeometry(0.008, 0.011, 1, 5).translate(0, 0.5, 0),
      head: new IcosahedronGeometry(0.042, 1),
      band: new BoxGeometry(PLANTER.w + 0.004, 0.07, 0.012),
    }),
    [],
  );

  // Colours (and the static bands) are set once.
  useEffect(() => {
    const h = heads.current;
    const b = bands.current;
    if (!h || !b) return;
    const c = new Color();
    flowers.forEach((f, i) => h.setColorAt(i, c.set(skillBeds[f.bed].color)));
    if (h.instanceColor) h.instanceColor.needsUpdate = true;
    const m = new Matrix4();
    const q = new Quaternion();
    BED_ANGLES.forEach((a, i) => {
      // On the outward face of each planter.
      const r = RING + PLANTER.d / 2 + 0.006;
      q.setFromEuler(new Euler(0, a, 0));
      m.compose(new Vector3(Math.sin(a) * r, 0.06 + PLANTER.h - 0.06, Math.cos(a) * r), q, new Vector3(1, 1, 1));
      b.setMatrixAt(i, m);
      b.setColorAt(i, c.set(skillBeds[i].color));
    });
    b.instanceMatrix.needsUpdate = true;
    if (b.instanceColor) b.instanceColor.needsUpdate = true;
  }, [flowers]);

  const tmp = useMemo(() => ({ m: new Matrix4(), q: new Quaternion(), e: new Euler(), s: new Vector3(), p: new Vector3(), up: new Vector3() }), []);
  useFrame((state) => {
    const st = stems.current;
    const hd = heads.current;
    if (!st || !hd) return;
    const t = state.clock.elapsedTime;
    const amp = animate ? (hovered || active ? 0.2 : 0.09) : 0;
    flowers.forEach((f, i) => {
      const sway = Math.sin(t * 1.4 + f.phase) * amp;
      tmp.e.set(sway * 0.6, 0, sway);
      tmp.q.setFromEuler(tmp.e);
      tmp.m.compose(f.base, tmp.q, tmp.s.set(1, f.h, 1));
      st.setMatrixAt(i, tmp.m);
      tmp.up.set(0, f.h, 0).applyQuaternion(tmp.q);
      tmp.p.copy(f.base).add(tmp.up);
      tmp.m.compose(tmp.p, tmp.q, tmp.s.set(1, 1, 1));
      hd.setMatrixAt(i, tmp.m);
    });
    st.instanceMatrix.needsUpdate = true;
    hd.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <Merged build={build} />
      <instancedMesh ref={stems} args={[geos.stem, stemMat, flowers.length]} />
      <instancedMesh ref={heads} args={[geos.head, headMat, flowers.length]} castShadow />
      <instancedMesh ref={bands} args={[geos.band, bandMat, BED_ANGLES.length]} />
    </group>
  );
}
