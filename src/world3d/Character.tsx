// The living character on the 3D island.
//
// The controller (src/character/controller.ts) decides what the character does; this component only
// shows it: each frame it advances the controller, places the figure where the controller says and
// lets the figure animate. Nothing here re-renders React per frame. A short-lived ring marks where the
// visitor sent the character.

import { Suspense, lazy, useEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Group, Mesh, MeshBasicMaterial, Raycaster, RingGeometry, Vector3, type Object3D } from 'three';
import type { LocationId } from '../data/locations';
import { getEnvironmentState } from '../env/store';
import { CharacterBrain } from '../character/brain';
import { CharacterController } from '../character/controller';
import { getWorldShape, surfaceAt } from '../character/footprints';
import { getNav, prepareNav, routeLength } from '../character/nav';
import { getPois, type Act } from '../character/places';
import { CodeAvatar } from './avatar/CodeAvatar';
import type { Action } from './avatar/rig';
import { placeLift } from './PlaceAnchor';

export type CharacterApi = {
  /** The visitor clicked or tapped open ground at (x, z). */
  moveTo: (x: number, z: number) => void;
};

type Props = {
  active: LocationId | null;
  reducedMotion: boolean;
  apiRef: RefObject<CharacterApi | null>;
};

// Development only: ?navdebug draws the walk grid, the places and the current route over the island.
const NavDebug = import.meta.env.DEV ? lazy(() => import('./NavDebug')) : null;
const navDebug = import.meta.env.DEV && new URLSearchParams(window.location.search).has('navdebug');

declare global {
  interface Window {
    /** Development-only hooks for automated tests. */
    __wlwChar?: {
      state: () => Record<string, unknown>;
      moveTo: (x: number, z: number) => [number, number] | null;
      visit: (id: LocationId) => void;
      endVisit: () => void;
      place: (x: number, z: number, yaw?: number) => void;
      route: () => [number, number][] | null;
      /** Run the character's clock faster (1 = normal). */
      timeScale: (k: number) => void;
      setAutonomy: (on: boolean) => void;
      /** Where the character's chest is on screen (page pixels). */
      screen: () => { x: number; y: number; visible: boolean } | null;
      /** Where an island point is on screen (page pixels). */
      project: (x: number, y: number, z: number) => { x: number; y: number };
      /** What hides the character from the camera, if anything (for framing screenshots). */
      occluded: () => string | null;
      /** Start one of the character's own activities at a place now (as if it had chosen it). */
      perform: (poiId: string, act: string) => boolean;
      nav: () => { buildMs: number; walkable: number; cells: number } | null;
      pois: () => { id: string; kind: string; x: number; z: number; acts: string[] }[];
      log: () => [string, string, string][];
      stats: () => Record<string, number>;
      vertexCount: () => number;
      /** Show this animation regardless of what the character is doing (null: back to normal). */
      force: (action: Action | null) => void;
    };
  }
}

const MARKER_TIME = 0.9;

