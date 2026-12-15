// Poses and animation clips for the code-built character, as plain functions of time.
//
// A pose is a small list of joint angles (see J). Each clip writes a pose for a moment in time;
// the Animator blends from whatever pose is showing into the new clip, so every change is smooth.
// Angles: a joint turned by a negative X angle swings forward (legs, arms); a knee or a nodding head
// turns positive. The character faces +Z, so its left side is +X.

import { RUN_SPEED, WALK_SPEED, type Action, type ClipName, type Legs } from './rig';

/** Pose slots. */
export const J = {
  hipsY: 0,
  hipsZ: 1,
  hipsRX: 2,
  hipsRY: 3,
  hipsRZ: 4,
  spineRX: 5,
  spineRY: 6,
  spineRZ: 7,
  headRX: 8,
  headRY: 9,
  headRZ: 10,
  shLX: 11,
  shLY: 12,
  shLZ: 13,
  elL: 14,
  shRX: 15,
  shRY: 16,
  shRZ: 17,
  elR: 18,
  thLX: 19,
  thLY: 20,
  thLZ: 21,
  knL: 22,
  anL: 23,
  thRX: 24,
  thRY: 25,
  thRZ: 26,
  knR: 27,
  anR: 28,
  laptop: 29,
  blink: 30,
  elLZ: 31,
  elRZ: 32,
} as const;
export const POSE_SIZE = 33;

/** Body measurements the poses rely on (CodeAvatar builds the figure to match). */
export const BODY = {
  /** Height of the hips joint when standing. */
  hip: 0.24,
  /** Hip sockets sit this far below the hips joint. */
  socket: -0.01,
  thigh: 0.106,
  shin: 0.094,
  /** Ankle joint above the sole. */
  ankle: 0.03,
  /** From the hips joint down to the seat of the trousers. */
  seat: 0.04,
};
const LOWER_LEG = BODY.shin + BODY.ankle;

export const REST = (() => {
  const p = new Float32Array(POSE_SIZE);
  p[J.hipsY] = BODY.hip;
  p[J.shLZ] = 0.1;
  p[J.shRZ] = -0.1;
  p[J.elL] = -0.15;
  p[J.elR] = -0.15;
  return p;
})();

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const smooth = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};
/** Gentle, wandering value in about -1..1 (for glances and sways). */
const wander = (t: number, seed = 0) => 0.6 * Math.sin(t * 0.9 + seed) * Math.sin(t * 0.31 + 1.3 + seed) + 0.4 * Math.sin(t * 0.47 + 2.1 + seed * 1.7);

export type PoseCtx = {
  t: number;
  speed: number;
  distance: number;
  still: boolean;
};

type Clip = (o: Float32Array, c: PoseCtx, a: Action) => void;

/** Small, constant life on a standing pose: breathing, weight shift and the odd glance. */
function standing(o: Float32Array, c: PoseCtx, glance = 1) {
  o.set(REST);
  if (c.still) return;
  const t = c.t;
  const breathe = Math.sin(t * 1.7);
  o[J.spineRX] = 0.012 * breathe;
  o[J.hipsY] = BODY.hip - 0.0015 * (1 + breathe);
  o[J.hipsRZ] = 0.018 * Math.sin(t * 0.45);
  o[J.spineRZ] = -0.012 * Math.sin(t * 0.45);
  o[J.headRY] = 0.32 * glance * wander(t * 0.5, 0.7);
  o[J.headRX] = 0.03 * Math.sin(t * 0.8) + 0.04 * glance * wander(t * 0.4, 2.3);
  o[J.shLX] = 0.03 * breathe;
  o[J.shRX] = 0.03 * breathe;
}

const idle: Clip = (o, c) => standing(o, c);

