// The character's controller: the one place that decides what the character is doing.
//
// The visitor's commands (walk here, visit this place) and the character's own plans (from the brain)
// all come here as plans. A visitor's plan always takes over at once (standing up first if seated);
// the character's own plans only start when it is free. Each frame, `tick` walks the route, turns,
// sits down or stands up, and says which animation to show. Plain TypeScript (no React, no three.js),
// so it can be run and tested on its own.

import type { LocationId } from '../data/locations';
import type { Action, ClipName, Legs } from '../world3d/avatar/rig';
import { RUN_SPEED, WALK_SPEED } from '../world3d/avatar/rig';
import { angleDiff } from '../world3d/math';
import { getWorldShape, surfaceAt, type Seat } from './footprints';
import { findRoute, isWalkable, nearestWalkable, routeLength, type Point } from './nav';
import type { Act } from './places';

export type Source = 'visitor' | 'auto';

export type Plan = {
  source: Source;
  kind: 'move' | 'visit' | 'activity';
  /** Where to walk. */
  x: number;
  z: number;
  /** Which way to face on arrival (none: keep the walking direction). */
  face?: number;
  act?: Act;
  seat?: Seat;
  /** How long to stay at it, in seconds. */
  dwell?: number;
  placeId?: LocationId;
  poiId?: string;
  /** Walking pace (defaults: an unhurried stroll for the character's own plans, a brisk walk for the visitor's). */
  speed?: number;
};

export type Mode = 'idle' | 'walk' | 'turn' | 'sitDown' | 'seated' | 'standUp' | 'act';

/** What the brain needs to know to choose the next activity. */
export type BrainHost = { x: number; z: number; clock: number };
export type Brain = { next(host: BrainHost): Plan | null; done?(plan: Plan): void };

const TURN_RATE = 5.5; // rad/s when turning on the spot
const ACCEL = 2.2;
const DECEL = 1.8;
const SIT_TIME = 0.75;
const STAND_TIME = 0.6;

/** Seconds the character stays put after the visitor sends it somewhere, before going its own way again. */
export const LINGER: [number, number] = [12, 20];
/** Seconds after a place's panel closes before the character goes its own way again. */
export const AFTER_VISIT = 5;

export class CharacterController {
  // Where the character is (on the ground plane) and which way it faces.
  x: number;
  z: number;
  yaw: number;
  /** Height of whatever the character stands on (or the floor under a seat while seated). */
  y = 0;
  /** The place whose plot the character stands or sits on (that building lifts while hovered). */
  liftPlace: LocationId | undefined;
  speed = 0;
  /** Distance walked so far (drives the stride). */
  distance = 0;
  mode: Mode = 'idle';
  plan: Plan | null = null;
  route: Point[] | null = null;
  /** The visitor's last destination (for the marker), with a counter that changes on each new one. */
  marker: { x: number; z: number; id: number } | null = null;

  /** The animation to show. */
  action: Action = { clip: 'idle' };
  /** Seconds of the controller's own clock (only runs while the island is drawn). */
  clock = 0;
  autonomy = true;
  reducedMotion = false;
  /** Which way is towards the viewer (set by the scene each frame), for a wave on arrival. */
  viewerYaw: (() => number) | null = null;

  private brain: Brain | null = null;
  private seg = 0;
  private pending: Plan | null = null;
  private timer = 0;
  private dwellLeft = 0;
  private waveLeft = 0;
  private sitFrom: Point = [0, 0];
  private sitFromY = 0;
  private visitOpen: LocationId | null = null;
  /** No wandering until then: the character starts with a few quiet seconds at home. */
  private lingerUntil = 4;
  private stuckTime = 0;
  private lastProgress = 0;
  private rand: () => number;
  private markerId = 0;
  /** Counters for tests. */
  readonly stats = { plans: 0, visitorPlans: 0, replans: 0, unreachable: 0, snaps: 0 };

  constructor(x: number, z: number, yaw: number, rand: () => number = Math.random) {
    this.x = x;
    this.z = z;
    this.yaw = yaw;
    this.rand = rand;
    this.settle();
  }

  setBrain(brain: Brain | null) {
    this.brain = brain;
  }

  // ───────── commands ─────────

  /** The visitor clicked or tapped the ground: walk there (or as near as the character can get). */
  moveTo(tx: number, tz: number): Point | null {
    const goal = isWalkable(tx, tz) ? ([tx, tz] as Point) : nearestWalkable(tx, tz, 12);
    if (!goal) {
      this.stats.unreachable++;
      return null;
    }
    this.marker = { x: goal[0], z: goal[1], id: ++this.markerId };
    this.start({ source: 'visitor', kind: 'move', x: goal[0], z: goal[1] });
    return goal;
  }

