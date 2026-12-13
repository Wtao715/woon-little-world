// The painted sky behind the island: sun, moon, stars and the occasional shooting star.
//
// The camera always looks down at the island, so the real sky above the horizon is never in view and a
// 3D sky dome would be wasted work. Instead, like a diorama's painted backdrop, the sky sits behind the
// transparent 3D canvas: the island is drawn in front of it, so nothing here can ever cover a building.
// Colours, positions and opacities come from CSS custom properties set by env/applyCss.ts.

import { memo, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type Ref } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { subscribeEnvironment } from '../env/store';
import { rng } from './math';
import { ShootingStars } from './ShootingStars';

/** A fixed pool of star positions (0..1 across the field), biased towards the top of the sky. */
const STARS = (() => {
  const r = rng(29);
  return Array.from({ length: 100 }, (_, i) => ({
    u: r(),
    v: 0.015 + Math.pow(r(), 1.4) * 0.6,
    size: 0.5 + Math.pow(r(), 3) * 0.85,
    blue: r() < 0.3,
    // every eighth star twinkles (as its own tiny element, so the twinkle runs on the compositor)
    twinkle: i % 8 === 3,
    tw: 4 + r() * 4,
    delay: -r() * 8,
  }));
})();

function StarField() {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setSize((s) => (s.w === el.clientWidth && s.h === el.clientHeight ? s : { w: el.clientWidth, h: el.clientHeight }));
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // Sparse: about one star per 14 000 px² of sky, between 30 and 100.
  const count = Math.round(Math.min(100, Math.max(30, (size.w * size.h) / 14_000)));
  const stars = STARS.slice(0, count);
  return (
    <div className="w3-starfield" ref={ref}>
      {size.w > 0 && (
        <svg className="w3-stars" width={size.w} height={size.h}>
          {stars.map((s, i) =>
            s.twinkle ? null : (
              <circle key={i} cx={(s.u * size.w).toFixed(1)} cy={(s.v * size.h).toFixed(1)} r={s.size.toFixed(2)} fill={s.blue ? '#dce6ff' : '#ffffff'} />
            ),
          )}
        </svg>
      )}
      {stars.map((s, i) =>
        s.twinkle ? (
          <i
            key={i}
            className="w3-tw"
            style={{ left: `${(s.u * 100).toFixed(2)}%`, top: `${(s.v * 100).toFixed(2)}%`, '--tw': `${s.tw.toFixed(1)}s`, '--tw-delay': `${s.delay.toFixed(1)}s` } as CSSProperties}
          />
        ) : null,
      )}
    </div>
  );
}

export const SkyBackdrop = memo(function SkyBackdrop({ skyRef }: { skyRef: Ref<HTMLDivElement> }) {
  return (
    <div className="w3-sky" ref={skyRef} aria-hidden="true">
      <StarField />
      <div className="w3-moon" />
      <div className="w3-sun" />
      <ShootingStars />
    </div>
  );
});

/** Starting camera azimuth (CameraRig's START_AZIMUTH): the sky sits centred there. */
const START = (22 * Math.PI) / 180;
const PAN_PX = 36;

/**
 * Inside the canvas: as the island turns, the painted sky drifts a little with it, so the backdrop feels
 * attached to the world. Writes one CSS variable, only when it moves by half a pixel or more.
 */
export function SkyPan({ target }: { target: HTMLElement | null }) {
  const last = useRef(Number.NaN);
  useFrame(({ camera }) => {
    if (!target) return;
    const az = Math.atan2(camera.position.x, camera.position.z);
    const pan = Math.sin(az - START) * PAN_PX;
    if (Math.abs(pan - last.current) < 0.5) return;
    last.current = pan;
    target.style.setProperty('--sky-pan', `${pan.toFixed(1)}px`);
  });
  return null;
}

/**
 * Inside the canvas: when the island is paused (on phones while the sheet covers it, the canvas only
 * draws on demand), a change of the time of day still gets drawn. At most a few frames per second
 * while a change eases in; the last one always shows the final look.
 */
export function EnvInvalidate() {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    let timer = 0;
    const stop = subscribeEnvironment(() => {
      if (timer) return;
      timer = window.setTimeout(() => {
        timer = 0;
        invalidate();
      }, 200);
    });
    return () => {
      stop();
      window.clearTimeout(timer);
    };
  }, [invalidate]);
  return null;
}