const move: Clip = (o, c) => {
  standing(o, c, 0.15);
  const walk = clamp(c.speed / WALK_SPEED, 0, 1);
  const run = smooth(WALK_SPEED * 1.25, RUN_SPEED * 0.92, c.speed);
  if (walk <= 0) return;
  const stride = 0.46 + (0.76 - 0.46) * run;
  const ph = (c.distance / stride) * Math.PI * 2;
  const s = Math.sin(ph);
  const cs = Math.cos(ph);
  const legAmp = (0.5 + 0.3 * run) * walk;
  o[J.thLX] = -legAmp * s;
  o[J.thRX] = legAmp * s;
  const knee = 0.55 + 0.7 * run;
  o[J.knL] = (0.06 + knee * Math.pow(Math.max(0, cs), 1.4)) * walk + 0.15 * run;
  o[J.knR] = (0.06 + knee * Math.pow(Math.max(0, -cs), 1.4)) * walk + 0.15 * run;
  o[J.anL] = 0.18 * Math.max(0, s) * walk - 0.1 * Math.max(0, -s) * walk;
  o[J.anR] = 0.18 * Math.max(0, -s) * walk - 0.1 * Math.max(0, s) * walk;
  o[J.hipsY] = BODY.hip - (0.008 + 0.012 * run) * Math.abs(s) * walk + 0.01 * run * Math.abs(cs);
  o[J.hipsRZ] = 0.035 * s * walk;
  o[J.hipsRY] = -0.12 * s * walk;
  o[J.spineRY] = 0.16 * s * walk;
  o[J.spineRX] = (0.04 + 0.16 * run) * walk;
  o[J.headRX] = -o[J.spineRX] * 0.6;
  o[J.headRY] = -o[J.spineRY] * 0.7;
  const armAmp = (0.38 + 0.42 * run) * walk;
  o[J.shLX] = armAmp * s;
  o[J.shRX] = -armAmp * s;
  o[J.elL] = -(0.25 + 1.15 * run) - 0.2 * Math.max(0, -s) * walk;
  o[J.elR] = -(0.25 + 1.15 * run) - 0.2 * Math.max(0, s) * walk;
};

/**
 * Legs for sitting: thighs out over the seat, shins down to the ground when they reach it (angled
 * forward if the seat is low), dangling and gently swinging when they don't.
 */
function seatedLegs(o: Float32Array, c: PoseCtx, drop: number, legs: Legs, flatThighs: boolean) {
  o[J.hipsY] = drop + BODY.seat;
  o[J.thLZ] = 0.07;
  o[J.thRZ] = -0.07;
  if (legs === 'ground') {
    // Sitting on the grass: one leg out, the other knee drawn up a little.
    o[J.thLX] = -1.2;
    o[J.knL] = 0.75;
    o[J.anL] = -0.2;
    o[J.thRX] = -1.5;
    o[J.knR] = 0.16;
    o[J.anR] = -0.3;
    return;
  }
  const hipH = drop + BODY.seat + BODY.socket;
  let theta = 0.08; // thigh below horizontal
  if (legs !== 'hang') theta = flatThighs ? 0 : clamp(Math.asin(clamp((hipH - LOWER_LEG) / BODY.thigh, -1, 1)), -0.3, 0.45);
  const kneeY = legs === 'hang' ? Infinity : hipH - BODY.thigh * Math.sin(theta);
  const phi = kneeY >= LOWER_LEG ? 0 : Math.acos(clamp(kneeY / LOWER_LEG, 0, 1)); // shin forward of vertical
  const dangle = kneeY - LOWER_LEG > 0.03;
  const thigh = -(Math.PI / 2 - theta);
  const knee = Math.PI / 2 - theta - phi;
  const swing = dangle && !c.still ? 0.16 : 0;
  o[J.thLX] = thigh;
  o[J.thRX] = thigh;
  o[J.knL] = knee + swing * Math.sin(c.t * 2.1);
  o[J.knR] = knee + swing * Math.sin(c.t * 2.1 + 2.2);
  o[J.anL] = phi + (dangle ? 0.3 : 0);
  o[J.anR] = phi + (dangle ? 0.3 : 0);
}

const sit: Clip = (o, c, a) => {
  standing(o, c, 1.2);
  const legs = a.legs ?? 'bench';
  seatedLegs(o, c, a.drop ?? 0.2, legs, false);
  o[J.spineRX] += legs === 'hang' ? 0.04 : 0.09;
  if (legs === 'hang') {
    // Hands on the boards either side.
    o[J.shLX] = 0.12;
    o[J.shLZ] = 0.34;
    o[J.elL] = -0.08;
    o[J.shRX] = 0.12;
    o[J.shRZ] = -0.34;
    o[J.elR] = -0.08;
  } else if (legs === 'low') {
    // Forearms resting on the knees.
    o[J.shLX] = -0.62;
    o[J.shLZ] = 0.12;
    o[J.elL] = -0.78;
    o[J.shRX] = -0.62;
    o[J.shRZ] = -0.12;
    o[J.elR] = -0.78;
  } else {
    // Hands on the thighs.
    o[J.shLX] = -0.42;
    o[J.shLZ] = 0.16;
    o[J.elL] = -0.85;
    o[J.shRX] = -0.42;
    o[J.shRZ] = -0.16;
    o[J.elR] = -0.85;
  }
  o[J.hipsRZ] = 0;
};

