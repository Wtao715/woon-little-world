// The character's hair: fluffy Korean middle-part hair. Curtain bangs part in the middle and sweep out to
// the temples, the crown lifts off the head, the sides and back are layered and shorten towards the nape,
// and some of the ends flip gently outwards. The colour follows Woon's hair: natural black at the roots,
// blending through charcoal into cool ash and smoky silver-grey along each lock (lightest at the bangs and
// the outer layers, with darker locks in between for depth).
//
// It is built in code like the rest of the figure:
//   - a snug, dark base layer over the scalp (so any gap between locks reads as shadow, never as skin);
//   - a thin line of scalp along the parting;
//   - about thirty curved, tapered locks laid over the base like shingles, each with its own path,
//     volume, flip and colour.
// Colours are painted onto the corners of the shapes ("vertex colours"), so the hair needs no texture and
// no new material: it joins the figure's single mesh and moves with the head joint.
//
// Positions are in the head joint's space: the head's centre is `H` above the joint, the face looks along
// +Z and the character's own left is +X. Places on the head are given as [down, round] in degrees:
//   down  — from the crown (0) past the eyebrows (about 65) and the ears (about 90) to the nape (about 120);
//   round — from the middle of the face (0) towards the character's own left (+) or right (−); 180 is the back.

import { BufferAttribute, BufferGeometry, Color, Vector3 } from 'three';

/** Hair colours (as they look before lighting). */
const HAIR_TONES = {
  /** Natural near-black: the roots, the base layer and the shaded undersides. */
  root: '#121115',
  black: '#1d1c22',
  charcoal: '#36343d',
  /** Cool ash grey, with a faint lavender cast. */
  ash: '#5f5c69',
  /** Smoky silver-grey: the lightest ends. */
  silver: '#9591a0',
  /** The thin line of scalp showing along the parting. */
  scalp: '#9c806b',
};

type Place = [down: number, round: number];

type Lock = {
  /** Where the lock grows from (tucked under the base layer). */
  from: Place;
  /** Which way it bends on the way: the path is pulled towards this point. */
  via: Place;
  /** Where its end lies. */
  to: Place;
  /** Width at the root (the head is 0.22 across). */
  w: number;
  /** How far the middle of the lock stands off the head: the volume. */
  lift: number;
  /** How much the end kicks outwards: 0 lies flat, 1 is a strong flick. */
  flip: number;
  /** Colour at the end: 0 stays black, 0.35 charcoal, 0.7 ash, 1 smoky silver. */
  tone: number;
  /** Thickness, as a share of the width (thin strands are rounder). */
  h?: number;
};

