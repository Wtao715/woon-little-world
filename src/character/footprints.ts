// What the character must walk round, where the ground steps up, and where it stands and sits.
//
// Everything here is measured from the code that draws the world: each building's shapes in its own
// coordinates (its front is +Z, as in the building files), and the scenery placement from scenery.ts.
// So the obstacles always match what is on screen. Plain numbers only (no three.js scene), so the
// navigation can be tested on its own.

import type { LocationId } from '../data/locations';
import { skillBeds } from '../data/skills';
import { LIGHTHOUSE_ANGLE, SPOTS, type PlaceSpot } from '../world3d/layout';
import { DEG } from '../world3d/math';
import { BRIDGE } from '../world3d/paths';
import { bridgeBaseY, getBenches, getLamps, getScatter } from '../world3d/scenery';
import { LIGHTHOUSE, heightAt } from '../world3d/terrain';

// ───────── shapes ─────────

/** A flat shape on the ground, in world coordinates. A rectangle is turned by `yaw`, like a building. */
export type Shape =
  | { k: 'circle'; x: number; z: number; r: number }
  | { k: 'rect'; x: number; z: number; hx: number; hz: number; yaw: number };
export type Rect = Extract<Shape, { k: 'rect' }>;

/** (x, z) in a rectangle's own axes. */
export function toLocal(s: Rect, x: number, z: number): [number, number] {
  const dx = x - s.x;
  const dz = z - s.z;
  const c = Math.cos(s.yaw);
  const n = Math.sin(s.yaw);
  return [dx * c - dz * n, dx * n + dz * c];
}

/** Signed distance from (x, z) to the edge of a shape: negative inside. */
export function shapeDistance(s: Shape, x: number, z: number): number {
  if (s.k === 'circle') return Math.hypot(x - s.x, z - s.z) - s.r;
  const [u, v] = toLocal(s, x, z);
  const qx = Math.abs(u) - s.hx;
  const qz = Math.abs(v) - s.hz;
  if (qx <= 0 && qz <= 0) return Math.max(qx, qz);
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0));
}

/** Radius of a circle round the shape's centre that contains it. */
export const shapeReach = (s: Shape) => (s.k === 'circle' ? s.r : Math.hypot(s.hx, s.hz));

/** A point in a place's own coordinates (+Z = its front), turned into world coordinates. */
export function placeToWorld(spot: PlaceSpot, lx: number, lz: number): [number, number] {
  const c = Math.cos(spot.facing);
  const n = Math.sin(spot.facing);
  return [spot.x + lx * c + lz * n, spot.z - lx * n + lz * c];
}

type LocalShape = { k: 'circle'; x: number; z: number; r: number } | { k: 'rect'; x: number; z: number; hx: number; hz: number; yaw: number };
const circle = (x: number, z: number, r: number): LocalShape => ({ k: 'circle', x, z, r });
const rect = (x: number, z: number, hx: number, hz: number, yaw = 0): LocalShape => ({ k: 'rect', x, z, hx, hz, yaw });

function shapeToWorld(spot: PlaceSpot, s: LocalShape): Shape {
  const [x, z] = placeToWorld(spot, s.x, s.z);
  return s.k === 'circle' ? { k: 'circle', x, z, r: s.r } : { k: 'rect', x, z, hx: s.hx, hz: s.hz, yaw: spot.facing + s.yaw };
}

// ───────── the seven places, measured from their building files ─────────

/** A seat in a place's own coordinates: hips over (x, z), seat top `h` above the plot, facing the front (+Z). */
type LocalSeat = { id: string; x: number; z: number; h: number; low?: boolean };

type PlacePlan = {
  /** Walls, planters, hedges and other things that stand on the plot. */
  solid: LocalShape[];
  /** Plinths, steps and paving that can be walked on: [shape, height above the plot]. */
  raised: [LocalShape, number][];
  /** Where to stand at the front door (the character faces the building from here). */
  door: [number, number];
  seats?: LocalSeat[];
  /** Where to sit with the laptop. */
  work?: LocalSeat;
};

// Skill Garden planters: the same ring and angles as SkillGarden.tsx.
const BED_RING = 1.2;
const BED_ANGLES = skillBeds.map((_, i) => (40 + i * (280 / (skillBeds.length - 1))) * DEG);

