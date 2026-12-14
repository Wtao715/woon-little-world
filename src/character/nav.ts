// The walk grid and route finding for the character.
//
// The island is covered by a grid of small square cells (0.15 units: about a hand's width next to the
// character). A cell is walkable when it is dry land inside the island's edge, not too steep, and clear
// of every obstacle by the character's radius, or when it is on the footbridge or the jetty.
// Routes are found with A* (eight directions, never cutting past a blocked corner), straightened wherever
// the straight line is clear and no dearer, then rounded a little. "Clear" means every cell the line
// touches is walkable and the character's body keeps clear of every obstacle all along it. Footpath cells
// are cheaper, so routes follow the path when that is sensible and cut across the grass when it is much
// shorter.

import { PATH_LOOP } from '../world3d/paths';
import { WATER_Y, heightAt, rimRadius } from '../world3d/terrain';
import { getWorldShape, onDeck, shapeDistance, shapeReach, toLocal } from './footprints';

/** Cell size, in island units. */
export const CELL = 0.15;
/** The character's radius: how far its body keeps from obstacles. */
export const AGENT_R = 0.12;
const HALF = 12.3; // the island's farthest point (the lighthouse headland) is about 11.4 from the centre
const N = Math.ceil((2 * HALF) / CELL);
const ORIGIN = -(N * CELL) / 2;

const COST_GRASS = 1;
const COST_PATH = 0.62;
const COST_NEAR_PATH = 0.82;
/** Extra cost near obstacles (keeps a little space) and near the island's edge (routes avoid the cliff). */
const COST_NEAR_OBSTACLE = 0.35;
const COST_NEAR_EDGE = 0.45;
/**
 * How close the middle of the character may come to anything anywhere along a route: about half its
 * width, so a shoulder never slips into a wall. (Cell centres keep AGENT_R; the stretches between them
 * are checked against the obstacles listed near each cell.)
 */
const BODY_R = 0.1;
const HALF_DIAGONAL = CELL * Math.SQRT1_2;
/** On the bridge and the jetty: how far beyond its walkway (the deck's `band`) the character may step. */
const DECK_SLACK = 0.05;

export type Nav = {
  n: number;
  cell: number;
  origin: number;
  /** 1 where the character can stand. */
  walk: Uint8Array;
  /** Cost of crossing each cell (relative to grass). */
  cost: Float32Array;
  /** Connected area each walkable cell belongs to (0 = not walkable). */
  comp: Int32Array;
  /** The area that holds the front doors: everything the character can reach. */
  main: number;
  /** Obstacles near each cell: indices into the world's obstacles, nearList[nearStart[i] .. nearStart[i + 1]). */
  nearStart: Int32Array;
  nearList: Int32Array;
  /** The deck each cell is on (its index + 1; 0 = none). */
  deckOf: Uint8Array;
  buildMs: number;
};

export type Point = [number, number];

const cellX = (gx: number) => ORIGIN + (gx + 0.5) * CELL;
const toCell = (v: number) => Math.floor((v - ORIGIN) / CELL);

/**
 * Builds the grid in steps (a generator), so it can be spread over idle moments instead of blocking a
 * frame: each `yield` is a safe place to pause.
 */