export function Character({ active, reducedMotion, apiRef }: Props) {
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const rig = useMemo(() => new CodeAvatar(), []);
  const root = useRef<Group>(null);
  const marker = useRef<Mesh>(null);
  const markerMat = useMemo(
    () =>
      new MeshBasicMaterial({
        color: '#fff4dc',
        transparent: true,
        opacity: 0,
        depthWrite: false,
        // (One-sided: it lies flat, facing up, and the camera never goes below the ground. A see-through
        // double-sided material would be drawn in two passes, which needs an extra shader program.)
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
      }),
    [],
  );
  const markerGeo = useMemo(() => new RingGeometry(0.1, 0.15, 40).rotateX(-Math.PI / 2), []);
  const scale = useRef(1);
  const shownY = useRef<number | null>(null);
  const markerAge = useRef(99);
  const markerId = useRef(0);
  const forced = useRef<Action | null>(null);

  // The controller lives as long as the island: it starts at My Home's door (or at the door of the
  // place a link opened), facing out towards the path.
  const controller = useMemo(() => {
    const home = getWorldShape().places.home.door;
    const c = new CharacterController(home.x, home.z, home.yaw + Math.PI);
    c.autonomy = false; // until the walk grid is ready (built in idle moments, below)
    return c;
  }, []);
  const handled = useRef<LocationId | null | undefined>(undefined);
  const brainRef = useRef<CharacterBrain | null>(null);

  useEffect(() => {
    controller.viewerYaw = () => Math.atan2(camera.position.x - controller.x, camera.position.z - controller.z);
  }, [camera, controller]);

  // Build the walk grid and the places a little at a time once the island is showing, then let the
  // character start its day after a few seconds at home.
  useEffect(() => {
    let live = true;
    const t = window.setTimeout(() => {
      prepareNav().then(() => {
        if (!live) return;
        const brain = new CharacterBrain(() => getEnvironmentState().period);
        brainRef.current = brain;
        const idle = (cb: () => void) => (typeof requestIdleCallback === 'function' ? requestIdleCallback(cb, { timeout: 500 }) : window.setTimeout(cb, 50));
        idle(() => {
          if (!live) return;
          getPois();
          controller.setBrain(brain);
          controller.autonomy = true;
        });
      });
    }, 600);
    return () => {
      live = false;
      window.clearTimeout(t);
    };
  }, [controller]);

  useEffect(() => {
    controller.reducedMotion = reducedMotion;
    rig.setStill(reducedMotion);
  }, [controller, rig, reducedMotion]);

  // Opening a place (a click, a label, the menu or a link) sends the character to its door.
  useEffect(() => {
    if (handled.current === undefined) {
      // First time: a link straight to a place puts the character at its door, without the walk.
      handled.current = active;
      if (active) controller.placeAtDoor(active);
      return;
    }
    if (handled.current === active) return;
    handled.current = active;
    if (active) controller.visit(active);
    else controller.endVisit();
  }, [active, controller]);

  useEffect(() => {
    apiRef.current = {
      moveTo: (x, z) => {
        controller.moveTo(x, z);
      },
    };
    return () => {
      apiRef.current = null;
    };
  }, [apiRef, controller]);

  useEffect(
    () => () => {
      rig.dispose();
      markerMat.dispose();
      markerGeo.dispose();
    },
    [rig, markerMat, markerGeo],
  );

  // Test hooks (development builds only).
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const v = new Vector3();
    window.__wlwChar = {
      state: () => ({
        x: controller.x,
        y: controller.y,
        z: controller.z,
        yaw: controller.yaw,
        mode: controller.mode,
        clip: controller.action.clip,
        legs: controller.action.legs,
        speed: controller.speed,
        plan: controller.plan ? { ...controller.plan, seat: controller.plan.seat?.id } : null,
        visiting: controller.visiting,
        lingering: controller.lingering,
        autonomy: controller.autonomy,
        reducedMotion: controller.reducedMotion,
        marker: controller.marker,
        clock: controller.clock,
        lift: controller.liftPlace ? placeLift[controller.liftPlace] ?? 0 : 0,
        rootY: root.current?.position.y ?? null,
      }),
      moveTo: (x, z) => controller.moveTo(x, z),
      visit: (id) => controller.visit(id),
      endVisit: () => controller.endVisit(),
      place: (x, z, yaw) => controller.place(x, z, yaw ?? controller.yaw),
      route: () => (controller.route ? controller.route.map((p) => [p[0], p[1]] as [number, number]) : null),
      timeScale: (k) => {
        scale.current = k;
      },
      setAutonomy: (on) => {
        controller.autonomy = on;
      },
      screen: () => {
        v.set(controller.x, controller.y + 0.35, controller.z).project(camera);
        const r = gl.domElement.getBoundingClientRect();
        return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height, visible: Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1 && v.z < 1 };
      },
      project: (x, y, z) => {
        v.set(x, y, z).project(camera);
        const r = gl.domElement.getBoundingClientRect();
        return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
      },
      occluded: () => {
        const to = new Vector3(controller.x, controller.y + 0.4, controller.z);
        const from = camera.getWorldPosition(new Vector3());
        const dir = to.clone().sub(from);
        const far = dir.length() - 0.25;
        const shown = (o: Object3D | null): boolean => !o || (o.visible && shown(o.parent));
        const hit = new Raycaster(from, dir.normalize(), 0, far)
          .intersectObjects(scene.children, true)
          .find((h) => shown(h.object) && (h.object as Mesh).material && ((h.object as Mesh).material as MeshBasicMaterial).visible !== false && ((h.object as Mesh).material as MeshBasicMaterial).colorWrite !== false);
        return hit ? hit.object.name || hit.object.type : null;
      },
      perform: (poiId, act) => {
        const poi = getPois().find((p) => p.id === poiId);
        const brain = brainRef.current;
        if (!poi || !brain || !poi.acts.includes(act as Act)) return false;
        controller.perform(brain.planFor(poi, act as Act, controller));
        return true;
      },
      nav: () => {
        const g = getNav();
        let walkable = 0;
        for (let i = 0; i < g.walk.length; i++) if (g.walk[i] && g.comp[i] === g.main) walkable++;
        return { buildMs: g.buildMs, walkable, cells: g.walk.length };
      },
      pois: () => getPois().map((p) => ({ id: p.id, kind: p.kind, x: p.x, z: p.z, acts: p.acts })),
      log: () => brainRef.current?.log.map(([id, act, period]) => [id, act, period] as [string, string, string]) ?? [],
      stats: () => ({ ...controller.stats, routeLength: controller.route ? routeLength(controller.route) : 0 }),
      vertexCount: () => rig.vertexCount,
      force: (action) => {
        forced.current = action;
      },
    };
    return () => {
      delete window.__wlwChar;
    };
  }, [controller, camera, gl, rig, scene]);

  useFrame((_, frameDt) => {
    const c = controller;
    // Long gaps (a hidden tab, a paused phone sheet) resume where they left off instead of jumping.
    let left = Math.min(frameDt, 0.1) * scale.current;
    while (left > 1e-6) {
      const dt = Math.min(left, 0.1);
      c.tick(dt);
      left -= dt;
    }
    const dt = Math.min(frameDt, 0.1) * scale.current;
    rig.play(forced.current ?? c.action, c.mode === 'sitDown' ? 0.75 : c.mode === 'standUp' ? 0.6 : 0.28);
    rig.update(dt, { speed: c.speed, distance: c.distance });

    // Stand on the ground; step up onto plinths smoothly; rise with a building while it is hovered.
    const g = root.current;
    if (g) {
      const lift = c.liftPlace ? (placeLift[c.liftPlace] ?? 0) : 0;
      const target = c.y + lift;
      const prev = shownY.current;
      const y = prev === null || Math.abs(target - prev) < 0.012 || Math.abs(target - prev) > 0.5 || reducedMotion ? target : prev + (target - prev) * (1 - Math.exp(-dt * 22));
      shownY.current = y;
      g.position.set(c.x, y, c.z);
      g.rotation.y = c.yaw;
    }

    // The destination marker: a ring that opens out and fades.
    const m = marker.current;
    if (m) {
      if (c.marker && c.marker.id !== markerId.current) {
        markerId.current = c.marker.id;
        markerAge.current = 0;
        const s = surfaceAt(c.marker.x, c.marker.z);
        m.position.set(c.marker.x, s.y + (s.placeId ? (placeLift[s.placeId] ?? 0) : 0) + 0.015, c.marker.z);
      }
      markerAge.current += Math.min(frameDt, 0.1);
      const k = markerAge.current / MARKER_TIME;
      m.visible = k < 1;
      if (m.visible) {
        markerMat.opacity = reducedMotion ? 0.8 : 0.9 * (1 - k * k);
        m.scale.setScalar(reducedMotion ? 1 : 0.7 + 0.6 * Math.sqrt(k));
      }
    }
  });

  return (
    <>
      <group ref={root}>
        <primitive object={rig.object} />
      </group>
      <mesh ref={marker} geometry={markerGeo} material={markerMat} visible={false} renderOrder={2} raycast={() => undefined} />
      {NavDebug && navDebug && (
        <Suspense fallback={null}>
          <NavDebug controller={controller} />
        </Suspense>
      )}
    </>
  );
}