const PLANS: Record<LocationId, PlacePlan> = {
  home: {
    // Home.tsx: walls 2.1 × 1.6, the garden wall and hedges on the plinth, a lamp by the door.
    solid: [rect(0, 0, 1.05, 0.8), rect(0.62, 1.13, 0.475, 0.045), circle(1.05, 1.12, 0.2), circle(-1.05, 0.98, 0.2), circle(-1.18, 0.62, 0.15), circle(-1.12, 1.12, 0.03)],
    raised: [
      [rect(0, 0.1, 1.375, 1.125), 0.08],
      [rect(1.48, 0.05, 0.375, 0.75), 0.05],
    ],
    door: [-0.55, 1.0],
    seats: [{ id: 'home-step', x: -0.2, z: 1.16, h: 0.08, low: true }],
  },
  'dev-studio': {
    // DevStudio.tsx: solid core and side block, the glazed front at z 0.55, two columns, two planters.
    solid: [rect(0.05, -0.4, 1.35, 0.45), rect(-1.0, 0.35, 0.275, 0.4), rect(0.4, 0.3, 1.03, 0.26), circle(-0.95, 1.0, 0.04), circle(1.35, 1.0, 0.04), rect(1.25, 1.15, 0.17, 0.17), rect(-1.15, 1.15, 0.17, 0.17)],
    raised: [[rect(0, 0.12, 1.525, 1.225), 0.08]],
    door: [0.3, 0.8],
    work: { id: 'studio-step', x: 0.45, z: 1.27, h: 0.08, low: true },
  },
  'security-lab': {
    // SecurityLab.tsx: the drum (centre z -0.32), the entrance pavilion, a bench and a shrub.
    solid: [circle(0, -0.32, 1.06), rect(0.05, 0.75, 0.625, 0.425), rect(-0.85, 1.05, 0.25, 0.08), circle(0.98, 0.95, 0.21)],
    raised: [
      [circle(0, -0.32, 1.36), 0.08],
      [rect(0, 1.0, 0.75, 0.45), 0.05],
    ],
    door: [0.05, 1.33],
    seats: [{ id: 'lab-bench', x: -0.85, z: 1.07, h: 0.24 }],
  },
  booknest: {
    // BookNest.tsx: the round glass pavilion on a stone disc.
    solid: [circle(0, 0, 1.25)],
    raised: [[circle(0, 0, 1.64), 0.08]],
    door: [0, 1.42],
  },
  'automation-office': {
    // AutomationOffice.tsx: walls 2.6 × 1.8, planting and the parcel trolley by the door.
    solid: [rect(0, 0, 1.3, 0.9), circle(-1.35, 1.0, 0.19), rect(1.25, 1.05, 0.14, 0.12)],
    raised: [[rect(0, 0.12, 1.525, 1.175), 0.08]],
    door: [-0.82, 1.1],
    work: { id: 'office-step', x: 0.3, z: 1.22, h: 0.08, low: true },
  },
  'skill-garden': {
    // SkillGarden.tsx: seven planters round a pergola (open at the front), and a bench under it.
    solid: [
      ...BED_ANGLES.map((a) => rect(Math.sin(a) * BED_RING, Math.cos(a) * BED_RING, 0.3, 0.21, a)),
      circle(-0.42, -0.42, 0.035),
      circle(0.42, -0.42, 0.035),
      circle(-0.42, 0.42, 0.035),
      circle(0.42, 0.42, 0.035),
      rect(0, -0.18, 0.29, 0.1),
    ],
    raised: [
      [circle(0, 0, 1.92), 0.04],
      [circle(0, 0, 1.8), 0.06],
    ],
    door: [0, 0.95],
    seats: [{ id: 'garden-bench', x: 0, z: -0.16, h: 0.36 }],
  },
  mailbox: {
    // Mailbox.tsx: the post box, two plants, and the lantern at the end of the jetty.
    solid: [rect(0, 0, 0.2, 0.28), circle(-0.42, 0.28, 0.15), circle(0.43, 0.3, 0.12), circle(0.24, -2.15, 0.035)],
    raised: [[circle(0, 0.05, 0.58), 0.05]],
    door: [0, 0.6],
  },
};

/** The Skill Garden planters (world positions), for looking at the flowers. */
export const gardenBeds = () => {
  const spot = SPOTS.find((s) => s.id === 'skill-garden')!;
  return BED_ANGLES.map((a) => {
    const [x, z] = placeToWorld(spot, Math.sin(a) * BED_RING, Math.cos(a) * BED_RING);
    const [sx, sz] = placeToWorld(spot, Math.sin(a) * 0.8, Math.cos(a) * 0.8);
    return { x, z, standX: sx, standZ: sz };
  });
};

// ───────── the whole world ─────────

export type ObstacleKind = 'building' | 'tree' | 'shrub' | 'rock' | 'lamp' | 'bench' | 'lighthouse' | 'rail';
export type Obstacle = { shape: Shape; kind: ObstacleKind };

export type Seat = {
  id: string;
  /** Where the hips go when seated, and the top of the seat (world height). */
  x: number;
  z: number;
  y: number;
  /** The direction the sitter faces. */
  yaw: number;
  /** Where to stand, in front of the seat, before sitting down. */
  standX: number;
  standZ: number;
  /** A low seat (a step or the edge of a plinth): sit with the knees up. */
  low: boolean;
  /** How far the seat is above where the feet rest. */
  drop: number;
  /** The legs hang free (the end of the jetty). */
  hang?: boolean;
  /** The place whose plot the seat is on (the building rises a little while hovered or open). */
  placeId?: LocationId;
};

