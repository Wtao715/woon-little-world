// Small, dependency-free maths helpers shared by the 3D world.

export const TAU = Math.PI * 2;
export const DEG = Math.PI / 180;

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function smoothstep(e0: number, e1: number, x: number) {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Smooth minimum: like Math.min, but blends the two surfaces over a width of `k`. */
export function smin(a: number, b: number, k: number) {
  const h = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1);
  return mix(b, a, h) - k * h * (1 - h);
}

/** A round bump of height 1 centred on (cx, cz) with spread `s`. */
export function bump(x: number, z: number, cx: number, cz: number, s: number) {
  const dx = x - cx;
  const dz = z - cz;
  return Math.exp(-(dx * dx + dz * dz) / (2 * s * s));
}

/** Signed difference between two angles, in (-π, π]. */
export function angleDiff(a: number, b: number) {
  let d = (a - b) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d <= -Math.PI) d += TAU;
  return d;
}

/** The angle equivalent to `target` that is closest to `current` (for turning the short way round). */
export const nearestAngle = (current: number, target: number) => current + angleDiff(target, current);

/** Seeded pseudo-random generator, so the island looks identical on every visit. */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Angle convention for the whole island: 0 = front (+Z, towards the default camera), increasing towards +X. */
export const fromPolar = (angle: number, r: number): [number, number] => [r * Math.sin(angle), r * Math.cos(angle)];
export const angleOf = (x: number, z: number) => Math.atan2(x, z);

/** Distance from point p to the segment ab (2D, in the x/z plane), plus the position along it (0..1). */
export function segmentDistance(px: number, pz: number, ax: number, az: number, bx: number, bz: number) {
  const vx = bx - ax;
  const vz = bz - az;
  const len2 = vx * vx + vz * vz;
  const t = len2 > 0 ? clamp(((px - ax) * vx + (pz - az) * vz) / len2, 0, 1) : 0;
  const dx = px - (ax + vx * t);
  const dz = pz - (az + vz * t);
  return { d: Math.sqrt(dx * dx + dz * dz), t };
}

/** Distance from a point to a polyline in the x/z plane. */
export function polylineDistance(px: number, pz: number, pts: ReadonlyArray<readonly [number, number]>) {
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const { d } = segmentDistance(px, pz, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
    if (d < best) best = d;
  }
  return best;
}