// The locks. The two sides are deliberately not mirror images: the parting wanders a little, and each side
// has its own lengths, angles and colours.
const LOCKS: Lock[] = [
  // The nape, the lowest layer: short, broad and darker, tapering in with a small flick (a hint of a wolf
  // cut, not a mullet). The outer ones lean in towards the middle, which is the longest.
  { from: [74, 180], via: [99, 180], to: [116, 179], w: 0.062, lift: 0.002, flip: 0.25, tone: 0.42 },
  { from: [74, 158], via: [97, 162], to: [110, 168], w: 0.06, lift: 0.002, flip: 0.3, tone: 0.55 },
  { from: [72, 138], via: [93, 143], to: [103, 150], w: 0.056, lift: 0.002, flip: 0.3, tone: 0.65 },
  { from: [74, -159], via: [97, -163], to: [111, -169], w: 0.06, lift: 0.002, flip: 0.25, tone: 0.5 },
  { from: [72, -139], via: [93, -144], to: [104, -151], w: 0.056, lift: 0.002, flip: 0.35, tone: 0.7 },

  // The back, upper layer: from the crown down over the back of the head, ends flicking out. Longest in
  // the middle, shorter towards the sides, so the ends form layers rather than one even edge.
  { from: [26, 180], via: [60, 180], to: [99, 181], w: 0.078, lift: 0.013, flip: 0.3, tone: 0.66 },
  { from: [28, 158], via: [60, 157], to: [92, 155], w: 0.076, lift: 0.012, flip: 0.3, tone: 0.78 },
  { from: [32, 136], via: [62, 134], to: [86, 133], w: 0.07, lift: 0.01, flip: 0.35, tone: 0.86 },
  { from: [28, -159], via: [60, -158], to: [94, -157], w: 0.076, lift: 0.012, flip: 0.35, tone: 0.72 },
  { from: [32, -137], via: [63, -135], to: [88, -134], w: 0.07, lift: 0.01, flip: 0.3, tone: 0.84 },
  // Two small flicks at the back of the crown.
  { from: [20, 172], via: [36, 160], to: [53, 150], w: 0.04, lift: 0.022, flip: 0.6, tone: 0.72 },
  { from: [22, -168], via: [40, -156], to: [57, -149], w: 0.04, lift: 0.02, flip: 0.55, tone: 0.78 },

  // The sides: over the temples, ending above the ears with an outward flip, then behind the ears.
  { from: [56, 122], via: [80, 120], to: [96, 121], w: 0.056, lift: 0.006, flip: 0.4, tone: 0.72 },
  { from: [38, 106], via: [62, 108], to: [80, 112], w: 0.062, lift: 0.008, flip: 0.5, tone: 0.88 },
  { from: [32, 62], via: [56, 80], to: [75, 87], w: 0.062, lift: 0.008, flip: 0.55, tone: 0.97 },
  { from: [58, -124], via: [82, -122], to: [97, -123], w: 0.056, lift: 0.006, flip: 0.4, tone: 0.76 },
  { from: [40, -110], via: [64, -111], to: [82, -115], w: 0.062, lift: 0.008, flip: 0.45, tone: 0.85 },
  { from: [34, -66], via: [58, -82], to: [76, -90], w: 0.062, lift: 0.008, flip: 0.55, tone: 0.95 },

  // The crown: locks rising from the parting and falling to the sides. Most of the volume is here; two
  // stay darker, for depth.
  { from: [24, 171], via: [50, 152], to: [76, 148], w: 0.068, lift: 0.018, flip: 0.35, tone: 0.36 },
  { from: [12, 150], via: [40, 128], to: [68, 128], w: 0.07, lift: 0.021, flip: 0.4, tone: 0.62 },
  { from: [7, 35], via: [36, 88], to: [64, 104], w: 0.07, lift: 0.024, flip: 0.4, tone: 0.7 },
  { from: [16, 9], via: [40, 45], to: [66, 78], w: 0.07, lift: 0.023, flip: 0.35, tone: 0.8 },
  { from: [18, -160], via: [46, -140], to: [74, -140], w: 0.07, lift: 0.019, flip: 0.4, tone: 0.4 },
  { from: [8, -70], via: [40, -104], to: [66, -110], w: 0.072, lift: 0.023, flip: 0.35, tone: 0.66 },
  { from: [14, -8], via: [42, -50], to: [67, -80], w: 0.072, lift: 0.024, flip: 0.4, tone: 0.78 },

  // Curtain bangs: from the front of the parting, sweeping over the forehead and down beside the glasses
  // to frame the face (they stay above the eyebrows, and only come lower out beyond the rims).
  { from: [27, 6], via: [52, 30], to: [82, 63], w: 0.062, lift: 0.014, flip: 0.45, tone: 1 },
  { from: [30, 3], via: [46, 9], to: [58, 22], w: 0.04, lift: 0.008, flip: 0.2, tone: 0.88 },
  { from: [26, -7], via: [53, -34], to: [85, -67], w: 0.064, lift: 0.015, flip: 0.5, tone: 1 },
  { from: [31, -4], via: [49, -12], to: [60, -27], w: 0.04, lift: 0.008, flip: 0.25, tone: 0.92 },
  // A few fine strands falling towards the forehead.
  { from: [30, 4], via: [46, 6], to: [55, 12], w: 0.015, lift: 0.004, flip: 0.1, tone: 0.75, h: 0.34 },
  { from: [29, -2], via: [45, -3], to: [57, -1], w: 0.016, lift: 0.004, flip: 0.1, tone: 0.7, h: 0.34 },
  { from: [33, -10], via: [50, -15], to: [61, -14], w: 0.018, lift: 0.004, flip: 0.15, tone: 0.92, h: 0.32 },
];

