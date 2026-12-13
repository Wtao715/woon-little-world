// An occasional shooting star at night: a thin, softly glowing streak across open sky.
//
// Drawn in the painted sky behind the 3D canvas, so the island (and every building and label) always
// stays in front of it, and it never takes a click or a drag. Two reusable elements, animated with the
// Web Animations API (transform and opacity only). Timers run only at Night, never in a hidden tab,
// never with reduced motion.

import { useEffect, useRef } from 'react';
import { useEnvironmentState } from '../env/store';
import { nextDelay, pairDelay, planFlight, starHooks, wantsPair, type Keepout } from '../env/shootingStars';
import { useReducedMotion } from '../hooks/misc';

const coveredBySheet = () => !!document.querySelector('.app.panel-open') && !window.matchMedia('(min-width: 900px)').matches;

/** The moon (and the sun, if it is still up): a streak never comes within 12 px of the disc, and keeps 30 px away whenever it can. */
function keepouts(root: HTMLElement): Keepout[] {
  const box = root.getBoundingClientRect();
  const out: Keepout[] = [];
  for (const body of root.parentElement?.querySelectorAll<HTMLElement>('.w3-moon, .w3-sun') ?? []) {
    if (parseFloat(getComputedStyle(body).opacity) < 0.1) continue;
    const b = body.getBoundingClientRect();
    out.push({ x: b.left + b.width / 2 - box.left, y: b.top + b.height / 2 - box.top, r: b.width / 2 + 12, margin: 18 });
  }
  return out;
}

export function ShootingStars() {
  const host = useRef<HTMLDivElement>(null);
  const live = useRef<Animation[]>([]);
  const fired = useRef(0);
  const scheduled = useRef(false);
  const lastDelay = useRef<number | null>(null);
  const { period } = useEnvironmentState();
  const reduced = useReducedMotion();
  const night = period === 'night';

  // Launch one star now, if a streak element is free. Returns whether one was launched.
  const fireRef = useRef<() => boolean>(() => false);
  fireRef.current = () => {
    const root = host.current;
    if (!root || reduced) return false;
    const el = Array.from(root.children).find((c) => !live.current.some((a) => a.effect && (a.effect as KeyframeEffect).target === c)) as
      | HTMLElement
      | undefined;
    if (!el) return false;
    const { width, height } = root.getBoundingClientRect();
    const f = planFlight(width, height, Math.random, keepouts(root));
    if (!f) return false;
    el.style.width = `${f.tail.toFixed(0)}px`;
    const at = (k: number, scale: number) =>
      `translate3d(${(f.x0 + (f.x1 - f.x0) * k - f.tail).toFixed(1)}px, ${(f.y0 + (f.y1 - f.y0) * k - 1).toFixed(1)}px, 0) rotate(${f.rot.toFixed(1)}deg) scaleX(${scale})`;
    const anim = el.animate(
      [
        { transform: at(0, 0.2), opacity: 0 },
        { transform: at(0.14, 0.65), opacity: 1, offset: 0.14 },
        { transform: at(0.7, 1), opacity: 0.9, offset: 0.7 },
        { transform: at(1, 0.7), opacity: 0 },
      ],
      { duration: f.duration, easing: 'linear', fill: 'both' },
    );
    live.current.push(anim);
    const done = () => {
      live.current = live.current.filter((a) => a !== anim);
    };
    anim.onfinish = done;
    anim.oncancel = done;
    fired.current += 1;
    return true;
  };

  // Development-only trigger and test status (see env/store.ts).
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    starHooks.fire = () => fireRef.current();
    starHooks.status = () => ({ scheduled: scheduled.current, active: live.current.length, fired: fired.current, lastDelay: lastDelay.current });
    return () => {
      starHooks.fire = undefined;
      starHooks.status = undefined;
    };
  }, []);

  // The random schedule: Night only, paused while the tab is hidden, restarted fresh when it returns.
  useEffect(() => {
    if (!night || reduced) return;
    let timer = 0;
    let pair = 0;
    const clear = () => {
      window.clearTimeout(timer);
      window.clearTimeout(pair);
      scheduled.current = false;
    };
    const schedule = () => {
      clear();
      if (document.hidden) return;
      const delay = nextDelay();
      lastDelay.current = delay;
      scheduled.current = true;
      timer = window.setTimeout(() => {
        scheduled.current = false;
        if (!coveredBySheet()) {
          fireRef.current();
          if (wantsPair()) pair = window.setTimeout(() => fireRef.current(), pairDelay());
        }
        schedule();
      }, delay);
    };
    const onVisibility = () => (document.hidden ? clear() : schedule());
    schedule();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clear();
      document.removeEventListener('visibilitychange', onVisibility);
      // Leaving the night: let any star in flight fade out quickly instead of finishing its run.
      for (const a of live.current) {
        const el = (a.effect as KeyframeEffect | null)?.target as HTMLElement | null;
        if (!el) continue;
        const { opacity, transform } = getComputedStyle(el);
        a.cancel();
        el.animate(
          [
            { opacity, transform },
            { opacity: 0, transform },
          ],
          { duration: 220, fill: 'forwards' },
        );
      }
      live.current = [];
    };
  }, [night, reduced]);

  return (
    <div className="w3-shooting" ref={host}>
      <span className="w3-shoot" />
      <span className="w3-shoot" />
    </div>
  );
}
