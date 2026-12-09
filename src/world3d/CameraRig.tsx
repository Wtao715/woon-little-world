// The camera: orbit round the island, zoom within limits, and fly to a building when it opens.
//
// Built on Drei's <CameraControls> (the camera-controls library), which supplies smooth, damped motion.

import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { CameraControls, CameraControlsImpl } from '@react-three/drei';
import { PerspectiveCamera, Raycaster, Spherical, Vector2, Vector3, type Object3D } from 'three';
import type { LocationId } from '../data/locations';
import { spotById } from './layout';
import { DEG, clamp, nearestAngle } from './math';
import { heightAt } from './terrain';

const { ACTION } = CameraControlsImpl;

/** Things the rest of the page can ask the camera to do. */
export type CameraApi = {
  rotate: (radians: number) => void;
  tilt: (radians: number) => void;
  zoom: (factor: number) => void;
  reset: () => void;
  faceTo: (id: LocationId) => void;
  stopIdle: () => void;
  /** Screen position (CSS px, relative to the canvas) of a place's clickable centre. Used by tests. */
  screenPos: (id: LocationId) => { x: number; y: number } | null;
  /** What a click at this screen point would land on: a place, the ground, or nothing (sky). Used by tests. */
  pick: (x: number, y: number) => LocationId | 'ground' | null;
  view: () => { azimuth: number; polar: number; distance: number };
  /** Jump straight to a view (used by tests and screenshots). */
  setView: (azimuth: number, polar: number, distance: number) => void;
};

const LOOK_AT = new Vector3(0, -0.9, 0);
const START_AZIMUTH = 22 * DEG;
const MIN_POLAR = 0.42; // ~24° from overhead
const MAX_POLAR = 1.32; // ~15° above the horizon: never underneath, never upside down
const IDLE_SPEED = 0.045; // rad/s ≈ 2.6°/s, about 2½ minutes per turn

/** How far back the camera stands, and with what lens, so the whole island fits this screen shape. */
export function overviewFor(aspect: number) {
  const fov = aspect < 0.8 ? 44 : aspect < 1.2 ? 38 : 32;
  const vHalf = Math.tan((fov * DEG) / 2);
  const hHalf = vHalf * aspect;
  // In portrait we let the far left and right edges crop a little (visitors can turn the island),
  // but keep every building on screen.
  const forWidth = (aspect < 1 ? 9.4 : 13.2) / hHalf;
  const forHeight = 10.6 / vHalf;
  const polar = aspect < 0.8 ? 1.0 : 1.07;
  return { fov, dist: Math.max(forWidth, forHeight) + 1.5, polar };
}

type Props = {
  active: LocationId | null;
  isDesktop: boolean;
  panelWidth: number;
  reducedMotion: boolean;
  apiRef: RefObject<CameraApi | null>;
  /**
   * The element that listens for drags and pinches. It wraps both the canvas and the name labels,
   * so a drag that starts on a label still turns the island (instead of scrolling the page).
   */
  domElement: HTMLElement | null;
};

