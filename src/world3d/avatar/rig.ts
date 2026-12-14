// The character's body sits behind one small interface, so the code-built figure can later be swapped
// for a rigged model (a GLB with its own animation clips) without touching navigation or behaviour.
// Movement and behaviour code only ever say which action to show and how fast the character moves.

import type { Object3D } from 'three';

export type ClipName = 'idle' | 'move' | 'sit' | 'work' | 'relax' | 'stargaze' | 'observe' | 'lookUp' | 'stretch' | 'wave' | 'lookAround';

/** How the legs go when seated: on a bench, on a low step, on the ground, or hanging over an edge. */
export type Legs = 'bench' | 'low' | 'ground' | 'hang';

export type Action = {
  clip: ClipName;
  /** Seated clips: how far the seat is above where the feet rest. */
  drop?: number;
  legs?: Legs;
};

export type Motion = {
  /** Ground speed, in units per second. */
  speed: number;
  /** Distance walked so far (drives the stride, so feet never slide). */
  distance: number;
};

export interface CharacterRig {
  /** Add this to the scene; place and turn it where the character stands. */
  readonly object: Object3D;
  /** Switch to an action, blending into it over `blend` seconds. */
  play(action: Action, blend?: number): void;
  /** Advance the animation by `dt` seconds. */
  update(dt: number, motion: Motion): void;
  /** Hold still poses (reduced motion): no breathing, blinking or glances. */
  setStill(still: boolean): void;
  dispose(): void;
}

/** Walking and running speeds the animation is tuned for (units per second). */
export const WALK_SPEED = 0.55;
export const RUN_SPEED = 1.2;
