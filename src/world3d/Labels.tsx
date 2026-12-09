// Name labels for the seven places.
//
// They are ordinary HTML buttons laid over the 3D canvas, so keyboard Tab/Enter, screen readers and
// focus outlines all work as on any web page. A small projector inside the 3D scene moves each
// button to sit above its building every frame, and fades labels whose building faces away.

import { useMemo, useRef, type Dispatch, type RefObject, type SetStateAction } from 'react';
import { useFrame } from '@react-three/fiber';
import { Vector3 } from 'three';
import { locations, type LocationId } from '../data/locations';
import { spotById } from './layout';
import { smoothstep } from './math';
import { heightAt } from './terrain';

export type LabelRefs = RefObject<Partial<Record<LocationId, HTMLButtonElement | null>>>;

type LabelsProps = {
  refs: LabelRefs;
  active: LocationId | null;
  hovered: LocationId | null;
  setHovered: Dispatch<SetStateAction<LocationId | null>>;
  onOpen: (id: LocationId) => void;
  onKeyboardFocus: (id: LocationId) => void;
};

/** A press that travels further than this (in px) was a drag to turn the island, not a click. */
const DRAG_PX = 8;

export function PlaceLabels({ refs, active, hovered, setHovered, onOpen, onKeyboardFocus }: LabelsProps) {
  const pressAt = useRef<{ x: number; y: number } | null>(null);
  return (
    <div className="w3-labels">
      {locations.map((loc) => {
        const cls = [
          'w3-label',
          active === loc.id && 'is-active',
          hovered === loc.id && 'is-hover',
          active && active !== loc.id && 'is-dim',
        ]
          .filter(Boolean)
          .join(' ');
        return (
          <button
            key={loc.id}
            id={`place-${loc.id}`}
            ref={(el) => {
              refs.current[loc.id] = el;
            }}
            type="button"
            className={cls}
            style={{ ['--accent' as string]: loc.accent }}
            aria-label={`${loc.name}: ${loc.tagline}`}
            aria-current={active === loc.id ? 'true' : undefined}
            onPointerDown={(e) => {
              pressAt.current = { x: e.clientX, y: e.clientY };
            }}
            onClick={(e) => {
              const p = pressAt.current;
              pressAt.current = null;
              // Keyboard clicks (Enter/Space) have detail 0 and no press position.
              if (p && e.detail > 0 && Math.hypot(e.clientX - p.x, e.clientY - p.y) > DRAG_PX) return;
              onOpen(loc.id);
            }}
            onPointerEnter={() => setHovered(loc.id)}
            onPointerLeave={() => setHovered((h) => (h === loc.id ? null : h))}
            onFocus={(e) => {
              if (e.currentTarget.matches(':focus-visible')) onKeyboardFocus(loc.id);
            }}
          >
            <span className="w3-label-inner">
              <span className="w3-label-plate">
                <span className="w3-label-dot" aria-hidden="true" />
                <span className="w3-label-name">{loc.name}</span>
              </span>
              <span className="w3-label-tag" aria-hidden="true">
                {loc.tagline}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Lives inside the 3D scene: keeps each label above its building. */
export function LabelProjector({ refs }: { refs: LabelRefs }) {
  const anchors = useMemo(
    () =>
      locations.map((loc) => {
        const s = spotById[loc.id];
        return { id: loc.id, s, p: new Vector3(s.x, heightAt(s.x, s.z) + s.labelY, s.z) };
      }),
    [],
  );
  const v = useMemo(() => new Vector3(), []);
  // Half the width of each name pill, measured now and then (fonts can load late).
  const halfWidths = useMemo(() => new Map<LocationId, number>(), []);
  const frame = useRef(0);

  useFrame(({ camera, size }) => {
    // Read sizes before writing any styles, so the browser lays out at most once.
    if (frame.current++ % 90 === 0 || halfWidths.size < anchors.length) {
      for (const { id } of anchors) {
        const plate = refs.current[id]?.querySelector<HTMLElement>('.w3-label-plate');
        if (plate?.offsetWidth) halfWidths.set(id, plate.offsetWidth / 2);
      }
    }
    for (const { id, s, p } of anchors) {
      const el = refs.current[id];
      if (!el) continue;
      v.copy(p).project(camera);
      const behind = v.z > 1;
      let x = (v.x * 0.5 + 0.5) * size.width;
      const y = (-v.y * 0.5 + 0.5) * size.height;
      // While the building itself is on screen, keep its whole label on screen too.
      const half = halfWidths.get(id) ?? 0;
      if (x >= 0 && x <= size.width && size.width > half * 2 + 16) x = Math.min(Math.max(x, half + 8), size.width - half - 8);
      // How squarely the building's front faces the camera: 1 = straight on, -1 = from behind.
      const dx = camera.position.x - s.x;
      const dz = camera.position.z - s.z;
      const len = Math.hypot(dx, dz) || 1;
      const facing = (dx * Math.sin(s.facing) + dz * Math.cos(s.facing)) / len;
      const front = smoothstep(-0.8, -0.05, facing);
      const dist = camera.position.distanceTo(p);
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      el.style.setProperty('--front', front.toFixed(3));
      el.style.zIndex = String(Math.max(1, Math.round(2000 - dist * 20)));
      el.style.visibility = behind ? 'hidden' : '';
      if (el.dataset.placed !== '1') el.dataset.placed = '1';
    }
  });
  return null;
}