  /** A place was opened (by a click, the menu or a link): go to its front door. */
  visit(id: LocationId) {
    this.visitOpen = id;
    const door = getWorldShape().places[id].door;
    this.start({ source: 'visitor', kind: 'visit', x: door.x, z: door.z, face: door.yaw, placeId: id });
  }

  /** The place's panel closed. */
  endVisit() {
    if (!this.visitOpen) return;
    this.visitOpen = null;
    this.lingerUntil = Math.max(this.lingerUntil, this.clock + AFTER_VISIT);
  }

  /** Starts one of the character's own activities now, as if it had just chosen it (tests). */
  perform(plan: Plan) {
    this.lingerUntil = this.clock;
    this.start(plan);
  }

  /** Puts the character somewhere at once (first appearance, deep links, reduced motion). */
  place(x: number, z: number, yaw: number) {
    this.x = x;
    this.z = z;
    this.yaw = yaw;
    this.speed = 0;
    this.route = null;
    this.mode = 'idle';
    this.plan = null;
    this.pending = null;
    this.action = { clip: 'idle' };
    this.settle();
  }

  /** Stand at a place's door straight away (a deep link opens the page on a place). */
  placeAtDoor(id: LocationId) {
    const door = getWorldShape().places[id].door;
    this.place(door.x, door.z, this.viewerYaw?.() ?? door.yaw + Math.PI);
    this.visitOpen = id;
  }

  get visiting() {
    return this.visitOpen;
  }

  get lingering() {
    return this.clock < this.lingerUntil;
  }

  // ───────── per frame ─────────

  tick(dt: number) {
    this.clock += dt;
    switch (this.mode) {
      case 'walk':
        this.walk(dt);
        break;
      case 'turn':
        this.turn(dt);
        break;
      case 'sitDown':
        this.sitDown(dt);
        break;
      case 'seated':
        this.seated(dt);
        break;
      case 'standUp':
        this.standUp(dt);
        break;
      case 'act':
        this.acting(dt);
        break;
      case 'idle':
        this.idle();
        break;
    }
    if (this.mode !== 'sitDown' && this.mode !== 'seated' && this.mode !== 'standUp') this.settle();
  }

  // ───────── internals ─────────

  /** Stands the character on whatever is under it. */
  private settle() {
    const s = surfaceAt(this.x, this.z);
    this.y = s.y;
    this.liftPlace = s.placeId;
  }

  private start(plan: Plan) {
    this.stats.plans++;
    if (plan.source === 'visitor') this.stats.visitorPlans++;
    if (this.mode === 'seated' || this.mode === 'sitDown') {
      // Stand up first, then go.
      this.pending = plan;
      this.beginStandUp();
      return;
    }
    if (this.mode === 'standUp') {
      this.pending = plan;
      return;
    }
    this.go(plan);
  }

  private go(plan: Plan) {
    this.plan = plan;
    this.waveLeft = 0;
    this.dwellLeft = 0;
    if (this.reducedMotion) {
      // No walking with reduced motion: appear there, as the camera does.
      this.x = plan.x;
      this.z = plan.z;
      if (plan.face !== undefined) this.yaw = plan.face;
      this.settle();
      this.arrive();
      return;
    }
    const route = findRoute(this.x, this.z, plan.x, plan.z);
    if (!route) {
      this.stats.unreachable++;
      this.finish();
      return;
    }
    if (!route.exact && plan.kind !== 'move') {
      // An activity spot that cannot be reached exactly: settle for the nearest point.
      plan.x = route.goal[0];
      plan.z = route.goal[1];
    }
    // The visitor is waiting: a brisk walk, or a run when it is far.
    if (plan.source === 'visitor') plan.speed = routeLength(route.points) > 4.5 ? RUN_SPEED : WALK_SPEED;
    this.route = route.points;
    this.seg = 0;
    this.stuckTime = 0;
    this.lastProgress = 0;
    if (routeLength(route.points) < 0.03) {
      this.route = null;
      this.arrive();
      return;
    }
    this.mode = 'walk';
    this.action = { clip: 'move' };
  }

  private remaining() {
    const r = this.route!;
    let d = Math.hypot(r[this.seg + 1][0] - this.x, r[this.seg + 1][1] - this.z);
    for (let i = this.seg + 1; i < r.length - 1; i++) d += Math.hypot(r[i + 1][0] - r[i][0], r[i + 1][1] - r[i][1]);
    return d;
  }

