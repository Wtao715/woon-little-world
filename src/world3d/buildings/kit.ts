// Architectural helpers shared by the buildings: windows, glazing and placing details on a wall.

import { box, moved, type Part } from '../parts';
import type { MatKey } from '../materials';
import type { V3 } from '../layout';

type WindowOpts = {
  /** Warm light inside the room (false: a dark room). */
  lit?: boolean;
  /** Clear glass with nothing behind it, to see into a modelled interior. */
  see?: boolean;
  /** Vertical glazing bars. */
  mullions?: number;
  /** Horizontal glazing bars. */
  transoms?: number;
  frame?: MatKey;
};

/**
 * A window in a wall that faces +Z, centred on `pos` (pos.z = the wall surface).
 * Glass with a slim frame, and optionally a softly lit room behind it.
 */
export function windowZ(w: number, h: number, pos: V3, o: WindowOpts = {}): Part[] {
  const [x, y, z] = pos;
  const f = o.frame ?? 'frame';
  const t = 0.032;
  const parts: Part[] = [];
  // Windows are applied onto the wall face: lit room, then glass, then the frame, each a hair proud of the wall.
  if (!o.see) parts.push(box(o.lit === false ? 'frame' : 'window', [w - 0.02, h - 0.02, 0.008], [x, y, z + 0.006]));
  const gz = o.see ? z : z + 0.014;
  parts.push(box('glass', [w, h, 0.01], [x, y, gz]));
  const fz = gz + 0.012;
  parts.push(
    box(f, [w + t, t, 0.04], [x, y + h / 2, fz]),
    box(f, [w + t, t, 0.04], [x, y - h / 2, fz]),
    box(f, [t, h, 0.04], [x - w / 2, y, fz]),
    box(f, [t, h, 0.04], [x + w / 2, y, fz]),
  );
  const m = o.mullions ?? 0;
  for (let i = 1; i <= m; i++) parts.push(box(f, [t * 0.7, h, 0.03], [x - w / 2 + (w / (m + 1)) * i, y, fz]));
  const n = o.transoms ?? 0;
  for (let i = 1; i <= n; i++) parts.push(box(f, [w, t * 0.7, 0.03], [x, y - h / 2 + (h / (n + 1)) * i, fz]));
  return parts;
}

export type Side = 'front' | 'back' | 'left' | 'right';
const SIDE_YAW: Record<Side, number> = { front: 0, right: Math.PI / 2, back: Math.PI, left: -Math.PI / 2 };

/**
 * Place details designed for the front (+Z) wall onto another wall.
 * Design them as if on the front: x runs along the wall (from the viewer's left to right), z = wall distance.
 */
export const onSide = (side: Side, parts: Part[]): Part[] => (side === 'front' ? parts : moved(parts, [0, 0, 0], [0, SIDE_YAW[side], 0]));

/** Vertical timber slats over a wall facing +Z (cladding). */
export function slats(w: number, h: number, pos: V3, gap = 0.09, mat: MatKey = 'timberDark'): Part[] {
  const [x, y, z] = pos;
  const parts: Part[] = [box('timber', [w, h, 0.03], [x, y, z])];
  for (let s = -w / 2 + gap / 2; s < w / 2; s += gap) parts.push(box(mat, [0.018, h, 0.02], [x + s, y, z + 0.02]));
  return parts;
}
