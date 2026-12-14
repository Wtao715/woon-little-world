// The code-built character: a small, friendly cartoon figure made from simple shapes, in the island's
// own style. Black middle-part hair, round glasses, a white jacket with a dark collar, dark loose
// trousers and white sneakers.
//
// The figure is one mesh, so it costs a single draw call (two with its shadow). Each body part is built
// once around its joint; every frame the joints are posed and the parts' corners moved with them on
// the CPU ("skinning" by hand). It uses the same kind of material as the island's ground (vertex
// colours), so the graphics card needs no new shader program for it.

import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DynamicDrawUsage,
  Euler,
  Group,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  Quaternion,
  Sphere,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Animator, BODY, J } from './poses';
import type { Action, CharacterRig, Motion } from './rig';

const COLORS = {
  skin: '#eec29b',
  hair: '#1d1b20',
  frame: '#24242a',
  eye: '#2b211d',
  mouth: '#94503f',
  jacket: '#f3f1ec',
  seam: '#d9d5cc',
  collar: '#2b303c',
  trousers: '#2e3441',
  shoe: '#f7f6f2',
  sole: '#cbc6bc',
  stripe: '#3a4150',
  laptop: '#5b6474',
  keys: '#39404c',
  screen: '#cde1f2',
};

// ───────── shape helpers ─────────

const tmpM = new Matrix4();
const tmpQ = new Quaternion();
const tmpE = new Euler();

/** Moves, turns and scales a shape, paints it one colour, and drops what the material doesn't use. */
function paint(geo: BufferGeometry, color: string, pos: [number, number, number] = [0, 0, 0], rot: [number, number, number] = [0, 0, 0], scale: [number, number, number] = [1, 1, 1]) {
  geo.deleteAttribute('uv');
  tmpM.compose(new Vector3(...pos), tmpQ.setFromEuler(tmpE.set(...rot)), new Vector3(...scale));
  geo.applyMatrix4(tmpM);
  const c = new Color(color);
  const n = geo.attributes.position.count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new BufferAttribute(col, 3));
  return geo;
}

const ball = (r: number, color: string, pos: [number, number, number], scale: [number, number, number] = [1, 1, 1], ws = 10, hs = 8) =>
  paint(new SphereGeometry(r, ws, hs), color, pos, [0, 0, 0], scale);

/** A tapered rod hanging down from its top (y = top) to y = top - length. */
const limb = (rTop: number, rBottom: number, length: number, top: number, color: string, segs = 10) =>
  paint(new CylinderGeometry(rTop, rBottom, length, segs, 1, true), color, [0, top - length / 2, 0]);

/** A thin rod between two points. */
function rod(a: [number, number, number], b: [number, number, number], r: number, color: string) {
  const d = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = d.length();
  const geo = new CylinderGeometry(r, r, len, 5, 1, true);
  geo.deleteAttribute('uv');
  geo.applyMatrix4(new Matrix4().makeRotationFromQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.normalize())));
  geo.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return paint(geo, color);
}

const box = (size: [number, number, number], color: string, pos: [number, number, number], rot: [number, number, number] = [0, 0, 0]) =>
  paint(new BoxGeometry(...size), color, pos, rot);

/**
 * Middle-part "curtain" hair: a cap round the head whose lower edge is set per direction: high at the
 * parting, sweeping down to the brows on either side, over the tops of the ears and down to the nape.
 */