  private walk(dt: number) {
    const r = this.route;
    const plan = this.plan;
    if (!r || !plan) return this.finish();
    const pace = plan.speed ?? WALK_SPEED * 0.82;
    const left = this.remaining();
    // Head for a point a little way along the route, so corners are taken in a smooth curve.
    const [ax, az] = this.lookAhead(0.22);
    const want = Math.atan2(ax - this.x, az - this.z);
    const off = angleDiff(want, this.yaw);
    this.yaw += off * (1 - Math.exp(-dt * 9));
    // Slow right down to turn round; ease in and out.
    const facing = Math.max(0.12, Math.cos(Math.min(Math.abs(off), Math.PI / 2)));
    const target = Math.min(pace * facing, Math.sqrt(2 * DECEL * left) + 0.04);
    this.speed = target > this.speed ? Math.min(target, this.speed + ACCEL * dt) : Math.max(target, this.speed - DECEL * 2 * dt);
    let step = this.speed * dt;
    this.distance += step;
    // Move along the route.
    while (step > 0 && this.seg < r.length - 1) {
      const [bx, bz] = r[this.seg + 1];
      const dx = bx - this.x;
      const dz = bz - this.z;
      const d = Math.hypot(dx, dz);
      if (d <= step) {
        this.x = bx;
        this.z = bz;
        step -= d;
        this.seg++;
      } else {
        this.x += (dx / d) * step;
        this.z += (dz / d) * step;
        step = 0;
      }
    }
    // Stuck guard: no progress for a while means something is wrong: plan again from here.
    const progress = this.distance;
    if (progress - this.lastProgress > 0.02) {
      this.lastProgress = progress;
      this.stuckTime = 0;
    } else if ((this.stuckTime += dt) > 1.5) {
      this.stats.replans++;
      if (!isWalkable(this.x, this.z)) {
        const p = nearestWalkable(this.x, this.z, 2);
        if (p) {
          this.stats.snaps++;
          this.x = p[0];
          this.z = p[1];
        }
      }
      return this.go(plan);
    }
    if (this.seg >= r.length - 1) {
      this.route = null;
      this.speed = 0;
      this.arrive();
    }
  }

  private lookAhead(dist: number): Point {
    const r = this.route!;
    let x = this.x;
    let z = this.z;
    let left = dist;
    for (let i = this.seg + 1; i < r.length; i++) {
      const d = Math.hypot(r[i][0] - x, r[i][1] - z);
      if (d >= left) return [x + ((r[i][0] - x) / d) * left, z + ((r[i][1] - z) / d) * left];
      left -= d;
      x = r[i][0];
      z = r[i][1];
    }
    return r[r.length - 1];
  }

  private arrive() {
    const plan = this.plan;
    if (!plan) return this.finish();
    this.speed = 0;
    let face = plan.face;
    if (plan.kind === 'visit' && this.viewerYaw) face = this.viewerYaw();
    if (face !== undefined && Math.abs(angleDiff(face, this.yaw)) > 0.04) {
      this.timer = face; // (the heading to turn to)
      this.mode = 'turn';
      this.action = { clip: 'idle' };
      if (this.reducedMotion) {
        this.yaw = face;
        this.startAct();
      }
      return;
    }
    this.startAct();
  }

  private turn(dt: number) {
    const target = this.timer;
    const d = angleDiff(target, this.yaw);
    const step = TURN_RATE * dt;
    if (Math.abs(d) <= step) {
      this.yaw = target;
      this.startAct();
    } else this.yaw += Math.sign(d) * step;
  }

  private startAct() {
    const plan = this.plan;
    if (!plan) return this.finish();
    if (plan.kind === 'move') {
      // The visitor's destination: look around for a moment, then wait a while before wandering off again.
      this.mode = 'act';
      this.dwellLeft = 2.6;
      this.action = { clip: 'lookAround' };
      this.lingerUntil = this.clock + LINGER[0] + this.rand() * (LINGER[1] - LINGER[0]);
      return;
    }
    if (plan.kind === 'visit') {
      // At the door: a wave towards the viewer, then wait there while the place is open.
      this.mode = 'act';
      this.waveLeft = this.reducedMotion ? 0 : 1.9;
      this.dwellLeft = 0;
      this.action = { clip: this.waveLeft > 0 ? 'wave' : 'idle' };
      return;
    }
    const act = plan.act ?? 'stroll';
    const dwell = plan.dwell ?? 4;
    const seat = plan.seat ?? (act === 'relax' || act === 'stargaze' ? this.groundSeat() : undefined);
    if (seat && (act === 'sit' || act === 'work' || act === 'relax' || act === 'stargaze')) {
      plan.seat = seat;
      this.dwellLeft = dwell;
      this.sitFrom = [this.x, this.z];
      this.sitFromY = this.y;
      this.timer = 0;
      this.mode = 'sitDown';
      this.action = this.seatedAction(act, seat);
      if (this.reducedMotion) this.sitDown(SIT_TIME);
      return;
    }
    this.mode = 'act';
    this.dwellLeft = dwell;
    const clips: Partial<Record<Act, ClipName>> = { observe: 'observe', lookUp: 'lookUp', stretch: 'stretch', visit: 'lookAround', stroll: 'lookAround' };
    this.action = { clip: clips[act] ?? 'idle' };
  }