/** Where the base layer ends, all round the head: [round, down] in degrees (above the ears, behind them). */
const HAIRLINE: [number, number][] = [
  [0, 36],
  [8, 46],
  [23, 58],
  [46, 66],
  [70, 74],
  [88, 77],
  [100, 78],
  [112, 89],
  [140, 103],
  [180, 112],
];

// ───────── helpers ─────────

const DEG = Math.PI / 180;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (e0: number, e1: number, x: number) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

/** Unit direction from the head's centre for a [down, round] place. */
function dirOf([down, round]: Place, out = new Vector3()) {
  const th = down * DEG;
  const ph = round * DEG;
  return out.set(Math.sin(th) * Math.sin(ph), Math.cos(th), Math.sin(th) * Math.cos(ph));
}

/** Along the great circle from a to b (unit vectors). */
function slerp(a: Vector3, b: Vector3, t: number, out: Vector3) {
  const d = Math.min(1, Math.max(-1, a.dot(b)));
  const om = Math.acos(d);
  if (om < 1e-4) return out.copy(a).lerp(b, t).normalize();
  const s = Math.sin(om);
  return out
    .copy(a)
    .multiplyScalar(Math.sin((1 - t) * om) / s)
    .addScaledVector(b, Math.sin(t * om) / s);
}

const sRGB = (hex: string) => new Color(hex).convertLinearToSRGB(); // (as the eye sees it, for blending)
const T = {
  root: sRGB(HAIR_TONES.root),
  black: sRGB(HAIR_TONES.black),
  charcoal: sRGB(HAIR_TONES.charcoal),
  ash: sRGB(HAIR_TONES.ash),
  silver: sRGB(HAIR_TONES.silver),
  scalp: sRGB(HAIR_TONES.scalp),
};

/** The colour a lock reaches at its end, for a tone from 0 (black) to 1 (silver). */
function endColour(tone: number, out: Color) {
  if (tone < 0.35) return out.copy(T.black).lerp(T.charcoal, tone / 0.35);
  if (tone < 0.7) return out.copy(T.charcoal).lerp(T.ash, (tone - 0.35) / 0.35);
  return out.copy(T.ash).lerp(T.silver, (tone - 0.7) / 0.3);
}

/** Collects corners, colours and triangles for one geometry. */
class Builder {
  pos: number[] = [];
  col: number[] = [];
  idx: number[] = [];
  private c = new Color();

  /** Adds a corner; `colour` is blended as the eye sees it and stored as the renderer expects. */
  vertex(p: Vector3, colour: Color) {
    this.pos.push(p.x, p.y, p.z);
    this.c.copy(colour).convertSRGBToLinear();
    this.col.push(this.c.r, this.c.g, this.c.b);
    return this.pos.length / 3 - 1;
  }

  tri(a: number, b: number, c: number) {
    this.idx.push(a, b, c);
  }

  geometry() {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(this.col), 3));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    return g;
  }
}

// ───────── the hair ─────────

/** Rings along each lock (0 = root, 1 = tip) and corners round each ring. */
const RINGS = [0, 0.1, 0.2, 0.32, 0.44, 0.56, 0.68, 0.79, 0.88, 0.95];
const AROUND = 7;

/**
 * Builds the hair for a head of radius `R` (its depth front to back is 0.96 R) whose centre is `H` above
 * the head joint. Returns one geometry with vertex colours.
 */
export function buildHair(R: number, H: number): BufferGeometry {
  const centre = new Vector3(0, H, 0);
  /** Distance from the head's centre to the skin, in a direction (the head is a slightly flattened ball). */
  const skin = (d: Vector3) => 1 / Math.sqrt((d.x * d.x + d.y * d.y) / (R * R) + (d.z * d.z) / (0.96 * R * 0.96 * R));
  /** The parting wanders a little either side of the middle. */
  const partX = (z: number) => 0.0012 + 0.0016 * Math.sin(z * 55);

  const b = new Builder();
  baseLayer(b, centre, skin, partX);
  partingLine(b, centre, skin, partX);
  for (const lock of LOCKS) addLock(b, lock, centre, skin);
  return b.geometry();
}

