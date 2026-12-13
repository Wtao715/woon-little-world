// Light for the time of day: a soft sky/ground fill, one light that casts shadows (the sun by day,
// the moon by night), fog that matches the sky, and a studio-style environment for gentle reflections
// on glass and metal. No image files are downloaded.
//
// The values come from the day & night environment (env/store.ts). They are applied to these same
// lights and the shared window/lamp materials only when the environment changes: no new lights,
// no new materials, and the reflection map is built once.

import { useLayoutEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { PMREMGenerator, type DirectionalLight, type Fog, type HemisphereLight } from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { environment } from '../env/store';
import { lightDirection } from '../env/interpolate';
import { MAT } from './materials';
import { smoothstep } from './math';

type Props = { shadows: boolean; shadowMapSize: number };

/** Distance of the shadow-casting light from the island (keeps the shadow box's near/far valid). */
const LIGHT_DISTANCE = 27.6;

export function Lighting({ shadows, shadowMapSize }: Props) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const hemi = useRef<HemisphereLight>(null);
  const sun = useRef<DirectionalLight>(null);
  const fog = useRef<Fog>(null);
  const applied = useRef(0);

  // A layout effect, so the environment is in place before the shaders are prepared (see Warmup in
  // World3D): every lit material's shader depends on it, and a late change would compile them all twice.
  useLayoutEffect(() => {
    const pmrem = new PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const env = pmrem.fromScene(room, 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.36;
    room.dispose();
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  // After any re-render (e.g. a quality change), apply the time of day again on the next frame.
  useLayoutEffect(() => {
    applied.current = 0;
  });

  useFrame(() => {
    if (applied.current === environment.version) return;
    const h = hemi.current;
    const d = sun.current;
    const f = fog.current;
    if (!h || !d || !f) return;
    applied.current = environment.version;
    const v = environment.values;

    h.color.set(v.hemi.sky);
    h.groundColor.set(v.hemi.ground);
    h.intensity = v.hemi.intensity;

    const [x, y, z] = lightDirection(v.light.az, Math.max(v.light.el, 5));
    d.position.set(x * LIGHT_DISTANCE, y * LIGHT_DISTANCE, z * LIGHT_DISTANCE);
    d.color.set(v.light.color);
    d.intensity = v.light.intensity;
    d.shadow.intensity = v.light.shadow;
    // A low sun skims the surfaces: a little more normal bias keeps long shadows free of speckles.
    d.shadow.normalBias = 0.035 + 0.03 * (1 - smoothstep(8, 30, v.light.el));

    f.color.set(v.fog.color);
    f.near = v.fog.near;
    f.far = v.fog.far;
    scene.environmentIntensity = v.envIntensity;

    MAT.glass.opacity = v.lights.glass;
    MAT.window.color.set(v.lights.pane);
    MAT.window.emissive.set(v.lights.window);
    MAT.window.emissiveIntensity = v.lights.windowIntensity;
    MAT.glow.color.set(v.lights.pane);
    MAT.glow.emissive.set(v.lights.window);
    MAT.glow.emissiveIntensity = v.lights.lamps;
  });

  return (
    <>
      <hemisphereLight ref={hemi} args={['#dfeaf7', '#a9ab95', 0.62]} />
      <directionalLight
        ref={sun}
        position={[13, 21, 12]}
        intensity={3.1}
        color="#ffeed8"
        castShadow={shadows}
        shadow-mapSize={[shadowMapSize, shadowMapSize]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.035}
        shadow-radius={3}
      >
        <orthographicCamera attach="shadow-camera" args={[-14, 14, 14, -14, 4, 64]} />
      </directionalLight>
      <fog ref={fog} attach="fog" args={['#e4edf6', 70, 150]} />
    </>
  );
}