function* buildSteps(): Generator<void, Nav> {
  const t0 = performance.now();
  let paused = 0;
  const world = getWorldShape();
  const total = N * N;
  const walk = new Uint8Array(total);
  const cost = new Float32Array(total).fill(COST_GRASS);
  const height = new Float32Array(total);
  const deckOf = new Uint8Array(total);
  const known = new Uint8Array(total);
  const deckBoxes = world.decks.map((d, k) => {
    const r = Math.hypot(d.shape.hx, d.shape.hz);
    return { d, k, x0: d.shape.x - r, x1: d.shape.x + r, z0: d.shape.z - r, z1: d.shape.z + r };
  });
  const pause = function* () {
    const t = performance.now();
    yield;
    paused += performance.now() - t;
  };

  // 1. Ground: dry, inside the edge. Decks are walkable over the water. (heightAt already digs out the
  //    lake and the stream, so "high enough above the water" also keeps the character's feet dry.)
  for (let gz = 0; gz < N; gz++) {
    const z = cellX(gz);
    for (let gx = 0; gx < N; gx++) {
      const x = cellX(gx);
      const i = gz * N + gx;
      const r = Math.hypot(x, z);
      if (r > 12.2) continue;
      const rim = rimRadius(Math.atan2(x, z));
      let onDeckHere: (typeof deckBoxes)[number] | undefined;
      for (const b of deckBoxes) if (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && onDeck(b.d, x, z)) onDeckHere = b;
      if (onDeckHere) {
        walk[i] = 1;
        deckOf[i] = onDeckHere.k + 1;
        cost[i] = onDeckHere.d.kind === 'bridge' ? COST_PATH : 0.9;
        continue;
      }
      if (r > rim - 0.2) continue; // (only the neighbours of walkable cells need a height)
      const h = heightAt(x, z);
      height[i] = h;
      known[i] = 1;
      if (r > rim - 0.42 || h < WATER_Y + 0.16) continue;
      walk[i] = 1;
      if (r > rim - 1.1) cost[i] += COST_NEAR_EDGE;
    }
    if (gz % 4 === 3) yield* pause();
  }
  // Too steep (the lake basin, the stream banks, the waterfall lip): compare with the neighbours.
  const steep: number[] = [];
  for (let gz = 1; gz < N - 1; gz++) {
    for (let gx = 1; gx < N - 1; gx++) {
      const i = gz * N + gx;
      if (!walk[i] || deckOf[i]) continue;
      if (!known[i + 1] || !known[i - 1] || !known[i + N] || !known[i - N]) continue;
      const sx = (height[i + 1] - height[i - 1]) / (2 * CELL);
      const sz = (height[i + N] - height[i - N]) / (2 * CELL);
      if (Math.hypot(sx, sz) > 0.9) steep.push(i);
    }
  }
  for (const i of steep) walk[i] = 0;
  yield* pause();

  // 2. Obstacles, widened by the character's radius; a softer cost band just outside. Each cell also
  //    lists the obstacles close enough to matter for a line passing through it.
  const near: number[] = []; // (cell, obstacle) pairs
  for (let k = 0; k < world.obstacles.length; k++) {
    const o = world.obstacles[k];
    const reach = shapeReach(o.shape) + AGENT_R + 0.1;
    const x0 = Math.max(0, toCell(o.shape.x - reach));
    const x1 = Math.min(N - 1, toCell(o.shape.x + reach));
    const z0 = Math.max(0, toCell(o.shape.z - reach));
    const z1 = Math.min(N - 1, toCell(o.shape.z + reach));
    for (let gz = z0; gz <= z1; gz++) {
      for (let gx = x0; gx <= x1; gx++) {
        const i = gz * N + gx;
        if (!walk[i]) continue;
        const dist = shapeDistance(o.shape, cellX(gx), cellX(gz));
        if (dist < AGENT_R) walk[i] = 0;
        else {
          if (dist < AGENT_R + 0.1 && !deckOf[i]) cost[i] = Math.max(cost[i], COST_GRASS) + COST_NEAR_OBSTACLE;
          if (dist < BODY_R + HALF_DIAGONAL) near.push(i, k);
        }
      }
    }
    if (k % 40 === 39) yield* pause();
  }
  const nearStart = new Int32Array(total + 1);
  for (let p = 0; p < near.length; p += 2) nearStart[near[p] + 1]++;
  for (let i = 0; i < total; i++) nearStart[i + 1] += nearStart[i];
  const nearList = new Int32Array(near.length / 2);
  const fill = nearStart.slice(0, total);
  for (let p = 0; p < near.length; p += 2) nearList[fill[near[p]]++] = near[p + 1];

  // 3. The footpath is pleasanter to walk on.
  const band = 0.42;
  for (let s = 0; s < PATH_LOOP.length; s++) {
    const [ax, az] = PATH_LOOP[s];
    const [bx, bz] = PATH_LOOP[(s + 1) % PATH_LOOP.length];
    const x0 = Math.max(0, toCell(Math.min(ax, bx) - band));
    const x1 = Math.min(N - 1, toCell(Math.max(ax, bx) + band));
    const z0 = Math.max(0, toCell(Math.min(az, bz) - band));
    const z1 = Math.min(N - 1, toCell(Math.max(az, bz) + band));
    const vx = bx - ax;
    const vz = bz - az;
    const len2 = vx * vx + vz * vz || 1;
    for (let gz = z0; gz <= z1; gz++) {
      for (let gx = x0; gx <= x1; gx++) {
        const i = gz * N + gx;
        if (!walk[i] || deckOf[i]) continue;
        const px = cellX(gx) - ax;
        const pz = cellX(gz) - az;
        const t = Math.min(1, Math.max(0, (px * vx + pz * vz) / len2));
        const d = Math.hypot(px - vx * t, pz - vz * t);
        if (d < 0.27) cost[i] = Math.min(cost[i], COST_PATH);
        else if (d < band) cost[i] = Math.min(cost[i], COST_NEAR_PATH);
      }
    }
  }
  yield* pause();

  // 4. Connected areas (8 directions, the same corner rule as the search).
  const comp = new Int32Array(total);
  let label = 0;
  const queue = new Int32Array(total);
  for (let s = 0; s < total; s++) {
    if (!walk[s] || comp[s]) continue;
    label++;
    let head = 0;
    let tail = 0;
    queue[tail++] = s;
    comp[s] = label;
    while (head < tail) {
      const i = queue[head++];
      const gx = i % N;
      const gz = (i - gx) / N;
      for (let k = 0; k < 8; k++) {
        const nx = gx + DX[k];
        const nz = gz + DZ[k];
        if (nx < 0 || nz < 0 || nx >= N || nz >= N) continue;
        const j = nz * N + nx;
        if (!walk[j] || comp[j]) continue;
        if (k >= 4 && (!walk[gz * N + nx] || !walk[nz * N + gx])) continue;
        comp[j] = label;
        queue[tail++] = j;
      }
    }
  }
  const home = world.places.home.door;
  const main = comp[toCell(home.z) * N + toCell(home.x)];

  return { n: N, cell: CELL, origin: ORIGIN, walk, cost, comp, main, nearStart, nearList, deckOf, buildMs: performance.now() - t0 - paused };
}