/** The snug base layer: a cap over the scalp down to the hairline, dipping into a crease along the parting. */
function baseLayer(b: Builder, centre: Vector3, skin: (d: Vector3) => number, partX: (z: number) => number) {
  const cols = 48;
  const rows = 12;
  const limit = (round: number) => {
    for (let i = 1; i < HAIRLINE.length; i++) {
      if (round <= HAIRLINE[i][0]) {
        const [a0, t0] = HAIRLINE[i - 1];
        const [a1, t1] = HAIRLINE[i];
        return t0 + ((t1 - t0) * (round - a0)) / (a1 - a0);
      }
    }
    return HAIRLINE[HAIRLINE.length - 1][1];
  };
  const d = new Vector3();
  const p = new Vector3();
  const c = new Color();
  const edge = sRGB('#29272f');
  const first = b.pos.length / 3;
  for (let j = 0; j <= cols; j++) {
    const round = -180 + (j / cols) * 360;
    const end = limit(Math.abs(round));
    for (let i = 0; i <= rows; i++) {
      const u = i / rows;
      dirOf([u * end, round], d);
      // Standing a little off the scalp on top, snug at the hairline, tucked onto the skin at the very edge.
      let off = i === rows ? 0.0012 : 0.0035 + 0.0075 * (1 - u * u);
      // The crease along the parting (front half of the head, from the hairline back to the crown).
      p.copy(d).multiplyScalar(skin(d));
      const along = smooth(-0.07, -0.03, p.z) * (d.y > 0.55 ? 1 : 0);
      const near = 1 - smooth(0.002, 0.012, Math.abs(p.x - partX(p.z)));
      off -= 0.006 * near * along;
      p.copy(d).multiplyScalar(skin(d) + off).add(centre);
      b.vertex(p, c.copy(T.root).lerp(edge, smooth(0.75, 1, u)));
    }
  }
  for (let j = 0; j < cols; j++) {
    for (let i = 0; i < rows; i++) {
      const a = first + j * (rows + 1) + i;
      const n = first + (j + 1) * (rows + 1) + i;
      // (Corners run down from the crown and round to the character's left: these face outwards.)
      b.tri(a, a + 1, n);
      b.tri(n, a + 1, n + 1);
    }
  }
}

/** A thin strip of scalp at the bottom of the parting's crease, from the hairline back to the crown. */
function partingLine(b: Builder, centre: Vector3, skin: (d: Vector3) => number, partX: (z: number) => number) {
  const steps = 10;
  const d = new Vector3();
  const p = new Vector3();
  const c = new Color();
  const first = b.pos.length / 3;
  for (let s = 0; s <= steps; s++) {
    const k = s / steps;
    // From the front hairline (36° down at the front) over the top to the crown (18° down at the back).
    const ang = (36 - k * 54) * DEG;
    d.set(0, Math.cos(ang), Math.sin(ang));
    const z = skin(d) * d.z;
    // Scalp-coloured at the front, fading into dark roots towards the crown.
    c.copy(T.scalp).lerp(T.root, smooth(0.35, 1, k));
    for (const side of [-1, 1]) {
      const x = partX(z) + side * 0.0017;
      d.set(x, Math.cos(ang), Math.sin(ang)).normalize();
      p.copy(d).multiplyScalar(skin(d) + 0.0002).add(centre);
      b.vertex(p, c);
    }
  }
  for (let s = 0; s < steps; s++) {
    const a = first + s * 2;
    // (The corner on the character's right, then its left, moving back over the top: these face outwards.)
    b.tri(a, a + 1, a + 2);
    b.tri(a + 1, a + 3, a + 2);
  }
}

