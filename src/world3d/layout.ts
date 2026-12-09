// Where each place stands on the 3D island, and how the camera frames it.
//
// Units are roughly "metres of a scale model": the island is about 21 units across.
// Angles go round the island: 0° is the front (towards the default camera), 90° is the right-hand side.
// Every building faces outwards, so whichever way the island is turned, the visitor sees a front door.

import type { LocationId } from '../data/locations';
import { DEG, fromPolar } from './math';

export type V3 = [number, number, number];

export type PlaceSpot = {
  id: LocationId;
  /** Position round the island, in radians (0 = front). */
  angle: number;
  /** Distance from the island centre. */
  r: number;
  x: number;
  z: number;
  /** Rotation about Y that turns the building's front (+Z) to face outwards. */
  facing: number;
  /** Radius of the levelled ground the building stands on. */
  padR: number;
  /** Distance from the building origin to its front door (where the footpath passes). */
  front: number;
  /** Invisible box (local coordinates) that catches clicks and hovers. */
  hit: { size: V3; center: V3 };
  /** Height of the floating name label above the ground. */
  labelY: number;
  /** Camera framing when the place is open. */
  view: { dist: number; lookY: number; polar: number };
};

type SpotInput = Omit<PlaceSpot, 'x' | 'z' | 'facing' | 'angle'> & { angleDeg: number };

const input: SpotInput[] = [
  {
    id: 'home',
    angleDeg: -38,
    r: 6.6,
    padR: 1.6,
    front: 1.2,
    hit: { size: [2.9, 2.7, 2.4], center: [0, 1.3, 0] },
    labelY: 3.05,
    view: { dist: 9.2, lookY: 1.0, polar: 1.08 },
  },
  {
    id: 'dev-studio',
    angleDeg: -95,
    r: 6.5,
    padR: 1.7,
    front: 1.25,
    hit: { size: [3.1, 2.6, 2.5], center: [0, 1.25, 0] },
    labelY: 2.95,
    view: { dist: 9.4, lookY: 1.05, polar: 1.08 },
  },
  {
    id: 'security-lab',
    angleDeg: 165,
    r: 5.0,
    padR: 1.75,
    front: 1.65,
    hit: { size: [2.6, 2.5, 3.0], center: [0, 1.2, 0.2] },
    labelY: 3.2,
    view: { dist: 9.6, lookY: 1.15, polar: 1.06 },
  },
  {
    id: 'booknest',
    angleDeg: -140,
    r: 6.4,
    padR: 1.75,
    front: 1.45,
    hit: { size: [3.3, 4.6, 3.3], center: [0, 2.2, 0] },
    labelY: 5.05,
    view: { dist: 13.5, lookY: 2.3, polar: 1.1 },
  },
  {
    id: 'automation-office',
    angleDeg: 108,
    r: 6.6,
    padR: 1.7,
    front: 1.2,
    hit: { size: [3.1, 2.1, 2.5], center: [0, 1.0, 0] },
    labelY: 2.55,
    view: { dist: 9.2, lookY: 0.9, polar: 1.08 },
  },
  {
    id: 'skill-garden',
    angleDeg: 6,
    r: 6.2,
    padR: 1.85,
    front: 1.35,
    hit: { size: [3.4, 1.7, 3.0], center: [0, 0.75, 0] },
    labelY: 2.15,
    view: { dist: 8.6, lookY: 0.55, polar: 1.0 },
  },
  {
    id: 'mailbox',
    angleDeg: 47,
    r: 7.35,
    padR: 0.85,
    front: 0.45,
    hit: { size: [1.2, 1.5, 1.3], center: [0, 0.7, -0.15] },
    labelY: 1.75,
    view: { dist: 7.4, lookY: 0.55, polar: 1.08 },
  },
];

export const SPOTS: PlaceSpot[] = input.map(({ angleDeg, ...s }) => {
  const angle = angleDeg * DEG;
  const [x, z] = fromPolar(angle, s.r);
  return { ...s, angle, x, z, facing: angle };
});

export const spotById = Object.fromEntries(SPOTS.map((s) => [s.id, s])) as Record<LocationId, PlaceSpot>;

/** The front door of each place: where the island footpath passes by. */
export function doorPoint(s: PlaceSpot, extra = 0.55): [number, number] {
  return fromPolar(s.angle, s.r + s.front + extra);
}

// Landmarks that are scenery, not portfolio places.
export const LIGHTHOUSE_ANGLE = -162 * DEG;
export const LAKE = { x: 2.45, z: 3.0, a: 2.45, b: 1.75, rot: 50 * DEG };