// Four straight moves first, then the four diagonals.
const DX = [1, -1, 0, 0, 1, 1, -1, -1];
const DZ = [0, 0, 1, -1, 1, -1, 1, -1];

let nav: Nav | null = null;
let steps: Generator<void, Nav> | null = null;

/** The walk grid. Built once: in idle moments after `prepareNav`, or all at once on first use. */
export function getNav(): Nav {
  if (nav) return nav;
  steps ??= buildSteps();
  for (;;) {
    const r = steps.next();
    if (r.done) return (nav = r.value);
  }
}

/** Builds the grid a little at a time, between frames, so it never holds up the island. */
export function prepareNav(): Promise<Nav> {
  return new Promise((done) => {
    const work = (deadline?: IdleDeadline) => {
      if (nav) return done(nav);
      steps ??= buildSteps();
      const until = performance.now() + Math.min(8, deadline ? Math.max(4, deadline.timeRemaining()) : 6);
      while (performance.now() < until) {
        const r = steps.next();
        if (r.done) {
          nav = r.value;
          return done(nav);
        }
      }
      if (typeof requestIdleCallback === 'function') requestIdleCallback(work, { timeout: 200 });
      else setTimeout(work, 16);
    };
    work();
  });
}

const indexAt = (x: number, z: number) => {
  const gx = toCell(x);
  const gz = toCell(z);
  return gx < 0 || gz < 0 || gx >= N || gz >= N ? -1 : gz * N + gx;
};

/**
 * True if the character's body fits at (x, z), in cell i: clear of every obstacle near the cell and,
 * on the bridge or the jetty, close to the middle of the walkway (off it, only on dry land).
 */
function roomAt(g: Nav, i: number, x: number, z: number) {
  const world = getWorldShape();
  for (let k = g.nearStart[i]; k < g.nearStart[i + 1]; k++) if (shapeDistance(world.obstacles[g.nearList[k]].shape, x, z) < BODY_R) return false;
  const d = g.deckOf[i];
  if (d) {
    const deck = world.decks[d - 1];
    const [u, v] = toLocal(deck.shape, x, z);
    if (Math.abs(v) <= deck.shape.hz && Math.abs(u) <= deck.band + DECK_SLACK) return true;
    return heightAt(x, z) >= WATER_Y + 0.16;
  }
  return true;
}

/** True if the character can stand at (x, z) and it is part of the reachable island. */
export function isWalkable(x: number, z: number) {
  const g = getNav();
  const i = indexAt(x, z);
  return i >= 0 && g.walk[i] === 1 && g.comp[i] === g.main && roomAt(g, i, x, z);
}

