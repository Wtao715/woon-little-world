// Publishes the environment to CSS: custom properties for the painted sky, the sun, moon and stars and
// the 2D map, plus data attributes on <html> (data-period, data-env-mode, data-stars, data-sky).

import type { EnvValues } from './interpolate';

export type EnvAttrs = { period: string; mode: string };

const written = new Map<string, string>();

function set(name: string, value: string) {
  if (written.get(name) === value) return;
  written.set(name, value);
  document.documentElement.style.setProperty(name, value);
}

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const rgba = (hex: string, a: number) => `rgba(${rgb(hex).join(', ')}, ${a.toFixed(3)})`;
const luminance = (hex: string) => {
  const [r, g, b] = rgb(hex);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
};
const n = (v: number, digits = 3) => v.toFixed(digits);

function attr(name: string, value: string) {
  const root = document.documentElement;
  if (root.getAttribute(name) !== value) root.setAttribute(name, value);
}

export function applyEnvironmentCss(v: EnvValues, a: EnvAttrs) {
  set('--sky-top', v.sky.top);
  set('--sky-mid', v.sky.mid);
  set('--sky-low', v.sky.low);
  set('--sky-horizon', v.sky.horizon);
  set('--sky-glow', rgba(v.sky.glow, v.sky.glowAlpha));
  set('--sun-o', n(v.celestial.sun));
  set('--moon-o', n(v.celestial.moon));
  set('--stars-o', n(v.celestial.stars));
  set('--sun-core', v.celestial.sunCore);
  set('--sun-halo', rgba(v.celestial.sunHalo, v.celestial.sunHaloAlpha));
  set('--sun-halo-0', rgba(v.celestial.sunHalo, 0));
  set('--sun-p', n(v.arc.sunP, 4));
  set('--sun-h', n(v.arc.sunH, 4));
  set('--moon-p', n(v.arc.moonP, 4));
  set('--moon-h', n(v.arc.moonH, 4));
  set('--env-sea', v.map2d.sea);
  set('--env-sea-light', v.map2d.seaLight);
  set('--env-shade', v.map2d.shade);
  set('--env-shade-a', n(v.map2d.shadeAlpha));
  set('--env-birds', n(v.birds));
  attr('data-period', a.period);
  attr('data-env-mode', a.mode);
  attr('data-stars', v.celestial.stars > 0.02 ? 'on' : 'off');
  attr('data-sky', luminance(v.sky.mid) < 0.42 ? 'dark' : 'light');
}
