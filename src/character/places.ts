// Places worth walking to on the island: front doors, benches and steps, trees, the garden beds, the
// lake shore, the jetty, the bridge, the lighthouse, viewpoints round the edge and open meadows.
// Each one says where to stand, which way to face and what the character may do there. All of them
// come from the world's own data (layout, terrain, scenery), so they move if the island changes.

import type { LocationId } from '../data/locations';
import { LAKE, LIGHTHOUSE_ANGLE, spotById } from '../world3d/layout';
import { TAU, angleOf, fromPolar, rng } from '../world3d/math';
import { BRIDGE } from '../world3d/paths';
import { WATERFALL, lakeE, rimRadius } from '../world3d/terrain';
import { gardenBeds, getWorldShape, placeToWorld, type Seat } from './footprints';
import { AGENT_R, getNav, isWalkable, navCell, nearestWalkable } from './nav';

/** What the character does at a place. */
export type Act = 'visit' | 'sit' | 'work' | 'observe' | 'lookUp' | 'relax' | 'stargaze' | 'stretch' | 'stroll';

export type PoiKind = 'door' | 'bench' | 'seat' | 'step' | 'work' | 'tree' | 'orchard' | 'garden' | 'lake' | 'jetty' | 'bridge' | 'view' | 'lighthouse' | 'meadow';

export type Poi = {
  id: string;
  kind: PoiKind;
  /** Where to stand. */
  x: number;
  z: number;
  /** Which way to face there. */
  face: number;
  /** Part of the island (eight sectors round the edge, 8 = the middle), to spread the wandering. */
  region: number;
  acts: Act[];
  seat?: Seat;
  placeId?: LocationId;
};

export const REGIONS = 9;
export const regionOf = (x: number, z: number) =>
  Math.hypot(x, z) < 3.2 ? 8 : Math.floor((((angleOf(x, z) + TAU / 16) % TAU) + TAU) % TAU / (TAU / 8));

const faceTo = (fx: number, fz: number, tx: number, tz: number) => Math.atan2(tx - fx, tz - fz);

/** A standing point the character can reach: the point itself, or the nearest one within `tol`. */
function reachable(x: number, z: number, tol = 0.25): [number, number] | null {
  if (isWalkable(x, z)) return [x, z];
  const p = nearestWalkable(x, z, tol + 0.15);
  return p && Math.hypot(p[0] - x, p[1] - z) <= tol ? p : null;
}

/** True if nothing blocks the ground within `r` of (x, z) (for meadows: room to sit and stretch). */
function roomy(x: number, z: number, r: number) {
  const g = getNav();
  const k = Math.ceil(r / g.cell);
  const ci = navCell.of(x, z);
  if (ci < 0) return false;
  const cx = ci % g.n;
  const cz = (ci - cx) / g.n;
  for (let dz = -k; dz <= k; dz++) {
    for (let dx = -k; dx <= k; dx++) {
      if (dx * dx + dz * dz > k * k) continue;
      const i = (cz + dz) * g.n + (cx + dx);
      if (!g.walk[i] || g.comp[i] !== g.main || g.cost[i] < 0.9) return false; // keep off the footpath too
    }
  }
  return true;
}

