// The 3D island. Loaded on demand (its own bundle) and given exactly the same props as the 2D world,
// so the panel, routes and menus work with either.

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import { NeutralToneMapping, type WebGLRenderer } from 'three';
import type { LocationId } from '../data/locations';
import { WorldLoading } from '../ui/WorldBoundary';
import type { CameraApi } from './CameraRig';
import { ControlsHud } from './ControlsHud';
import { PlaceLabels } from './Labels';
import { Scene } from './Scene';
import { EnvInvalidate, SkyBackdrop, SkyPan } from './SkyBackdrop';

export type World3DProps = {
  active: LocationId | null;
  onOpen: (id: LocationId) => void;
  onBackground: () => void;
  isDesktop: boolean;
  panelWidth: number;
  reducedMotion: boolean;
  /** The 3D view cannot continue (e.g. the graphics context was lost): show the 2D island instead. */
  onFatal: () => void;
};

declare global {
  interface Window {
    /** Development-only hooks for automated tests. */
    __wlw?: {
      ready: () => boolean;
      screenPos: (id: LocationId) => { x: number; y: number } | null;
      pick: (x: number, y: number) => LocationId | 'ground' | null;
      view: () => { azimuth: number; polar: number; distance: number } | null;
      setView: (azimuth: number, polar: number, distance: number) => void;
      /** Draw calls and triangles in the last frame (shadow passes included). */
      stats: () => { calls: number; triangles: number; geometries: number; textures: number; programs: number } | null;
    };
  }
}

const KEY_STEP = Math.PI / 12;

/** Quality tiers: 2 = full, 1 = lighter, 0 = no shadows and a 1× canvas. */
type Quality = 0 | 1 | 2;

/**
 * Prepares every shader before the first frame. Browsers that support it compile them in parallel,
 * in the background, so the page stays responsive; without this, the first frame would compile them
 * one by one (seconds on some Windows machines) and freeze the page meanwhile.
 */
function Warmup({ setCompiled }: { setCompiled: Dispatch<SetStateAction<boolean>> }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  useLayoutEffect(() => {
    let live = true;
    const done = () => {
      if (live) setCompiled(true);
    };
    // Never wait forever: after a few seconds, start drawing anyway (any leftover shaders compile then).
    const fallback = window.setTimeout(done, 6000);
    gl.compileAsync(scene, camera)
      .catch(() => undefined)
      .finally(done);
    return () => {
      live = false;
      window.clearTimeout(fallback);
    };
  }, [gl, scene, camera, setCompiled]);
  return null;
}

function ReadySignal({ onReady }: { onReady: () => void }) {
  const frames = useRef(0);
  useFrame(() => {
    frames.current += 1;
    if (frames.current === 3) onReady();
  });
  return null;
}