export function CameraRig({ active, isDesktop, panelWidth, reducedMotion, apiRef, domElement }: Props) {
  const ref = useRef<CameraControlsImpl>(null);
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const size = useThree((s) => s.size);
  const scene = useThree((s) => s.scene);
  const invalidate = useThree((s) => s.invalidate);
  const aspect = size.width / Math.max(1, size.height);
  const overview = useMemo(() => overviewFor(aspect), [aspect]);
  const idle = useRef(!reducedMotion && active === null);
  const prevActive = useRef<LocationId | null | undefined>(undefined);
  const animate = !reducedMotion;

  // Lens and limits follow the screen shape.
  useEffect(() => {
    if (camera.fov !== overview.fov) {
      camera.fov = overview.fov;
      camera.updateProjectionMatrix();
    }
    const c = ref.current;
    if (!c) return;
    c.minPolarAngle = MIN_POLAR;
    c.maxPolarAngle = MAX_POLAR;
    c.minDistance = 5.5;
    c.maxDistance = overview.dist * 1.3;
    c.smoothTime = 0.38;
    c.draggingSmoothTime = 0.14;
    c.azimuthRotateSpeed = 0.85;
    c.polarRotateSpeed = 0.6;
    c.dollySpeed = 0.7;
    c.dollyToCursor = false;
    c.restThreshold = 0.002;
    c.mouseButtons.left = ACTION.ROTATE;
    c.mouseButtons.right = ACTION.ROTATE;
    c.mouseButtons.middle = ACTION.DOLLY;
    c.mouseButtons.wheel = ACTION.DOLLY;
    c.touches.one = ACTION.TOUCH_ROTATE;
    c.touches.two = ACTION.TOUCH_DOLLY;
    c.touches.three = ACTION.NONE;
    invalidate();
  }, [camera, overview, invalidate]);

  // Where the camera should be for the current place (or the whole island).
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const changed = prevActive.current !== undefined && prevActive.current !== active;
    const first = prevActive.current === undefined;
    prevActive.current = active;
    const smooth = animate && changed;

    if (active) {
      idle.current = false;
      const s = spotById[active];
      const dist = s.view.dist * (isDesktop ? 1 : 1.3);
      const tx = s.x;
      const ty = heightAt(s.x, s.z) + s.view.lookY;
      const tz = s.z;
      // Shift the view so the building sits in the part of the screen the panel leaves free.
      const unitsPerPx = (2 * dist * Math.tan((camera.fov * DEG) / 2)) / Math.max(1, size.height);
      let fx = 0;
      let fy = 0;
      if (isDesktop) fx = ((panelWidth + 12) / 2) * unitsPerPx;
      else {
        // The bottom sheet is min(86dvh, 860px) tall (see panel.css): aim for the strip above it.
        const sheet = Math.min(size.height * 0.86, 860);
        const stripCentre = Math.max(70, (size.height - sheet) / 2 + 30);
        // camera-controls flips y for focal offsets: a positive value lifts the target up the screen.
        fy = (size.height / 2 - stripCentre) * unitsPerPx;
      }
      void c.moveTo(tx, ty, tz, smooth);
      void c.rotateTo(nearestAngle(c.azimuthAngle, s.facing), s.view.polar, smooth);
      void c.dollyTo(dist, smooth);
      void c.setFocalOffset(fx, fy, 0, smooth);
    } else if (first) {
      void c.moveTo(LOOK_AT.x, LOOK_AT.y, LOOK_AT.z, false);
      void c.rotateTo(START_AZIMUTH, overview.polar, false);
      void c.dollyTo(overview.dist, false);
      void c.setFocalOffset(0, 0, 0, false);
    } else if (changed) {
      // Back to the island: zoom out, keeping the direction the visitor was looking.
      void c.moveTo(LOOK_AT.x, LOOK_AT.y, LOOK_AT.z, smooth);
      void c.rotatePolarTo(overview.polar, smooth);
      void c.dollyTo(overview.dist, smooth);
      void c.setFocalOffset(0, 0, 0, smooth);
    } else if (c.distance > overview.dist * 1.3) {
      void c.dollyTo(overview.dist * 1.3, false);
    }
    invalidate();
  }, [active, isDesktop, panelWidth, size.width, size.height, overview, camera, animate, invalidate]);

  // The public API used by the on-screen controls, keyboard and label focus.
  useEffect(() => {
    const v = new Vector3();
    const ray = new Raycaster();
    const ndc = new Vector2();
    const sph = new Spherical();
    apiRef.current = {
      rotate: (rad) => {
        idle.current = false;
        void ref.current?.rotate(rad, 0, animate);
      },
      tilt: (rad) => {
        idle.current = false;
        void ref.current?.rotate(0, rad, animate);
      },
      zoom: (factor) => {
        const c = ref.current;
        if (!c) return;
        idle.current = false;
        // Step from where the camera is heading (not where it is mid-glide), so quick presses add up.
        const heading = c.getSpherical(sph, true).radius;
        void c.dollyTo(clamp(heading * factor, c.minDistance, c.maxDistance), animate);
      },
      reset: () => {
        const c = ref.current;
        if (!c) return;
        idle.current = false;
        void c.moveTo(LOOK_AT.x, LOOK_AT.y, LOOK_AT.z, animate);
        void c.rotateTo(nearestAngle(c.azimuthAngle, START_AZIMUTH), overview.polar, animate);
        void c.dollyTo(overview.dist, animate);
        void c.setFocalOffset(0, 0, 0, animate);
      },
      faceTo: (id) => {
        const c = ref.current;
        if (!c) return;
        idle.current = false;
        void c.rotateAzimuthTo(nearestAngle(c.azimuthAngle, spotById[id].facing), animate);
      },
      stopIdle: () => {
        idle.current = false;
      },
      screenPos: (id) => {
        const s = spotById[id];
        v.set(s.x, heightAt(s.x, s.z) + s.hit.center[1], s.z).project(camera);
        if (v.z > 1) return null;
        return { x: (v.x * 0.5 + 0.5) * size.width, y: (-v.y * 0.5 + 0.5) * size.height };
      },
      pick: (x, y) => {
        // Only building hit boxes and the ground respond to clicks; the nearest one wins, as with real clicks.
        const targets: Object3D[] = [];
        scene.traverse((o) => {
          if (o.userData.placeId || o.userData.ground) targets.push(o);
        });
        ray.setFromCamera(ndc.set((x / size.width) * 2 - 1, -(y / size.height) * 2 + 1), camera);
        const hit = ray.intersectObjects(targets, false)[0];
        return hit ? ((hit.object.userData.placeId as LocationId | undefined) ?? 'ground') : null;
      },
      view: () => ({
        azimuth: ref.current?.azimuthAngle ?? 0,
        polar: ref.current?.polarAngle ?? 0,
        distance: ref.current?.distance ?? 0,
      }),
      setView: (azimuth, polar, distance) => {
        const c = ref.current;
        if (!c) return;
        idle.current = false;
        void c.rotateTo(azimuth, polar, false);
        void c.dollyTo(distance, false);
      },
    };
  }, [apiRef, animate, overview, camera, scene, size.width, size.height]);

  // Gentle idle turn until the visitor first interacts.
  useFrame((_, dt) => {
    const c = ref.current;
    if (!c || !idle.current || reducedMotion) return;
    c.azimuthAngle += Math.min(dt, 0.1) * IDLE_SPEED;
  });

  return (
    <CameraControls
      ref={ref}
      makeDefault
      domElement={domElement ?? undefined}
      onControlStart={() => {
        idle.current = false;
      }}
    />
  );
}
