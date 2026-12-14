// Trees, shrubs, rocks, flowers and path lamps.
//
// Each kind is drawn with instancing: hundreds of copies of one shape in a single GPU draw call,
// each with its own position, size and slight colour variation. Where everything stands is worked
// out in scenery.ts (seeded, so the island is identical on every visit).

import { memo, useLayoutEffect, useMemo, useRef } from 'react';
import {
  BoxGeometry,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DodecahedronGeometry,
  Euler,
  IcosahedronGeometry,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Vector2,
  Vector3,
  type Material,
} from 'three';
import { MAT } from './materials';
import { getLamps, getScatter, type Inst } from './scenery';
import { lumpy } from './shapes';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// ───────── shapes ─────────

/** A tree crown made of a few overlapping soft blobs: [radius, x, y, z] each. */
function crown(seed: number, blobs: [number, number, number, number][]) {
  const parts = blobs.map(([r, x, y, z], i) => lumpy(r, 2, seed + i * 1.37, 0.12).translate(x, y, z));
  const geo = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  return geo;
}

const geos = {
  /** orchard trees: one neat round crown */
  canopy: lumpy(1, 2, 4.2, 0.13),
  /** woodland trees: two irregular crown shapes, so neighbours never look identical */
  crownWide: crown(4.2, [
    [0.8, 0, 0.08, 0],
    [0.6, 0.5, -0.16, 0.18],
    [0.56, -0.42, -0.12, -0.3],
    [0.5, -0.08, 0.44, 0.26],
  ]),
  crownTall: crown(7.7, [
    [0.7, 0, -0.1, 0],
    [0.58, 0.1, 0.48, -0.06],
    [0.5, -0.38, -0.24, 0.2],
    [0.42, 0.34, -0.3, -0.24],
  ]),
  trunk: new CylinderGeometry(0.045, 0.07, 1, 6).translate(0, 0.5, 0),
  cypress: new LatheGeometry(
    [
      [0, 0],
      [0.2, 0.12],
      [0.27, 0.5],
      [0.24, 0.95],
      [0.15, 1.35],
      [0.05, 1.6],
      [0, 1.68],
    ].map(([r, y]) => new Vector2(r, y)),
    10,
  ),
  shrub: lumpy(1, 1, 2.2, 0.16),
  rock: new DodecahedronGeometry(1, 0),
  flower: new IcosahedronGeometry(0.03, 0),
  post: new CylinderGeometry(0.016, 0.022, 0.62, 6).translate(0, 0.31, 0),
  lampHead: new BoxGeometry(0.075, 0.1, 0.075).translate(0, 0.66, 0),
  lampCap: new BoxGeometry(0.11, 0.02, 0.11).translate(0, 0.72, 0),
};

const mats = {
  leaf: new MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 }),
  // (A plain dodecahedron already has one flat normal per face, so no flatShading flag is needed:
  // each extra shader variant costs compile time on first load.)
  rock: new MeshStandardMaterial({ color: '#ffffff', roughness: 1 }),
  flower: new MeshStandardMaterial({ color: '#ffffff', roughness: 0.7 }),
};

// ───────── instanced layer ─────────

type LayerProps = {
  geometry: BufferGeometry;
  material: Material;
  items: Inst[];
  /** Raise each instance by its height scale × this amount (to seat lathe shapes etc.). */
  lift?: number;
  castShadow?: boolean;
  receiveShadow?: boolean;
};

function Layer({ geometry, material, items, lift = 0, castShadow = true, receiveShadow = false }: LayerProps) {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const mat4 = new Matrix4();
    const q = new Quaternion();
    const e = new Euler();
    const c = new Color();
    items.forEach((it, i) => {
      e.set(0, it.ry, 0);
      q.setFromEuler(e);
      mat4.compose(new Vector3(it.x, it.y + lift * it.sy, it.z), q, new Vector3(it.sx, it.sy, it.sz));
      m.setMatrixAt(i, mat4);
      if (it.color) m.setColorAt(i, c.set(it.color));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }, [items, lift]);
  if (!items.length) return null;
  return (
    <instancedMesh
      ref={ref}
      args={[geometry, material, items.length]}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
    />
  );
}

export const Nature = memo(function Nature() {
  const { orchard, trees, cypress, shrubs, rocks, flowers } = useMemo(getScatter, []);
  const lampList = useMemo(getLamps, []);
  // Trunks share the tree placements; crowns sit on top of them.
  const { trunks, round, wide, tall } = useMemo(() => {
    const crownAt = (t: Inst) => ({ ...t, y: t.y + t.sy * 1.1 + t.sy * 0.55 });
    return {
      trunks: [...orchard, ...trees].map((t) => ({ ...t, sx: 1, sz: 1, sy: t.sy * 1.1, color: undefined })),
      round: orchard.map(crownAt),
      wide: trees.filter((_, i) => i % 2 === 0).map(crownAt),
      tall: trees.filter((_, i) => i % 2 === 1).map(crownAt),
    };
  }, [orchard, trees]);
  return (
    <group>
      <Layer geometry={geos.trunk} material={MAT.bark} items={trunks} />
      <Layer geometry={geos.canopy} material={mats.leaf} items={round} receiveShadow />
      <Layer geometry={geos.crownWide} material={mats.leaf} items={wide} receiveShadow />
      <Layer geometry={geos.crownTall} material={mats.leaf} items={tall} receiveShadow />
      <Layer geometry={geos.cypress} material={mats.leaf} items={cypress} receiveShadow />
      <Layer geometry={geos.shrub} material={mats.leaf} items={shrubs} receiveShadow />
      <Layer geometry={geos.rock} material={mats.rock} items={rocks} receiveShadow />
      <Layer geometry={geos.flower} material={mats.flower} items={flowers} castShadow={false} />
      <Layer geometry={geos.post} material={MAT.frame} items={lampList} />
      <Layer geometry={geos.lampHead} material={MAT.glow} items={lampList} castShadow={false} />
      <Layer geometry={geos.lampCap} material={MAT.frame} items={lampList} />
    </group>
  );
});