const work: Clip = (o, c, a) => {
  standing(o, c, 0);
  seatedLegs(o, c, a.drop ?? 0.2, a.legs === 'ground' ? 'low' : a.legs ?? 'bench', true);
  o[J.laptop] = 1;
  // Typing, with an occasional pause to look up and think.
  const pause = c.still ? 0 : smooth(0.82, 0.97, Math.sin(c.t * 0.55 + 0.4));
  const type = c.still ? 0 : (1 - pause) * 0.07;
  o[J.spineRX] = 0.14 - 0.06 * pause;
  o[J.headRX] = 0.42 - 0.4 * pause;
  o[J.headRY] = pause * 0.25 * wander(c.t * 0.3, 1);
  o[J.shLX] = -0.5;
  o[J.shLZ] = 0.2;
  o[J.elL] = -1.0 + type * Math.sin(c.t * 9);
  o[J.shRX] = -0.5;
  o[J.shRZ] = -0.2;
  o[J.elR] = -1.0 + type * Math.sin(c.t * 9 + 1.9);
  o[J.elLZ] = -0.3;
  o[J.elRZ] = 0.3;
  o[J.hipsRZ] = 0;
};

function leanBack(o: Float32Array, c: PoseCtx, a: Action, lean: number) {
  standing(o, c, 0);
  seatedLegs(o, c, a.drop ?? 0, a.legs ?? 'ground', false);
  o[J.spineRX] = -lean;
  o[J.hipsRZ] = 0;
  // Arms behind, hands on the ground.
  o[J.shLX] = 0.62 + lean;
  o[J.shLZ] = 0.28;
  o[J.elL] = 0.02;
  o[J.shRX] = 0.62 + lean;
  o[J.shRZ] = -0.28;
  o[J.elR] = 0.02;
}

const relax: Clip = (o, c, a) => {
  leanBack(o, c, a, 0.36);
  if (a.legs === 'hang' || a.legs === 'bench' || a.legs === 'low') sit(o, c, a);
  o[J.headRX] = 0.18 + (c.still ? 0 : 0.06 * wander(c.t * 0.3, 4));
  o[J.headRY] = c.still ? 0 : 0.35 * wander(c.t * 0.22, 1.5);
};

const stargaze: Clip = (o, c, a) => {
  if (a.legs === 'hang' || a.legs === 'bench' || a.legs === 'low') {
    sit(o, c, a);
    o[J.spineRX] = -0.12;
    o[J.headRX] = -0.75;
  } else {
    leanBack(o, c, a, 0.52);
    o[J.headRX] = -0.42;
  }
  o[J.headRY] = c.still ? 0 : 0.28 * Math.sin(c.t * 0.13);
  o[J.headRZ] = c.still ? 0 : 0.06 * Math.sin(c.t * 0.21);
};

const observe: Clip = (o, c) => {
  standing(o, c, 0);
  // Hands on hips, slowly taking in the view.
  o[J.shLZ] = 0.6;
  o[J.shLX] = 0.15;
  o[J.elLZ] = -1.33;
  o[J.elL] = -0.25;
  o[J.shRZ] = -0.6;
  o[J.shRX] = 0.15;
  o[J.elRZ] = 1.33;
  o[J.elR] = -0.25;
  o[J.headRX] = -0.06;
  o[J.headRY] = c.still ? 0 : 0.5 * Math.sin(c.t * 0.45);
  o[J.spineRY] = c.still ? 0 : 0.12 * Math.sin(c.t * 0.45);
};