/** The nearest point the character can reach to (x, z), within `maxDist`; null if there is none. */
export function nearestWalkable(x: number, z: number, maxDist = 6): Point | null {
  const g = getNav();
  const cx = toCell(x);
  const cz = toCell(z);
  const kMax = Math.ceil(maxDist / CELL);
  let best = -1;
  let bestD = Infinity;
  for (let k = 0; k <= kMax; k++) {
    if (best >= 0 && (k - 1) * CELL > bestD) break;
    for (let gz = cz - k; gz <= cz + k; gz++) {
      if (gz < 0 || gz >= N) continue;
      const edge = gz === cz - k || gz === cz + k;
      for (let gx = cx - k; gx <= cx + k; gx += edge ? 1 : 2 * k || 1) {
        if (gx < 0 || gx >= N) continue;
        const i = gz * N + gx;
        if (!g.walk[i] || g.comp[i] !== g.main) continue;
        const d = Math.hypot(cellX(gx) - x, cellX(gz) - z);
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      }
    }
  }
  if (best < 0) return null;
  const gx = best % N;
  return [cellX(gx), cellX((best - gx) / N)];
}

/**
 * Cost of walking the straight line from a to b (each cell's cost × the distance across it), or -1 if
 * the character cannot walk it. Every cell the line touches must be walkable (it never clips a blocked
 * corner), and where the line passes near an obstacle or along a deck it is checked every 2 cm so the
 * character's body keeps clear.
 */
export function lineCost(ax: number, az: number, bx: number, bz: number): number {
  const g = getNav();
  const dx = bx - ax;
  const dz = bz - az;
  const len = Math.hypot(dx, dz);
  let gx = toCell(ax);
  let gz = toCell(az);
  const sx = dx > 0 ? 1 : -1;
  const sz = dz > 0 ? 1 : -1;
  // Cell by cell along the line (Amanatides & Woo): t is how far along it, 0 → 1.
  const tdx = dx !== 0 ? CELL / Math.abs(dx) : Infinity;
  const tdz = dz !== 0 ? CELL / Math.abs(dz) : Infinity;
  let tx = dx !== 0 ? (ORIGIN + (gx + (dx > 0 ? 1 : 0)) * CELL - ax) / dx : Infinity;
  let tz = dz !== 0 ? (ORIGIN + (gz + (dz > 0 ? 1 : 0)) * CELL - az) / dz : Infinity;
  let t = 0;
  let total = 0;
  for (;;) {
    if (gx < 0 || gz < 0 || gx >= N || gz >= N) return -1;
    const i = gz * N + gx;
    if (!g.walk[i] || g.comp[i] !== g.main) return -1;
    const t1 = Math.min(tx, tz, 1);
    if (g.nearStart[i] !== g.nearStart[i + 1] || g.deckOf[i]) {
      const n = Math.max(1, Math.ceil(((t1 - t) * len) / 0.02));
      for (let s = 0; s <= n; s++) {
        const u = t + ((t1 - t) * s) / n;
        if (!roomAt(g, i, ax + dx * u, az + dz * u)) return -1;
      }
    }
    total += g.cost[i] * (t1 - t) * len;
    if (t1 >= 1) return total;
    if (tx < tz) {
      gx += sx;
      t = tx;
      tx += tdx;
    } else if (tz < tx) {
      gz += sz;
      t = tz;
      tz += tdz;
    } else {
      // Exactly through a corner: both cells beside it must be walkable (never squeeze past a blocked corner).
      if (!g.walk[gz * N + gx + sx] || !g.walk[(gz + sz) * N + gx]) return -1;
      gx += sx;
      gz += sz;
      t = tx;
      tx += tdx;
      tz += tdz;
    }
  }
}

// ───────── A* ─────────

let gScore = new Float64Array(0);
let parent = new Int32Array(0);
let closed = new Uint8Array(0);

/** A minimal binary heap of cell indices ordered by f. */
class Heap {
  private idx: number[] = [];
  private key: number[] = [];
  get size() {
    return this.idx.length;
  }
  push(i: number, f: number) {
    const a = this.idx;
    const k = this.key;
    let n = a.length;
    a.push(i);
    k.push(f);
    while (n > 0) {
      const p = (n - 1) >> 1;
      if (k[p] <= f) break;
      a[n] = a[p];
      k[n] = k[p];
      n = p;
    }
    a[n] = i;
    k[n] = f;
  }
  pop(): number {
    const a = this.idx;
    const k = this.key;
    const top = a[0];
    const lastI = a.pop()!;
    const lastF = k.pop()!;
    const len = a.length;
    if (len > 0) {
      let n = 0;
      for (;;) {
        let c = 2 * n + 1;
        if (c >= len) break;
        if (c + 1 < len && k[c + 1] < k[c]) c++;
        if (k[c] >= lastF) break;
        a[n] = a[c];
        k[n] = k[c];
        n = c;
      }
      a[n] = lastI;
      k[n] = lastF;
    }
    return top;
  }
}