function build(): Poi[] {
  const w = getWorldShape();
  const rand = rng(23);
  const pois: Poi[] = [];
  const add = (p: Omit<Poi, 'region'>) => pois.push({ ...p, region: regionOf(p.x, p.z) });

  // Front doors (an unhurried look round; at dawn, a stretch outside home).
  for (const place of Object.values(w.places)) {
    const at = reachable(place.door.x, place.door.z);
    if (!at) continue;
    add({ id: `door:${place.id}`, kind: 'door', x: at[0], z: at[1], face: place.door.yaw, acts: place.id === 'home' ? ['visit', 'stretch'] : ['visit'], placeId: place.id });
    for (const seat of place.seats) {
      const st = reachable(seat.standX, seat.standZ);
      if (!st) continue;
      const kind: PoiKind = seat.id === 'jetty-end' ? 'jetty' : seat.low ? 'step' : 'seat';
      const acts: Act[] = seat.id === 'jetty-end' ? ['sit', 'stargaze'] : seat.low ? ['sit', 'stargaze'] : ['sit'];
      add({ id: `seat:${seat.id}`, kind, x: st[0], z: st[1], face: seat.yaw, acts, seat: { ...seat, standX: st[0], standZ: st[1] }, placeId: place.id });
    }
    if (place.work) {
      const st = reachable(place.work.standX, place.work.standZ);
      if (st) add({ id: `work:${place.id}`, kind: 'work', x: st[0], z: st[1], face: place.work.yaw, acts: ['work'], seat: { ...place.work, standX: st[0], standZ: st[1] }, placeId: place.id });
    }
  }

  // Benches beside the path: sit, or open the laptop for a while.
  for (const b of w.benches) {
    const st = reachable(b.standX, b.standZ);
    if (st) add({ id: `seat:${b.id}`, kind: 'bench', x: st[0], z: st[1], face: b.yaw, acts: ['sit', 'work', 'stargaze'], seat: { ...b, standX: st[0], standZ: st[1] } });
  }

  // Trees: stand under the crown's edge and look up into it. Up to two per part of the island, biggest first.
  const perRegion = new Map<number, number>();
  const trees = w.trees.filter((t) => t.kind === 'tree').sort((a, b) => b.r - a.r);
  for (const t of trees) {
    const region = regionOf(t.x, t.z);
    if ((perRegion.get(region) ?? 0) >= 2) continue;
    const toCentre = Math.atan2(-t.x, -t.z);
    for (let k = 0; k < 8; k++) {
      const a = toCentre + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (TAU / 8);
      const d = t.r + AGENT_R + 0.12;
      const at = reachable(t.x + Math.sin(a) * d, t.z + Math.cos(a) * d, 0.12);
      if (!at) continue;
      add({ id: `tree:${pois.length}`, kind: 'tree', x: at[0], z: at[1], face: faceTo(at[0], at[1], t.x, t.z), acts: ['lookUp', 'observe'] });
      perRegion.set(region, (perRegion.get(region) ?? 0) + 1);
      break;
    }
  }

  // The orchard behind the Security Lab: look along the rows from its inner side.
  {
    const orchard = w.trees.filter((t) => t.kind === 'orchard');
    if (orchard.length) {
      const cx = orchard.reduce((s, t) => s + t.x, 0) / orchard.length;
      const cz = orchard.reduce((s, t) => s + t.z, 0) / orchard.length;
      const reach = Math.max(...orchard.map((t) => Math.hypot(t.x - cx, t.z - cz) + t.r));
      const inward = Math.atan2(-cx, -cz);
      for (const off of [0, 0.35, -0.35, 0.7, -0.7]) {
        const [x, z] = [cx + Math.sin(inward + off) * (reach + 0.35), cz + Math.cos(inward + off) * (reach + 0.35)];
        const at = reachable(x, z, 0.3);
        if (at) {
          add({ id: 'orchard', kind: 'orchard', x: at[0], z: at[1], face: faceTo(at[0], at[1], cx, cz), acts: ['observe', 'lookUp'] });
          break;
        }
      }
    }
  }

  // The Skill Garden's planters, seen from inside the ring.
  gardenBeds().forEach((b, i) => {
    const at = reachable(b.standX, b.standZ, 0.12);
    if (at) add({ id: `garden:${i}`, kind: 'garden', x: at[0], z: at[1], face: faceTo(at[0], at[1], b.x, b.z), acts: ['observe'], placeId: 'skill-garden' });
  });

  // The lake shore, every 30°: the first dry, reachable ground out from the water.
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * TAU;
    for (let d = 1.0; d < 5; d += 0.08) {
      const x = LAKE.x + Math.sin(a) * d;
      const z = LAKE.z + Math.cos(a) * d;
      const e = lakeE(x, z);
      if (e < 1.2) continue;
      if (e > 1.7) break;
      if (isWalkable(x, z) && roomy(x, z, 0.2)) {
        add({ id: `lake:${k}`, kind: 'lake', x, z, face: faceTo(x, z, LAKE.x, LAKE.z), acts: ['observe', 'relax'] });
        break;
      }
    }
  }

  // The jetty: stand near the end and look over the lake.
  {
    const spot = spotById.mailbox;
    const [x, z] = placeToWorld(spot, -0.05, -1.75);
    const at = reachable(x, z, 0.15);
    if (at) add({ id: 'jetty', kind: 'jetty', x: at[0], z: at[1], face: spot.facing + Math.PI, acts: ['observe'], placeId: 'mailbox' });
  }

  // The footbridge: stop in the middle and watch the stream run to the waterfall.
  if (BRIDGE) {
    const at = reachable(BRIDGE.x, BRIDGE.z, 0.2);
    if (at) add({ id: 'bridge', kind: 'bridge', x: at[0], z: at[1], face: faceTo(at[0], at[1], WATERFALL.x, WATERFALL.z), acts: ['observe'] });
  }

  // The lighthouse: look up at it from beside the keeper's path.
  {
    const { x: lx, z: lz } = w.lighthouse;
    for (let k = 0; k < 16; k++) {
      const a = LIGHTHOUSE_ANGLE + Math.PI + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (TAU / 16);
      const at = reachable(lx + Math.sin(a) * 1.15, lz + Math.cos(a) * 1.15, 0.2);
      if (at) {
        add({ id: 'lighthouse', kind: 'lighthouse', x: at[0], z: at[1], face: faceTo(at[0], at[1], lx, lz), acts: ['lookUp', 'observe'] });
        break;
      }
    }
  }

  // Viewpoints round the edge, every 30°: as close to the edge as the character may go, facing out to sea.
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * TAU + 0.13;
    for (let d = 0.6; d < 2.6; d += 0.1) {
      const [x, z] = fromPolar(a, rimRadius(a) - d);
      if (isWalkable(x, z) && roomy(x, z, 0.22)) {
        add({ id: `view:${k}`, kind: 'view', x, z, face: a, acts: ['observe', 'relax', 'stargaze'] });
        break;
      }
    }
  }

  // Open meadows: room to sit on the grass, stretch or lie back and watch the sky.
  const meadows: Poi[] = [];
  const meadowCount = new Map<number, number>();
  const candidates: [number, number][] = [];
  for (let z = -9.5; z <= 9.5; z += 0.7) for (let x = -9.5; x <= 9.5; x += 0.7) candidates.push([x + (rand() - 0.5) * 0.3, z + (rand() - 0.5) * 0.3]);
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }
  for (const [x, z] of candidates) {
    if (Math.hypot(x, z) > rimRadius(angleOf(x, z)) - 1.0) continue;
    if (!isWalkable(x, z) || !roomy(x, z, 0.5)) continue;
    const region = regionOf(x, z);
    if ((meadowCount.get(region) ?? 0) >= 2) continue;
    if (meadows.some((m) => Math.hypot(m.x - x, m.z - z) < 2.4)) continue;
    const face = rand() * TAU;
    meadows.push({ id: `meadow:${meadows.length}`, kind: 'meadow', x, z, face, region, acts: ['relax', 'stargaze', 'stretch'] });
    meadowCount.set(region, (meadowCount.get(region) ?? 0) + 1);
  }
  pois.push(...meadows);
  return pois;
}

let list: Poi[] | null = null;
/** Every place worth walking to (worked out once; needs the walk grid). */
export const getPois = () => (list ??= build());