/** A walkable deck over water: the footbridge and the Mailbox jetty. */
export type Deck = { kind: 'bridge' | 'jetty'; shape: Rect; /** half-width of the walkable strip down the middle */ band: number; y: (x: number, z: number) => number };

export type PlaceInfo = {
  id: LocationId;
  /** Where to stand at the front door, and the direction that faces the door. */
  door: { x: number; z: number; yaw: number };
  seats: Seat[];
  work?: Seat;
};

export type Tree = { x: number; z: number; r: number; kind: 'tree' | 'orchard' | 'cypress' };

export type WorldShape = {
  obstacles: Obstacle[];
  raised: { shape: Shape; y: number; placeId?: LocationId }[];
  decks: Deck[];
  places: Record<LocationId, PlaceInfo>;
  /** The four benches beside the path. */
  benches: Seat[];
  trees: Tree[];
  lighthouse: { x: number; z: number; yaw: number };
};

/** How far in front of a seat the sitter stands before sitting down. */
const STAND_OFF = 0.3;

function makeSeat(id: string, x: number, z: number, y: number, yaw: number, low: boolean, placeId?: LocationId): Seat {
  const off = low ? STAND_OFF - 0.02 : STAND_OFF;
  const standX = x + Math.sin(yaw) * off;
  const standZ = z + Math.cos(yaw) * off;
  // The feet rest on the ground in front (a plinth step is a little above it).
  const drop = Math.max(0, y - heightAt(standX, standZ));
  return { id, x, z, y, yaw, standX, standZ, low, drop, placeId };
}

