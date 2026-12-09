// Organic shapes: soft, slightly lumpy blobs for foliage, rocks and clouds.

import { BufferGeometry, IcosahedronGeometry } from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * A sphere with gentle bumps. `amount` is the bump size as a fraction of the radius.
 * The bumps depend only on position and `seed`, so the result is the same every time.
 */
export function lumpy(radius: number, detail: number, seed: number, amount = 0.12): BufferGeometry {
  const base = new IcosahedronGeometry(1, detail);
  base.deleteAttribute('normal');
  base.deleteAttribute('uv');
  const geo = mergeVertices(base);
  base.dispose();
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n =
      Math.sin(x * 3.1 + seed) * Math.sin(y * 2.7 + seed * 1.7) * Math.sin(z * 3.3 + seed * 0.6) +
      0.5 * Math.sin(x * 6.3 - seed * 2.1 + y * 5.1) * Math.cos(z * 5.7 + seed);
    const k = radius * (1 + amount * n);
    pos.setXYZ(i, x * k, y * k, z * k);
  }
  geo.computeVertexNormals();
  return geo;
}