function hairCap(radius: number): BufferGeometry {
  const cols = 56;
  const rows = 14;
  // [angle from the front, angle down from the crown]
  const edge: [number, number][] = [
    [0, 0.6],
    [0.14, 0.86],
    [0.4, 1.04],
    [0.8, 1.16],
    [1.25, 1.36],
    [1.6, 1.44],
    [2.0, 1.72],
    [2.5, 1.95],
    [Math.PI, 2.0],
  ];
  const limit = (a: number) => {
    for (let i = 1; i < edge.length; i++) {
      if (a <= edge[i][0]) {
        const [a0, t0] = edge[i - 1];
        const [a1, t1] = edge[i];
        return t0 + ((t1 - t0) * (a - a0)) / (a1 - a0);
      }
    }
    return edge[edge.length - 1][1];
  };
  const pos: number[] = [];
  for (let j = 0; j <= cols; j++) {
    const phi = -Math.PI + (j / cols) * Math.PI * 2;
    const a = Math.abs(phi);
    const T = limit(a);
    for (let i = 0; i <= rows; i++) {
      const u = i / rows;
      const th = u * T;
      // Fuller over the crown, and the two curtains swell a little either side of the parting.
      const swell = 0.006 * Math.sin(Math.min(1, a / 0.5) * Math.PI) * (1 - u);
      const r = radius + 0.011 * Math.cos(th * 0.85) + swell - (i === rows ? 0.004 : 0);
      pos.push(r * Math.sin(th) * Math.sin(phi), r * Math.cos(th), r * Math.sin(th) * Math.cos(phi));
    }
  }
  const idx: number[] = [];
  for (let j = 0; j < cols; j++) {
    const phiMid = -Math.PI + ((j + 0.5) / cols) * Math.PI * 2;
    for (let i = 0; i < rows; i++) {
      // The parting: a fine line from the crown to the hairline at the front.
      if (Math.abs(phiMid) < 0.06 && i >= 2) continue;
      const a = j * (rows + 1) + i;
      const b = (j + 1) * (rows + 1) + i;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  // Make sure the faces point outwards.
  const n = geo.attributes.normal;
  const p = geo.attributes.position;
  const k = Math.floor(rows / 2);
  if (n.getY(k) * p.getY(k) + n.getZ(k) * p.getZ(k) + n.getX(k) * p.getX(k) < 0) {
    for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
    geo.setIndex(idx);
    geo.computeVertexNormals();
  }
  return geo;
}

// ───────── the figure ─────────

type Part = { joint: Object3D; geo: BufferGeometry };

function joint(parent: Object3D, x: number, y: number, z: number) {
  const j = new Object3D();
  j.position.set(x, y, z);
  parent.add(j);
  return j;
}

function buildBody() {
  const C = COLORS;
  const skel = new Object3D();
  const hips = joint(skel, 0, BODY.hip, 0);
  const spine = joint(hips, 0, 0.022, 0);
  const neck = joint(spine, 0, 0.148, 0);
  const head = joint(neck, 0, 0.018, 0);
  const eyes = joint(head, 0, 0.103, 0.097);
  const shL = joint(spine, 0.104, 0.122, 0);
  const shR = joint(spine, -0.104, 0.122, 0);
  const elL = joint(shL, 0, -0.083, 0);
  const elR = joint(shR, 0, -0.083, 0);
  const thL = joint(hips, 0.048, BODY.socket, 0);
  const thR = joint(hips, -0.048, BODY.socket, 0);
  const knL = joint(thL, 0, -BODY.thigh, 0);
  const knR = joint(thR, 0, -BODY.thigh, 0);
  const anL = joint(knL, 0, -BODY.shin, 0);
  const anR = joint(knR, 0, -BODY.shin, 0);
  const laptop = joint(hips, 0, 0.04, 0.072);

  const parts: Part[] = [];
  const part = (j: Object3D, ...geos: BufferGeometry[]) => parts.push({ joint: j, geo: mergeGeometries(geos) });

  // Trousers seat
  part(hips, ball(0.083, C.trousers, [0, 0.004, 0], [1, 0.55, 0.78], 14, 10));

  // Jacket: a rounded body (oval in plan), a zip line and the dark collar.
  const jacket = new LatheGeometry(
    [
      [0, -0.024],
      [0.078, -0.024],
      [0.089, -0.008],
      [0.095, 0.03],
      [0.098, 0.075],
      [0.097, 0.1],
      [0.09, 0.122],
      [0.07, 0.136],
      [0.044, 0.144],
      [0, 0.146],
    ].map(([r, y]) => new Vector2(r, y)),
    18,
  );
  part(
    spine,
    paint(jacket, C.jacket, [0, 0, 0], [0, 0, 0], [1, 1, 0.72]),
    box([0.005, 0.13, 0.004], C.seam, [0, 0.055, 0.07]),
    paint(new TorusGeometry(0.047, 0.015, 6, 18), C.collar, [0, 0.141, 0.004], [Math.PI / 2, 0, 0], [1, 0.86, 1]),
  );

  // Head: neck, face, ears, glasses, nose, smile and hair (the eyes are separate, so they can blink).
  const H = 0.1; // head centre above the head joint
  const R = 0.112;
  part(
    head,
    limb(0.028, 0.03, 0.045, 0.03, C.skin, 8),
    ball(R, C.skin, [0, H, 0], [1, 1, 0.96], 24, 18),
    ball(0.024, C.skin, [0.11, H - 0.007, -0.004], [0.5, 1, 0.82]),
    ball(0.024, C.skin, [-0.11, H - 0.007, -0.004], [0.5, 1, 0.82]),
    ball(0.012, C.skin, [0, H - 0.02, 0.108], [1, 0.85, 0.75]),
    paint(new TorusGeometry(0.019, 0.004, 5, 12, Math.PI), C.mouth, [0, H - 0.04, 0.098], [-0.35, 0, Math.PI]),
    // round glasses: two rims, a bridge and the arms back to the ears
    paint(new TorusGeometry(0.032, 0.0046, 6, 22), C.frame, [0.041, H + 0.004, 0.108], [0, 0.24, 0]),
    paint(new TorusGeometry(0.032, 0.0046, 6, 22), C.frame, [-0.041, H + 0.004, 0.108], [0, -0.24, 0]),
    rod([-0.01, H + 0.008, 0.114], [0.01, H + 0.008, 0.114], 0.0032, C.frame),
    rod([0.072, H + 0.006, 0.098], [0.108, H + 0.004, 0.013], 0.0034, C.frame),
    rod([-0.072, H + 0.006, 0.098], [-0.108, H + 0.004, 0.013], 0.0034, C.frame),
    // eyebrows, just above the rims
    box([0.029, 0.006, 0.0065], C.hair, [0.041, H + 0.048, 0.1], [0, 0.22, -0.1]),
    box([0.029, 0.006, 0.0065], C.hair, [-0.041, H + 0.048, 0.1], [0, -0.22, 0.1]),
    paint(hairCap(R), C.hair, [0, H, 0], [0, 0, 0], [1, 1, 0.97]),
  );
  part(eyes, ball(0.0125, C.eye, [0.04, 0, 0], [1, 1.3, 0.5], 8, 6), ball(0.0125, C.eye, [-0.04, 0, 0], [1, 1.3, 0.5], 8, 6));

  // Arms: white sleeves, skin-tone hands.
  for (const [sh, el] of [
    [shL, elL],
    [shR, elR],
  ] as const) {
    part(sh, ball(0.028, C.jacket, [0, 0, 0]), limb(0.028, 0.025, 0.085, 0, C.jacket));
    part(el, ball(0.025, C.jacket, [0, 0, 0]), limb(0.025, 0.023, 0.062, 0, C.jacket), ball(0.022, C.skin, [0, -0.08, 0.002], [0.85, 1.12, 0.78]));
  }

  // Legs: loose dark trousers (a little wider at the hem) and white sneakers.
  for (const [th, kn, an] of [
    [thL, knL, anL],
    [thR, knR, anR],
  ] as const) {
    part(th, limb(0.044, 0.04, 0.118, 0.012, C.trousers));
    part(kn, ball(0.04, C.trousers, [0, 0, 0]), limb(0.038, 0.044, 0.092, 0, C.trousers));
    part(
      an,
      ball(1, C.shoe, [0, -0.008, 0.018], [0.031, 0.025, 0.053], 12, 8),
      box([0.064, 0.012, 0.108], C.sole, [0, -0.024, 0.016]),
      box([0.065, 0.006, 0.034], C.stripe, [0, -0.009, 0.004]),
    );
  }

  // Laptop (only shown while working): base, keys, and the lid open towards the character.
  part(
    laptop,
    box([0.12, 0.008, 0.08], C.laptop, [0, 0.004, 0]),
    box([0.104, 0.002, 0.05], C.keys, [0, 0.0085, -0.01]),
    box([0.12, 0.076, 0.005], C.laptop, [0, 0.008 + 0.038 * Math.cos(0.18), 0.04 + 0.038 * Math.sin(0.18)], [0.18, 0, 0]),
    box([0.108, 0.064, 0.002], C.screen, [0, 0.008 + 0.038 * Math.cos(0.18), 0.04 + 0.038 * Math.sin(0.18) - 0.0035], [0.18, 0, 0]),
  );

  return { skel, hips, spine, head, eyes, shL, shR, elL, elR, thL, thR, knL, knR, anL, anR, laptop, parts };
}

// One material for the figure, shared by every character (there is only one).
const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 });