/** Search tuning (exposed for tests). */
export const tuning = { heuristic: 0.8 };

export type Route = {
  /** Smoothed route from the start to the goal, in island coordinates. */
  points: Point[];
  /** Where it ends (the target, or the nearest reachable point to it). */
  goal: Point;
  /** False if the target itself could not be reached and the route stops short of it. */
  exact: boolean;
  /** Cells the search looked at, and the time it took (for tests). */
  explored: number;
  ms: number;
};

/** Plans a route from (sx, sz) to (tx, tz). Null only if the start is nowhere near walkable ground. */
export function findRoute(sx: number, sz: number, tx: number, tz: number): Route | null {
  const t0 = performance.now();
  const g = getNav();
  const total = N * N;
  if (gScore.length !== total) {
    gScore = new Float64Array(total);
    parent = new Int32Array(total);
    closed = new Uint8Array(total);
  }
  // Start: where the character is (or the nearest walkable point, if it has been nudged off the grid).
  let start = indexAt(sx, sz);
  if (start < 0 || !g.walk[start] || g.comp[start] !== g.main) {
    const p = nearestWalkable(sx, sz, 3);
    if (!p) return null;
    start = indexAt(p[0], p[1]);
  }
  // Goal: the target, or the nearest reachable point to it.
  let exact = true;
  let goal = indexAt(tx, tz);
  if (goal < 0 || !g.walk[goal] || g.comp[goal] !== g.main) {
    const p = nearestWalkable(tx, tz, 12);
    if (!p) return null;
    goal = indexAt(p[0], p[1]);
    exact = false;
  }

  gScore.fill(Infinity);
  closed.fill(0);
  const gxGoal = goal % N;
  const gzGoal = (goal - gxGoal) / N;
  // The estimate of the cost still to go: a little above the cheapest cell cost, so the search stays quick
  // while routes still choose the footpath when it is on the way.
  const H = tuning.heuristic * CELL;
  const heur = (i: number) => {
    const gx = i % N;
    const dx = Math.abs(gx - gxGoal);
    const dz = Math.abs((i - gx) / N - gzGoal);
    return H * (Math.max(dx, dz) + 0.41421356 * Math.min(dx, dz));
  };
  const heap = new Heap();
  gScore[start] = 0;
  parent[start] = -1;
  heap.push(start, heur(start));
  let explored = 0;
  let found = start === goal;
  while (heap.size && !found) {
    const i = heap.pop();
    if (closed[i]) continue;
    closed[i] = 1;
    explored++;
    if (i === goal) {
      found = true;
      break;
    }
    const gx = i % N;
    const gz = (i - gx) / N;
    for (let k = 0; k < 8; k++) {
      const nx = gx + DX[k];
      const nz = gz + DZ[k];
      if (nx < 0 || nz < 0 || nx >= N || nz >= N) continue;
      const j = nz * N + nx;
      if (!g.walk[j] || closed[j]) continue;
      if (k >= 4 && (!g.walk[gz * N + nx] || !g.walk[nz * N + gx])) continue;
      const step = (k >= 4 ? Math.SQRT2 : 1) * CELL * 0.5 * (g.cost[i] + g.cost[j]);
      const tentative = gScore[i] + step;
      if (tentative < gScore[j]) {
        gScore[j] = tentative;
        parent[j] = i;
        heap.push(j, tentative + heur(j));
      }
    }
  }
  if (!found) return null; // (cannot happen: start and goal share an area)

  // Cells from start to goal, with the cost so far at each.
  const cells: number[] = [];
  for (let i = goal; i !== -1; i = parent[i]) cells.push(i);
  cells.reverse();
  const pts: Point[] = cells.map((i) => {
    const gx = i % N;
    return [cellX(gx), cellX((i - gx) / N)];
  });
  const costs = cells.map((i) => gScore[i]);
  // Start exactly where the character is, end exactly on the target when there is room to stand there
  // (otherwise in the middle of the target's cell).
  pts[0] = [sx, sz];
  if (exact) {
    if (lineCost(pts[pts.length - 1][0], pts[pts.length - 1][1], tx, tz) >= 0) pts[pts.length - 1] = [tx, tz];
    else exact = false;
  }

  const points = smooth(straighten(pts, costs));
  return { points, goal: points[points.length - 1], exact, explored, ms: performance.now() - t0 };
}