/** One lock: a curved, tapered shape whose cross-section is a soft lens, domed on top and curling at its edges. */
function addLock(b: Builder, lock: Lock, centre: Vector3, skin: (d: Vector3) => number) {
  const d0 = dirOf(lock.from);
  const d1 = dirOf(lock.via);
  const d2 = dirOf(lock.to);
  const ta = new Vector3();
  const tb = new Vector3();
  const dir = new Vector3();
  const thick = lock.h ?? 0.22;

  /** The centre line at t (0 = root, 1 = tip). */
  const spine = (t: number, out: Vector3) => {
    slerp(d0, d1, t, ta);
    slerp(d1, d2, t, tb);
    slerp(ta, tb, t, dir);
    // Off the scalp: the root tucked under the base layer, then rising, the volume in the middle, the end
    // settling back onto the head unless it flips outwards.
    // (The lift peaks about a third of the way along: hair standing up from its roots.)
    const height =
      0.002 + 0.007 * smooth(0, 0.18, t) + lock.lift * Math.sin(Math.PI * Math.pow(t, 0.65)) + lock.flip * 0.022 * Math.pow(smooth(0.6, 1, t), 1.5);
    out.copy(dir).multiplyScalar(skin(dir) + height).add(centre);
    // Flipped ends also lift a touch.
    out.y += lock.flip * 0.005 * smooth(0.75, 1, t);
    return out;
  };

  const P = new Vector3();
  const A = new Vector3();
  const Bv = new Vector3();
  const tangent = new Vector3();
  const normal = new Vector3();
  const side = new Vector3();
  const q = new Vector3();
  const root = new Color();
  const end = new Color();
  const col = new Color();
  root.copy(T.root);
  endColour(lock.tone, end);
  const tipGlow = lock.tone > 0.5 ? 0.05 * lock.tone : 0;

  /** The colour along the lock: dark roots blending into its own end tone; the underside in shadow. */
  const colourAt = (t: number, under: number, top: number) => {
    col.copy(root).lerp(end, Math.pow(smooth(0.06, 0.8, t), 1.1));
    if (tipGlow && t > 0.8) col.offsetHSL(0, 0, tipGlow * smooth(0.8, 1, t));
    if (under > 0) col.lerp(root, 0.45 * under);
    if (top > 0) col.offsetHSL(0, 0, 0.025 * top * smooth(0.15, 0.6, t));
    return col;
  };

  const frame = (t: number) => {
    spine(t, P);
    spine(Math.max(0, t - 0.01), A);
    spine(Math.min(1, t + 0.01), Bv);
    tangent.subVectors(Bv, A).normalize();
    normal.subVectors(P, centre).normalize();
    normal.addScaledVector(tangent, -normal.dot(tangent)).normalize();
    side.crossVectors(tangent, normal).normalize();
  };

  const first = b.pos.length / 3;
  for (const t of RINGS) {
    frame(t);
    // Full width most of the way, then a soft, rounded point.
    const w = lock.w * Math.pow(1 - Math.pow(t, 3), 0.5);
    for (let j = 0; j < AROUND; j++) {
      const a = (j / AROUND) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const up = sa >= 0 ? thick * w : 0.4 * thick * w;
      q.copy(P)
        .addScaledVector(side, (w / 2) * ca)
        .addScaledVector(normal, up * sa - 0.05 * w * ca * ca);
      b.vertex(q, colourAt(t, Math.max(0, -sa), Math.max(0, sa)));
    }
  }
  // Rounded ends: a point just past the tip, and one just behind the root.
  frame(1);
  const tip = b.vertex(q.copy(P).addScaledVector(tangent, 0.003), colourAt(1, 0, 0.5));
  frame(0);
  const base = b.vertex(q.copy(P).addScaledVector(tangent, -0.004), colourAt(0, 0, 0));

  const n = RINGS.length;
  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < AROUND; j++) {
      const a = first + i * AROUND + j;
      const bb = first + i * AROUND + ((j + 1) % AROUND);
      const c = a + AROUND;
      const d = bb + AROUND;
      b.tri(a, c, bb);
      b.tri(bb, c, d);
    }
  }
  const last = first + (n - 1) * AROUND;
  for (let j = 0; j < AROUND; j++) {
    b.tri(last + j, tip, last + ((j + 1) % AROUND));
    b.tri(first + j, first + ((j + 1) % AROUND), base);
  }
}
