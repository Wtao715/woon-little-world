// Wraps one building: stands it on its plot, turns it to face outwards, and makes it clickable.
//
// Clicks are caught by an invisible, simplified box (cheap and forgiving to aim at) rather than by
// every little window and roof tile. Hovering lifts the building slightly and lights a ring round it.

import { useEffect, useMemo, useRef, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { MeshBasicMaterial, type Group, type Mesh } from 'three';
import type { LocationId } from '../data/locations';
import type { PlaceSpot } from './layout';
import { heightAt } from './terrain';

/** How far each building is currently lifted (it rises a little while hovered or open). */
export const placeLift: Partial<Record<LocationId, number>> = {};

type Props = {
  spot: PlaceSpot;
  accent: string;
  active: boolean;
  hovered: boolean;
  reducedMotion: boolean;
  onOpen: (id: LocationId) => void;
  setHovered: Dispatch<SetStateAction<LocationId | null>>;
  children: ReactNode;
};

export function PlaceAnchor({ spot, accent, active, hovered, reducedMotion, onOpen, setHovered, children }: Props) {
  const lift = useRef<Group>(null);
  const ring = useRef<Mesh>(null);
  const y = useMemo(() => heightAt(spot.x, spot.z), [spot]);
  const ringMat = useMemo(
    () =>
      new MeshBasicMaterial({
        color: accent,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
      }),
    [accent],
  );
  useEffect(() => () => ringMat.dispose(), [ringMat]);

  useEffect(() => {
    if (!hovered) return;
    document.body.style.cursor = 'pointer';
    return () => {
      document.body.style.cursor = '';
    };
  }, [hovered]);

  useFrame((state, dt) => {
    const g = lift.current;
    const r = ring.current;
    if (!g || !r) return;
    const on = hovered || active;
    const k = reducedMotion ? 1 : 1 - Math.exp(-dt * 9);
    g.position.y += ((on ? 0.07 : 0) - g.position.y) * k;
    placeLift[spot.id] = g.position.y;
    const s = g.scale.x + ((on ? 1.025 : 1) - g.scale.x) * k;
    g.scale.setScalar(s);
    const pulse = active && !reducedMotion ? 0.12 * Math.sin(state.clock.elapsedTime * 2.2) : 0;
    const target = active ? 0.75 + pulse : hovered ? 0.55 : 0;
    ringMat.opacity += (target - ringMat.opacity) * k;
    r.visible = ringMat.opacity > 0.01;
  });

  const click = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta > 6) return; // that was a drag to turn the island, not a click
    onOpen(spot.id);
  };

  const ringR = spot.padR * 0.86;

  return (
    <group position={[spot.x, y, spot.z]} rotation-y={spot.facing}>
      <group ref={lift}>{children}</group>
      <mesh ref={ring} rotation-x={-Math.PI / 2} position-y={0.03} material={ringMat} visible={false} renderOrder={2}>
        <ringGeometry args={[ringR - 0.09, ringR, 72]} />
      </mesh>
      <mesh
        visible={false}
        position={spot.hit.center}
        userData={{ placeId: spot.id }}
        onClick={click}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(spot.id);
        }}
        onPointerOut={() => setHovered((h) => (h === spot.id ? null : h))}
      >
        <boxGeometry args={spot.hit.size} />
      </mesh>
    </group>
  );
}