export default function World3D({ active, onOpen, onBackground, isDesktop, panelWidth, reducedMotion, onFatal }: World3DProps) {
  const [hovered, setHovered] = useState<LocationId | null>(null);
  const [compiled, setCompiled] = useState(false);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const [stage, setStage] = useState<HTMLDivElement | null>(null);
  const [sky, setSky] = useState<HTMLDivElement | null>(null);
  const labelRefs = useRef<Partial<Record<LocationId, HTMLButtonElement | null>>>({});
  const cameraApi = useRef<CameraApi | null>(null);
  const renderer = useRef<WebGLRenderer | null>(null);
  const coarse = useMemo(() => window.matchMedia('(pointer: coarse)').matches, []);
  const [quality, setQuality] = useState<Quality>(coarse ? 1 : 2);
  const dpr = Math.min(window.devicePixelRatio || 1, quality === 2 ? 1.75 : quality === 1 ? 1.5 : 1);

  // On phones the sheet covers the island: stop drawing once the camera has settled behind it.
  useEffect(() => {
    if (isDesktop || !active) {
      setPaused(false);
      return;
    }
    const t = window.setTimeout(() => setPaused(true), 1400);
    return () => window.clearTimeout(t);
  }, [active, isDesktop]);

  // Keyboard: arrows turn and tilt, +/- zoom (when nothing else wants those keys).
  useEffect(() => {
    if (active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const target = e.target as HTMLElement | null;
      const inWorld = !target || target === document.body || !!target.closest('.w3');
      if (!inWorld || document.querySelector('.welcome-layer')) return;
      const c = cameraApi.current;
      if (!c) return;
      switch (e.key) {
        case 'ArrowLeft':
          c.rotate(KEY_STEP);
          break;
        case 'ArrowRight':
          c.rotate(-KEY_STEP);
          break;
        case 'ArrowUp':
          c.tilt(-0.12);
          break;
        case 'ArrowDown':
          c.tilt(0.12);
          break;
        case '+':
        case '=':
          c.zoom(0.85);
          break;
        case '-':
        case '_':
          c.zoom(1.18);
          break;
        default:
          return;
      }
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active]);

  // Test hooks (development builds only).
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    window.__wlw = {
      ready: () => ready,
      screenPos: (id) => cameraApi.current?.screenPos(id) ?? null,
      pick: (x, y) => cameraApi.current?.pick(x, y) ?? null,
      view: () => cameraApi.current?.view() ?? null,
      setView: (a, p, d) => cameraApi.current?.setView(a, p, d),
      stats: () => {
        const info = renderer.current?.info;
        return info
          ? {
              calls: info.render.calls,
              triangles: info.render.triangles,
              geometries: info.memory.geometries,
              textures: info.memory.textures,
              programs: info.programs?.length ?? 0,
            }
          : null;
      },
    };
  }, [ready]);

  const stopIdle = () => cameraApi.current?.stopIdle();

  return (
    <div className={`w3${ready ? ' is-ready' : ''}`} data-ready={ready ? 'true' : undefined} onPointerDown={stopIdle} onWheel={stopIdle}>
      {/* The painted sky (sun, moon, stars), behind the transparent canvas: the island always covers it. */}
      <SkyBackdrop skyRef={setSky} />
      {/* The stage holds the canvas and the labels: drags anywhere on it turn the island. */}
      <div className="w3-stage" ref={setStage}>
        <Canvas
          className="w3-canvas"
          shadows="percentage"
          dpr={dpr}
          frameloop={!compiled ? 'never' : paused ? 'demand' : 'always'}
          camera={{ fov: 32, near: 0.5, far: 240, position: [0, 18, 36] }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance', toneMapping: NeutralToneMapping, toneMappingExposure: 1.02 }}
          onPointerMissed={(e) => {
            if (e.type === 'click') onBackground();
          }}
          onCreated={({ gl }) => {
            renderer.current = gl;
            gl.domElement.addEventListener('webglcontextlost', (ev) => {
              ev.preventDefault();
              onFatal();
            });
          }}
          aria-hidden="true"
        >
          <Scene
            active={active}
            hovered={hovered}
            setHovered={setHovered}
            onOpen={onOpen}
            onBackground={onBackground}
            isDesktop={isDesktop}
            panelWidth={panelWidth}
            reducedMotion={reducedMotion}
            shadows={quality > 0}
            shadowMapSize={coarse ? 1024 : 2048}
            labelRefs={labelRefs}
            cameraApi={cameraApi}
            controlsElement={stage}
          />
          <PerformanceMonitor
            flipflops={3}
            onDecline={() => setQuality((q) => (q > 0 ? ((q - 1) as Quality) : q))}
            onFallback={() => setQuality(0)}
          />
          <SkyPan target={sky} />
          <EnvInvalidate />
          <Warmup setCompiled={setCompiled} />
          {compiled && <ReadySignal onReady={() => setReady(true)} />}
        </Canvas>
        <PlaceLabels
          refs={labelRefs}
          active={active}
          hovered={hovered}
          setHovered={setHovered}
          onOpen={onOpen}
          onKeyboardFocus={(id) => {
            if (!active) cameraApi.current?.faceTo(id);
          }}
        />
      </div>
      <ControlsHud api={cameraApi} hidden={active !== null} />
      {/* Until the first frame is drawn, keep the same loading state the code download showed. */}
      {!ready && <WorldLoading />}
    </div>
  );
}