/**
 * Removes needless zig-zags: from each corner, jump to the farthest later point that a straight,
 * clear line reaches for (about) the same cost, so routes still keep to the footpath.
 */
function straighten(pts: Point[], costs: number[]): Point[] {
  if (pts.length <= 2) return pts;
  const out: Point[] = [pts[0]];
  let i = 0;
  while (i < pts.length - 1) {
    let best = i + 1;
    let misses = 0;
    // (Looking up to about 12 units ahead; once the line is dearer for a while, it only gets worse.)
    for (let j = i + 2; j < pts.length && j <= i + 80; j++) {
      const c = lineCost(pts[i][0], pts[i][1], pts[j][0], pts[j][1]);
      if (c < 0) break;
      if (c <= (costs[j] - costs[i]) * 1.03 + 0.03) {
        best = j;
        misses = 0;
      } else if (++misses > 12) break;
    }
    out.push(pts[best]);
    i = best;
  }
  return out;
}

/** Rounds the corners a little (Chaikin), keeping any corner whose rounded version would touch an obstacle. */
function smooth(pts: Point[]): Point[] {
  let cur = pts;
  for (let pass = 0; pass < 2 && cur.length > 2; pass++) {
    const next: Point[] = [cur[0]];
    for (let i = 1; i < cur.length - 1; i++) {
      const [px, pz] = cur[i - 1];
      const [x, z] = cur[i];
      const [nx, nz] = cur[i + 1];
      const lenIn = Math.hypot(x - px, z - pz);
      const lenOut = Math.hypot(nx - x, nz - z);
      // Cut at most 0.35 units from each side of the corner.
      const a = Math.min(0.25, 0.35 / (lenIn || 1));
      const b = Math.min(0.25, 0.35 / (lenOut || 1));
      const q: Point = [x + (px - x) * a, z + (pz - z) * a];
      const r: Point = [x + (nx - x) * b, z + (nz - z) * b];
      if (lineCost(q[0], q[1], r[0], r[1]) >= 0) next.push(q, r);
      else next.push(cur[i]);
    }
    next.push(cur[cur.length - 1]);
    cur = next;
  }
  // Drop points that nearly coincide.
  const out: Point[] = [cur[0]];
  for (let i = 1; i < cur.length; i++) {
    const [x, z] = cur[i];
    const [lx, lz] = out[out.length - 1];
    if (Math.hypot(x - lx, z - lz) > 0.04 || i === cur.length - 1) out.push(cur[i]);
  }
  return out;
}

let walkDist = new Float32Array(0);
let walkDone = new Uint8Array(0);

/**
 * How far the character would walk from (x, z) to every cell (Infinity where it cannot go), moving
 * through the grid's eight directions: a little longer than a smoothed route, but right about the
 * river, the lake and the buildings in between (a few milliseconds; the buffer is reused).
 */
export function walkDistances(x: number, z: number): Float32Array {
  const g = getNav();
  const total = N * N;
  if (walkDist.length !== total) {
    walkDist = new Float32Array(total);
    walkDone = new Uint8Array(total);
  }
  const dist = walkDist;
  const done = walkDone;
  dist.fill(Infinity);
  done.fill(0);
  let start = indexAt(x, z);
  if (start < 0 || !g.walk[start] || g.comp[start] !== g.main) {
    const p = nearestWalkable(x, z, 3);
    if (!p) return dist;
    start = indexAt(p[0], p[1]);
  }
  const heap = new Heap();
  dist[start] = 0;
  heap.push(start, 0);
  while (heap.size) {
    const i = heap.pop();
    if (done[i]) continue;
    done[i] = 1;
    const d = dist[i];
    const gx = i % N;
    const gz = (i - gx) / N;
    for (let k = 0; k < 8; k++) {
      const nx = gx + DX[k];
      const nz = gz + DZ[k];
      if (nx < 0 || nz < 0 || nx >= N || nz >= N) continue;
      const j = nz * N + nx;
      if (!g.walk[j] || done[j]) continue;
      if (k >= 4 && (!g.walk[gz * N + nx] || !g.walk[nz * N + gx])) continue;
      const nd = d + (k >= 4 ? Math.SQRT2 * CELL : CELL);
      if (nd < dist[j]) {
        dist[j] = nd;
        heap.push(j, nd);
      }
    }
  }
  return dist;
}

/** Length of a route. */
export const routeLength = (pts: Point[]) => pts.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0);

/** Cell centre and index helpers, for the debug overlay and tests. */
export const navCell = { centre: cellX, of: indexAt };
