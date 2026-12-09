// Morning light: a soft sky/ground fill, one warm sun that casts shadows, and a studio-style
// environment for gentle reflections on glass and metal. No image files are downloaded.

import { useLayoutEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { PMREMGenerator } from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

type Props = { shadows: boolean; shadowMapSize: number };

export function Lighting({ shadows, shadowMapSize }: Props) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);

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

  return (
    <>
      <hemisphereLight args={['#dfeaf7', '#a9ab95', 0.62]} />
      <directionalLight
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
      <fog attach="fog" args={['#e4edf6', 70, 150]} />
    </>
  );
}