function build(): WorldShape {
  const obstacles: Obstacle[] = [];
  const raised: WorldShape['raised'] = [];
  const decks: Deck[] = [];
  const places = {} as Record<LocationId, PlaceInfo>;

  for (const spot of SPOTS) {
    const plan = PLANS[spot.id];
    const plotY = heightAt(spot.x, spot.z); // where PlaceAnchor stands the building
    for (const s of plan.solid) obstacles.push({ shape: shapeToWorld(spot, s), kind: 'building' });
    for (const [s, h] of plan.raised) raised.push({ shape: shapeToWorld(spot, s), y: plotY + h, placeId: spot.id });
    const seat = (s: LocalSeat) => {
      const [x, z] = placeToWorld(spot, s.x, s.z);
      return makeSeat(s.id, x, z, plotY + s.h, spot.facing, !!s.low, spot.id);
    };
    const [dx, dz] = placeToWorld(spot, plan.door[0], plan.door[1]);
    places[spot.id] = {
      id: spot.id,
      door: { x: dx, z: dz, yaw: spot.facing + Math.PI },
      seats: (plan.seats ?? []).map(seat),
      work: plan.work ? seat(plan.work) : undefined,
    };
    if (spot.id === 'mailbox') {
      // The jetty (Mailbox.tsx): a deck 0.62 wide reaching 2.1 out over the lake, 0.105 below the plot.
      const [x, z] = placeToWorld(spot, 0, -1.22);
      const deckY = plotY - 0.105;
      decks.push({ kind: 'jetty', shape: { k: 'rect', x, z, hx: 0.31, hz: 1.05, yaw: spot.facing }, band: 0.2, y: (px, pz) => Math.max(deckY, heightAt(px, pz)) });
      // The end of the jetty is a seat: facing the lake, legs over the water (stand a step back first).
      const [ex, ez] = placeToWorld(spot, -0.07, -2.2);
      const [sx, sz] = placeToWorld(spot, -0.07, -1.9);
      places[spot.id].seats.push({ id: 'jetty-end', x: ex, z: ez, y: deckY, yaw: spot.facing + Math.PI, standX: sx, standZ: sz, low: false, drop: 0, hang: true });
    }
  }

  // Scenery (scenery.ts): how far round each thing the character's body has to keep (its own radius is added later).
  const { orchard, trees, cypress, shrubs, rocks } = getScatter();
  const treeList: Tree[] = [];
  for (const t of orchard) {
    obstacles.push({ shape: { k: 'circle', x: t.x, z: t.z, r: t.sx }, kind: 'tree' });
    treeList.push({ x: t.x, z: t.z, r: t.sx, kind: 'orchard' });
  }
  trees.forEach((t, i) => {
    // Even trees wear the wide crown, odd ones the tall one (Nature.tsx); low branches reach about this far.
    const r = t.sx * (i % 2 === 0 ? 0.95 : 0.85);
    obstacles.push({ shape: { k: 'circle', x: t.x, z: t.z, r }, kind: 'tree' });
    treeList.push({ x: t.x, z: t.z, r, kind: 'tree' });
  });
  for (const t of cypress) {
    obstacles.push({ shape: { k: 'circle', x: t.x, z: t.z, r: 0.27 * t.sx }, kind: 'tree' });
    treeList.push({ x: t.x, z: t.z, r: 0.27 * t.sx, kind: 'cypress' });
  }
  for (const s of shrubs) obstacles.push({ shape: { k: 'circle', x: s.x, z: s.z, r: 0.85 * Math.max(s.sx, s.sz) }, kind: 'shrub' });
  for (const s of rocks) obstacles.push({ shape: { k: 'circle', x: s.x, z: s.z, r: 0.85 * Math.max(s.sx, s.sz) }, kind: 'rock' });
  for (const l of getLamps()) obstacles.push({ shape: { k: 'circle', x: l.x, z: l.z, r: 0.06 }, kind: 'lamp' });

  // Path benches (Landmarks.tsx): seat 0.5 × 0.16 at 0.2 high, back rest behind it.
  const benches = getBenches().map((b, i) => {
    const c = -0.01;
    obstacles.push({ shape: { k: 'rect', x: b.x + Math.sin(b.yaw) * c, z: b.z + Math.cos(b.yaw) * c, hx: 0.26, hz: 0.09, yaw: b.yaw }, kind: 'bench' });
    return makeSeat(`bench-${i}`, b.x + Math.sin(b.yaw) * 0.01, b.z + Math.cos(b.yaw) * 0.01, b.y + 0.235, b.yaw, false);
  });

  // Lighthouse and the keeper's cottage beside it (Landmarks.tsx).
  obstacles.push({ shape: { k: 'circle', x: LIGHTHOUSE.x, z: LIGHTHOUSE.z, r: 0.68 }, kind: 'lighthouse' });
  {
    const c = Math.cos(LIGHTHOUSE_ANGLE);
    const n = Math.sin(LIGHTHOUSE_ANGLE);
    const lx = 0.95;
    const lz = 0.1;
    obstacles.push({
      shape: { k: 'rect', x: LIGHTHOUSE.x + lx * c + lz * n, z: LIGHTHOUSE.z - lx * n + lz * c, hx: 0.47, hz: 0.35, yaw: LIGHTHOUSE_ANGLE - 0.25 },
      kind: 'lighthouse',
    });
  }

  // Footbridge (Landmarks.tsx): a deck 0.7 wide between rails, arching 0.2 above its ends.
  if (BRIDGE) {
    const { x, z, yaw, span } = BRIDGE;
    const base = bridgeBaseY();
    const shape: Rect = { k: 'rect', x, z, hx: 0.35, hz: span / 2, yaw };
    decks.push({
      kind: 'bridge',
      shape,
      band: 0.19,
      y: (px, pz) => {
        const s = Math.min(1, Math.max(0, toLocal(shape, px, pz)[1] / span + 0.5));
        return base + 0.2 * Math.sin(Math.PI * s) + 0.025;
      },
    });
    for (const side of [-0.34, 0.34]) {
      const c = Math.cos(yaw);
      const n = Math.sin(yaw);
      obstacles.push({ shape: { k: 'rect', x: x + side * c, z: z - side * n, hx: 0.02, hz: span / 2, yaw }, kind: 'rail' });
    }
  }

  return {
    obstacles,
    raised,
    decks,
    places,
    benches,
    trees: treeList,
    lighthouse: { x: LIGHTHOUSE.x, z: LIGHTHOUSE.z, yaw: LIGHTHOUSE_ANGLE },
  };
}

let world: WorldShape | null = null;
/** The walkable world's shape (worked out once). */
export const getWorldShape = () => (world ??= build());

/** True if (x, z) is on a deck (inside its walkable strip, or anywhere on it when `whole`). */
export function onDeck(d: Deck, x: number, z: number, whole = false) {
  const [u, v] = toLocal(d.shape, x, z);
  return Math.abs(v) <= d.shape.hz - (whole ? 0 : 0.03) && Math.abs(u) <= (whole ? d.shape.hx : d.band);
}

/**
 * The height of whatever the character would stand on at (x, z): the ground, a plinth or step, the
 * bridge or the jetty. `placeId` names the place whose plot it is (that building lifts when hovered).
 */
export function surfaceAt(x: number, z: number): { y: number; placeId?: LocationId } {
  const w = getWorldShape();
  for (const d of w.decks) if (onDeck(d, x, z, true)) return { y: d.y(x, z) };
  let y = heightAt(x, z);
  let placeId: LocationId | undefined;
  for (const r of w.raised) {
    if (r.y > y && shapeDistance(r.shape, x, z) <= 0) {
      y = r.y;
      placeId = r.placeId;
    }
  }
  return { y, placeId };
}
