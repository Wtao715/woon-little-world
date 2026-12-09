import { useEffect, useMemo } from 'react';
import { MAT, NO_CAST } from './materials';
import { mergeParts, type Part } from './parts';

type Props = {
  /** Builds the parts. Pass a stable (module-level) function: it runs once per mount. */
  build: () => Part[];
  castShadow?: boolean;
  receiveShadow?: boolean;
};

/** Renders a list of parts as one mesh per material. */
export function Merged({ build, castShadow = true, receiveShadow = true }: Props) {
  const meshes = useMemo(() => mergeParts(build()), [build]);
  useEffect(() => () => meshes.forEach((m) => m.geo.dispose()), [meshes]);
  return (
    <>
      {meshes.map(({ mat, geo }) => (
        <mesh
          key={mat}
          geometry={geo}
          material={MAT[mat]}
          castShadow={castShadow && !NO_CAST.has(mat)}
          receiveShadow={receiveShadow}
        />
      ))}
    </>
  );
}