const lookUp: Clip = (o, c) => {
  standing(o, c, 0);
  // Hands in pockets, head tipped back to look up into the branches.
  o[J.shLX] = 0.12;
  o[J.shLZ] = 0.2;
  o[J.elL] = -0.55;
  o[J.shRX] = 0.12;
  o[J.shRZ] = -0.2;
  o[J.elR] = -0.55;
  o[J.spineRX] = -0.1;
  o[J.headRX] = -0.62 + (c.still ? 0 : 0.08 * Math.sin(c.t * 0.6));
  o[J.headRY] = c.still ? 0 : 0.35 * Math.sin(c.t * 0.35);
};

const stretch: Clip = (o, c) => {
  standing(o, c, 0);
  const s = c.still ? 0 : Math.sin(c.t * 1.2);
  // Arms up and a little apart, in a V (so the hands pass clear of the head, the ears and the hair).
  o[J.shLX] = -2.95;
  o[J.shLZ] = 0.48;
  o[J.elL] = -0.12;
  o[J.shRX] = -2.95;
  o[J.shRZ] = -0.48;
  o[J.elR] = -0.12;
  o[J.spineRZ] = 0.2 * s;
  o[J.hipsRZ] = -0.06 * s;
  o[J.spineRX] = -0.08;
  o[J.headRX] = -0.25;
  o[J.headRZ] = 0.12 * s;
  const toes = c.still ? 0 : 0.5 + 0.5 * Math.sin(c.t * 2.4);
  o[J.hipsY] = BODY.hip + 0.012 * toes;
  o[J.anL] = 0.3 * toes;
  o[J.anR] = 0.3 * toes;
};

const wave: Clip = (o, c) => {
  standing(o, c, 0);
  // Right arm up and out, forearm swinging side to side.
  o[J.shRZ] = -2.45;
  o[J.shRX] = -0.25;
  o[J.elR] = -0.25;
  o[J.elRZ] = c.still ? -0.3 : -0.3 + 0.45 * Math.sin(c.t * 8.5);
  o[J.headRZ] = -0.08;
  o[J.spineRZ] = 0.05;
};

const lookAround: Clip = (o, c) => {
  standing(o, c, 0);
  if (c.still) return;
  // Look one way, pause, look the other.
  const k = Math.sin(c.t * 0.85);
  const look = Math.sign(k) * Math.pow(Math.abs(k), 0.5);
  o[J.headRY] = 0.75 * look;
  o[J.spineRY] = 0.18 * look;
  o[J.headRX] = -0.05;
};

const CLIPS: Record<ClipName, Clip> = { idle, move, sit, work, relax, stargaze, observe, lookUp, stretch, wave, lookAround };

/** Plays clips and blends between them. */
export class Animator {
  readonly pose = new Float32Array(POSE_SIZE);
  private from = new Float32Array(POSE_SIZE);
  private target = new Float32Array(POSE_SIZE);
  private action: Action = { clip: 'idle' };
  private t = 0;
  private sinceChange = 99;
  private blendTime = 0.3;
  private clock = 0;
  still = false;

  constructor() {
    this.pose.set(REST);
  }

  play(action: Action, blend = 0.3) {
    const same = action.clip === this.action.clip && action.legs === this.action.legs && action.drop === this.action.drop;
    if (same) return;
    this.from.set(this.pose);
    this.action = action;
    this.sinceChange = 0;
    this.blendTime = this.still ? 0 : blend;
    this.t = 0;
  }

  get clip() {
    return this.action.clip;
  }

  update(dt: number, speed: number, distance: number) {
    this.t += dt;
    this.clock += dt;
    this.sinceChange += dt;
    const ctx: PoseCtx = { t: this.still ? 0 : this.t + 3.7, speed, distance, still: this.still };
    CLIPS[this.action.clip](this.target, ctx, this.action);
    // Blink every few seconds (now and then twice).
    if (!this.still) {
      const b = this.clock % 4.3;
      const twice = Math.floor(this.clock / 4.3) % 3 === 1;
      this.target[J.blink] = b < 0.12 || (twice && b > 0.24 && b < 0.36) ? 1 : 0;
    }
    const w = this.blendTime > 0 ? smooth(0, this.blendTime, this.sinceChange) : 1;
    if (w >= 1) this.pose.set(this.target);
    else for (let i = 0; i < POSE_SIZE; i++) this.pose[i] = this.from[i] + (this.target[i] - this.from[i]) * w;
    // Blinks snap rather than fade.
    this.pose[J.blink] = this.target[J.blink];
  }
}