  /** Sitting on the grass where the character stands. */
  private groundSeat(): Seat {
    return { id: 'ground', x: this.x, z: this.z, y: this.y, yaw: this.yaw, standX: this.x, standZ: this.z, low: true, drop: 0 };
  }

  private seatedAction(act: Act, seat: Seat): Action {
    const legs: Legs = seat.hang ? 'hang' : seat.id === 'ground' ? 'ground' : seat.low ? 'low' : 'bench';
    const clip: ClipName = act === 'work' ? 'work' : act === 'relax' ? 'relax' : act === 'stargaze' ? 'stargaze' : 'sit';
    return { clip, legs, drop: seat.drop };
  }

  private sitDown(dt: number) {
    const seat = this.plan?.seat;
    if (!seat) return this.finish();
    this.timer = Math.min(SIT_TIME, this.timer + dt);
    const k = this.timer / SIT_TIME;
    const e = k * k * (3 - 2 * k);
    this.x = this.sitFrom[0] + (seat.x - this.sitFrom[0]) * e;
    this.z = this.sitFrom[1] + (seat.z - this.sitFrom[1]) * e;
    this.y = this.sitFromY + (seat.y - seat.drop - this.sitFromY) * e;
    this.liftPlace = seat.placeId;
    if (k >= 1) this.mode = 'seated';
  }

  private seated(dt: number) {
    if (this.plan?.source === 'auto' && (this.dwellLeft -= dt) <= 0) this.beginStandUp();
  }

  private beginStandUp() {
    const seat = this.plan?.seat;
    this.mode = 'standUp';
    this.timer = 0;
    this.sitFrom = [this.x, this.z];
    this.sitFromY = this.y;
    this.action = { clip: 'idle' };
    if (!seat || this.reducedMotion) {
      if (seat) {
        this.x = seat.standX;
        this.z = seat.standZ;
      }
      this.timer = STAND_TIME;
      this.standUp(0);
    }
  }

  private standUp(dt: number) {
    const seat = this.plan?.seat;
    this.timer = Math.min(STAND_TIME, this.timer + dt);
    const k = this.timer / STAND_TIME;
    const e = k * k * (3 - 2 * k);
    if (seat) {
      this.x = this.sitFrom[0] + (seat.standX - this.sitFrom[0]) * e;
      this.z = this.sitFrom[1] + (seat.standZ - this.sitFrom[1]) * e;
      const ground = surfaceAt(this.x, this.z);
      this.y = this.sitFromY + (ground.y - this.sitFromY) * e;
      this.liftPlace = e > 0.5 ? ground.placeId : seat.placeId;
    }
    if (k >= 1) {
      this.mode = 'idle';
      this.settle();
      const next = this.pending;
      this.pending = null;
      this.finish(!!next);
      if (next) this.go(next);
    }
  }

  private acting(dt: number) {
    const plan = this.plan;
    if (!plan) return this.finish();
    if (plan.kind === 'visit') {
      if (this.waveLeft > 0 && (this.waveLeft -= dt) <= 0) this.action = { clip: 'idle' };
      // Stay at the door while the place is open; then a moment longer.
      if (this.visitOpen !== plan.placeId && this.waveLeft <= 0) this.finish();
      return;
    }
    if ((this.dwellLeft -= dt) <= 0) this.finish();
  }

  private finish(replaced = false) {
    const plan = this.plan;
    this.plan = null;
    this.route = null;
    this.speed = 0;
    if (this.mode !== 'standUp') this.mode = 'idle';
    this.action = { clip: 'idle' };
    // A short pause between the character's own activities.
    if (plan?.source === 'auto' && !replaced) this.lingerUntil = Math.max(this.lingerUntil, this.clock + 0.8 + this.rand() * 2.2);
    if (plan) this.brain?.done?.(plan);
  }

  private idle() {
    if (!this.autonomy || this.reducedMotion || !this.brain) return;
    if (this.visitOpen || this.clock < this.lingerUntil) return;
    const plan = this.brain.next({ x: this.x, z: this.z, clock: this.clock });
    if (plan) this.start(plan);
    else this.lingerUntil = this.clock + 2;
  }
}