export class CodeAvatar implements CharacterRig {
  readonly object = new Group();
  private body = buildBody();
  private animator = new Animator();
  private geometry: BufferGeometry;
  private basePos: Float32Array;
  private baseNrm: Float32Array;
  private ranges: { joint: Object3D; start: number; end: number }[] = [];
  private last = new Float32Array(0);

  constructor() {
    const geos = this.body.parts.map((p) => p.geo);
    this.geometry = mergeGeometries(geos);
    let start = 0;
    for (const p of this.body.parts) {
      const count = p.geo.attributes.position.count;
      this.ranges.push({ joint: p.joint, start, end: start + count });
      start += count;
      p.geo.dispose();
    }
    const pos = this.geometry.attributes.position as BufferAttribute;
    const nrm = this.geometry.attributes.normal as BufferAttribute;
    this.basePos = new Float32Array(pos.array);
    this.baseNrm = new Float32Array(nrm.array);
    pos.setUsage(DynamicDrawUsage);
    nrm.setUsage(DynamicDrawUsage);
    // A fixed bound that holds every pose (arms up, legs out), so it never needs recomputing.
    this.geometry.boundingSphere = new Sphere(new Vector3(0, 0.34, 0), 0.62);
    const mesh = new Mesh(this.geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.raycast = () => undefined; // never in the way of clicks on the ground or buildings
    mesh.name = 'character';
    this.object.add(mesh);
    this.object.name = 'character-root';
    this.pose();
  }

  get vertexCount() {
    return this.basePos.length / 3;
  }

  play(action: Action, blend?: number) {
    this.animator.play(action, blend);
  }

  setStill(still: boolean) {
    this.animator.still = still;
  }

  update(dt: number, motion: Motion) {
    this.animator.update(dt, motion.speed, motion.distance);
    this.pose();
  }

  dispose() {
    this.geometry.dispose();
  }

  /** Turns the joints to the animator's pose and moves the figure's corners with them. */
  private pose() {
    const p = this.animator.pose;
    // Nothing moved since last frame (a still pose): skip the work and the upload.
    if (this.last.length === p.length) {
      let same = true;
      for (let i = 0; i < p.length; i++) {
        if (Math.abs(p[i] - this.last[i]) > 1e-5) {
          same = false;
          break;
        }
      }
      if (same) return;
    } else this.last = new Float32Array(p.length);
    this.last.set(p);

    const b = this.body;
    b.hips.position.set(0, p[J.hipsY], p[J.hipsZ]);
    b.hips.rotation.set(p[J.hipsRX], p[J.hipsRY], p[J.hipsRZ]);
    b.spine.rotation.set(p[J.spineRX], p[J.spineRY], p[J.spineRZ]);
    b.head.rotation.set(p[J.headRX], p[J.headRY], p[J.headRZ]);
    b.shL.rotation.set(p[J.shLX], p[J.shLY], p[J.shLZ]);
    b.shR.rotation.set(p[J.shRX], p[J.shRY], p[J.shRZ]);
    b.elL.rotation.set(p[J.elL], 0, p[J.elLZ]);
    b.elR.rotation.set(p[J.elR], 0, p[J.elRZ]);
    b.thL.rotation.set(p[J.thLX], p[J.thLY], p[J.thLZ]);
    b.thR.rotation.set(p[J.thRX], p[J.thRY], p[J.thRZ]);
    b.knL.rotation.x = p[J.knL];
    b.knR.rotation.x = p[J.knR];
    b.anL.rotation.x = p[J.anL];
    b.anR.rotation.x = p[J.anR];
    b.laptop.scale.setScalar(Math.max(1e-4, p[J.laptop]));
    b.eyes.scale.set(1, Math.max(0.12, 1 - p[J.blink]), 1);
    b.skel.updateMatrixWorld(true);

    const pos = this.geometry.attributes.position as BufferAttribute;
    const nrm = this.geometry.attributes.normal as BufferAttribute;
    const P = pos.array as Float32Array;
    const N = nrm.array as Float32Array;
    const bp = this.basePos;
    const bn = this.baseNrm;
    for (const r of this.ranges) {
      const e = r.joint.matrixWorld.elements;
      const s = Math.hypot(e[0], e[1], e[2]);
      const inv = s > 1e-6 ? 1 / s : 0;
      for (let v = r.start * 3; v < r.end * 3; v += 3) {
        const x = bp[v];
        const y = bp[v + 1];
        const z = bp[v + 2];
        P[v] = e[0] * x + e[4] * y + e[8] * z + e[12];
        P[v + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
        P[v + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
        const nx = bn[v];
        const ny = bn[v + 1];
        const nz = bn[v + 2];
        N[v] = (e[0] * nx + e[4] * ny + e[8] * nz) * inv;
        N[v + 1] = (e[1] * nx + e[5] * ny + e[9] * nz) * inv;
        N[v + 2] = (e[2] * nx + e[6] * ny + e[10] * nz) * inv;
      }
    }
    pos.needsUpdate = true;
    nrm.needsUpdate = true;
  }
}
