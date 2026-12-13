// One shared palette of materials for the whole island.
// Reusing the same few materials keeps the look consistent and the GPU work low.

import { MeshStandardMaterial, type MeshStandardMaterialParameters } from 'three';

const std = (color: string, roughness = 0.85, metalness = 0, extra: MeshStandardMaterialParameters = {}) =>
  new MeshStandardMaterial({ color, roughness, metalness, ...extra });

export const MAT = {
  /** warm white render */
  wall: std('#f1ebdf', 0.9),
  /** brighter white for trims, canopies and parapets */
  wallPure: std('#faf7f0', 0.85),
  concrete: std('#d5d0c6', 0.95),
  stone: std('#e3d9c7', 0.95),
  stoneDark: std('#c2b6a1', 0.95),
  timber: std('#b8895d', 0.78),
  timberDark: std('#87664a', 0.85),
  roof: std('#7090b5', 0.72),
  roofDark: std('#506f97', 0.7),
  frame: std('#3f4858', 0.5, 0.35),
  metal: std('#b9c2cc', 0.35, 0.7),
  dome: std('#eef2f5', 0.32, 0.25),
  glass: std('#a9c5e0', 0.05, 0.1, { transparent: true, opacity: 0.4, envMapIntensity: 1.6, depthWrite: false }),
  /** small light sources: path lamps, the porch light, the jetty lantern (brighter at night) */
  glow: std('#fff3dc', 0.6, 0, { emissive: '#ffcf8f', emissiveIntensity: 0.8 }),
  /** lit rooms behind windows (and the Security Lab's lit band): same settings as glow, so the same
   *  shader; warmer and brighter at night (see Lighting.tsx) */
  window: std('#fff3dc', 0.6, 0, { emissive: '#ffcf8f', emissiveIntensity: 0.8 }),
  blue: std('#4a7fc1', 0.6),
  teal: std('#5fa3a0', 0.6),
  gold: std('#e3b469', 0.55),
  sage: std('#7fa77a', 0.75),
  leaf: std('#93b487', 0.9),
  leafDark: std('#7a9d6e', 0.9),
  bark: std('#866f59', 0.95),
  soil: std('#7b6853', 1),
  solar: std('#3e5574', 0.3, 0.5),
  paper: std('#fffdf8', 0.8),
} as const;

export type MatKey = keyof typeof MAT;

/** Materials that should never cast shadows (glass, light sources). */
export const NO_CAST: ReadonlySet<MatKey> = new Set<MatKey>(['glass', 'glow', 'window']);
