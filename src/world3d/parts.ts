// A tiny kit for building architecture out of simple shapes.
//
// A building is described as a list of parts (box, cylinder, sphere, extruded outline, lathe…),
// each with a palette material. `mergeParts` then fuses every part that shares a material into one
// geometry, so a detailed building costs only a handful of draw calls.

import {
  BoxGeometry,
  BufferGeometry,
  CylinderGeometry,
  Euler,
  ExtrudeGeometry,
  LatheGeometry,
  Matrix4,
  Quaternion,
  Shape,
  SphereGeometry,
  Vector2,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { V3 } from './layout';
import type { MatKey } from './materials';

export type Part = { mat: MatKey; geo: BufferGeometry };

const m4 = new Matrix4();
const quat = new Quaternion();
const euler = new Euler();
const vp = new Vector3();
const vs = new Vector3();

function transformMatrix(pos: V3 = [0, 0, 0], rot: V3 = [0, 0, 0], scale: V3 = [1, 1, 1]) {
  euler.set(rot[0], rot[1], rot[2]);
  quat.setFromEuler(euler);
  return m4.compose(vp.set(pos[0], pos[1], pos[2]), quat, vs.set(scale[0], scale[1], scale[2]));
}

export function place<G extends BufferGeometry>(geo: G, pos?: V3, rot?: V3, scale?: V3): G {
  geo.applyMatrix4(transformMatrix(pos, rot, scale));
  return geo;
}

/** A box centred on `pos`. */
export const box = (mat: MatKey, size: V3, pos: V3, rot?: V3): Part => ({
  mat,
  geo: place(new BoxGeometry(size[0], size[1], size[2]), pos, rot),
});

/** A box standing on `pos` (pos is the centre of its base): handy for stacking floors. */
export const block = (mat: MatKey, size: V3, pos: V3, rot?: V3): Part =>
  box(mat, size, [pos[0], pos[1] + size[1] / 2, pos[2]], rot);

type CylOpts = { segs?: number; rot?: V3; open?: boolean; thetaStart?: number; thetaLength?: number };
/** A cylinder (or cone, if the radii differ) centred on `pos`. */
export const cyl = (mat: MatKey, rTop: number, rBottom: number, h: number, pos: V3, o: CylOpts = {}): Part => ({
  mat,
  geo: place(
    new CylinderGeometry(rTop, rBottom, h, o.segs ?? 24, 1, o.open ?? false, o.thetaStart ?? 0, o.thetaLength ?? Math.PI * 2),
    pos,
    o.rot,
  ),
});

type SphereOpts = {
  segs?: [number, number];
  scale?: V3;
  rot?: V3;
  phiStart?: number;
  phiLength?: number;
  thetaStart?: number;
  thetaLength?: number;
};
export const sphere = (mat: MatKey, r: number, pos: V3, o: SphereOpts = {}): Part => ({
  mat,
  geo: place(
    new SphereGeometry(
      r,
      o.segs?.[0] ?? 20,
      o.segs?.[1] ?? 14,
      o.phiStart ?? 0,
      o.phiLength ?? Math.PI * 2,
      o.thetaStart ?? 0,
      o.thetaLength ?? Math.PI,
    ),
    pos,
    o.rot,
    o.scale,
  ),
});

/** Extrude a 2D outline (drawn in x/y) by `depth` along z, centred on `pos`. */
export function extrude(mat: MatKey, shape: Shape, depth: number, pos: V3, rot?: V3, bevel = 0): Part {
  const geo = new ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 2,
    curveSegments: 18,
  });
  geo.translate(0, 0, -depth / 2);
  return { mat, geo: place(geo, pos, rot) };
}

/** Spin a profile of [radius, height] points round the Y axis. */
export const lathe = (mat: MatKey, profile: [number, number][], pos: V3, segs = 32): Part => ({
  mat,
  geo: place(new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), segs), pos),
});

/** Any ready-made geometry. */
export const custom = (mat: MatKey, geo: BufferGeometry, pos?: V3, rot?: V3, scale?: V3): Part => ({
  mat,
  geo: place(geo, pos, rot, scale),
});

/** Move, turn or scale a whole list of parts together. */
export function moved(parts: Part[], pos: V3, rot?: V3, scale?: V3): Part[] {
  const m = transformMatrix(pos, rot, scale).clone();
  for (const part of parts) part.geo.applyMatrix4(m);
  return parts;
}

/** A rectangle outline with rounded corners, centred on the origin. */
export function roundedRect(w: number, h: number, r: number) {
  const s = new Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/** Fuse parts by material: one geometry (and one draw call) per material. */
export function mergeParts(parts: Part[]): { mat: MatKey; geo: BufferGeometry }[] {
  const groups = new Map<MatKey, BufferGeometry[]>();
  for (const { mat, geo } of parts) {
    const flat = geo.index ? geo.toNonIndexed() : geo;
    if (flat !== geo) geo.dispose();
    for (const name of Object.keys(flat.attributes)) {
      if (name !== 'position' && name !== 'normal') flat.deleteAttribute(name);
    }
    flat.clearGroups();
    const list = groups.get(mat) ?? [];
    list.push(flat);
    groups.set(mat, list);
  }
  return [...groups].map(([mat, list]) => {
    const geo = mergeGeometries(list, false);
    for (const g of list) g.dispose();
    geo.computeBoundingSphere();
    return { mat, geo };
  });
}
