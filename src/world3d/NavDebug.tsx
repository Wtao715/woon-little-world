// Development only (?navdebug): draws the character's walk grid over the island: blocked cells in red,
// the footpath cells it prefers in cream, the places it may walk to as small pins (coloured by kind),
// and its current route as a line. Never part of a production build.

import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BoxGeometry, BufferAttribute, BufferGeometry, Color, InstancedMesh, Line, LineBasicMaterial, Matrix4, MeshBasicMaterial, PlaneGeometry } from 'three';
import type { CharacterController } from '../character/controller';
import { surfaceAt } from '../character/footprints';
import { getNav } from '../character/nav';
import { getPois } from '../character/places';

const KIND: Record<string, string> = {
  door: '#2848ff',
  bench: '#ff8a00',
  seat: '#ff8a00',
  step: '#ffb000',
  work: '#00c8c8',
  tree: '#18a018',
  orchard: '#70c000',
  garden: '#ff40c0',
  lake: '#00a0ff',
  jetty: '#0060a0',
  bridge: '#a00000',
  view: '#ffffff',
  lighthouse: '#ff00ff',
  meadow: '#ffff00',
};

export default function NavDebug({ controller }: { controller: CharacterController }) {
  const cells = useRef<InstancedMesh>(null);
  const pins = useRef<InstancedMesh>(null);
  const { list, pois } = useMemo(() => {
    const g = getNav();
    const out: { x: number; z: number; c: string }[] = [];
    for (let gz = 0; gz < g.n; gz++) {
      for (let gx = 0; gx < g.n; gx++) {
        const i = gz * g.n + gx;
        const x = g.origin + (gx + 0.5) * g.cell;
        const z = g.origin + (gz + 0.5) * g.cell;
        if (Math.hypot(x, z) > 11.6) continue;
        if (!g.walk[i] || g.comp[i] !== g.main) out.push({ x, z, c: g.walk[i] ? '#ff9a3c' : '#ff3030' });
        else if (g.cost[i] < 0.7) out.push({ x, z, c: '#fff2c8' });
      }
    }
    return { list: out, pois: getPois() };
  }, []);
  const cellGeo = useMemo(() => new PlaneGeometry(0.13, 0.13).rotateX(-Math.PI / 2), []);
  const cellMat = useMemo(() => new MeshBasicMaterial({ transparent: true, opacity: 0.45, depthWrite: false }), []);
  const pinGeo = useMemo(() => new BoxGeometry(0.08, 0.5, 0.08).translate(0, 0.25, 0), []);
  const pinMat = useMemo(() => new MeshBasicMaterial(), []);
  const line = useMemo(() => {
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(new Float32Array(3 * 400), 3));
    return new Line(geo, new LineBasicMaterial({ color: '#ff1060', depthTest: false }));
  }, []);

  useLayoutEffect(() => {
    const m = new Matrix4();
    const c = new Color();
    const cm = cells.current;
    if (cm) {
      list.forEach((it, i) => {
        cm.setMatrixAt(i, m.makeTranslation(it.x, surfaceAt(it.x, it.z).y + 0.03, it.z));
        cm.setColorAt(i, c.set(it.c));
      });
      cm.instanceMatrix.needsUpdate = true;
      if (cm.instanceColor) cm.instanceColor.needsUpdate = true;
    }
    const pm = pins.current;
    if (pm) {
      pois.forEach((p, i) => {
        pm.setMatrixAt(i, m.makeTranslation(p.x, surfaceAt(p.x, p.z).y, p.z));
        pm.setColorAt(i, c.set(KIND[p.kind] ?? '#000'));
      });
      pm.instanceMatrix.needsUpdate = true;
      if (pm.instanceColor) pm.instanceColor.needsUpdate = true;
    }
  }, [list, pois]);

  useFrame(() => {
    const r = controller.route;
    const pos = line.geometry.attributes.position as BufferAttribute;
    const n = r ? Math.min(r.length, 400) : 0;
    for (let i = 0; i < n; i++) pos.setXYZ(i, r![i][0], surfaceAt(r![i][0], r![i][1]).y + 0.06, r![i][1]);
    pos.needsUpdate = true;
    line.geometry.setDrawRange(0, n);
    line.visible = n > 1;
  });

  return (
    <>
      <instancedMesh ref={cells} args={[cellGeo, cellMat, list.length]} raycast={() => undefined} />
      <instancedMesh ref={pins} args={[pinGeo, pinMat, pois.length]} raycast={() => undefined} />
      <primitive object={line} />
    </>
  );
}
