// Day & night for the island, following the time in Malaysia.
//
// Two separate things live here:
//   - PERIODS: when Dawn, Morning, Daytime, Golden Hour and Night start (their names and the preview times).
//   - KEYFRAMES: how the island looks at moments through the day. The look is blended continuously
//     between keyframes (see env/interpolate.ts), so nothing ever switches abruptly.
// These are visual choices, not astronomical sunrise/sunset times. Edit freely: nothing else needs changing.
// The 08:30 keyframe is the island's original fixed look.

export type PeriodId = 'dawn' | 'morning' | 'day' | 'golden' | 'night';

export type Period = {
  id: PeriodId;
  label: string;
  /** Start time in Malaysia, 24-hour "HH:MM". A period lasts until the next one starts. */
  start: string;
  /** The moment shown when a visitor previews this period. */
  preview: string;
};

export const MALAYSIA_TZ = 'Asia/Kuala_Lumpur';
/** Malaysia is UTC+8 all year (no daylight saving): used only if the browser has no time-zone data. */
export const MALAYSIA_UTC_OFFSET_MIN = 8 * 60;

export const PERIODS: readonly Period[] = [
  { id: 'dawn', label: 'Dawn', start: '05:30', preview: '06:20' },
  { id: 'morning', label: 'Morning', start: '07:00', preview: '08:30' },
  { id: 'day', label: 'Daytime', start: '10:00', preview: '13:00' },
  { id: 'golden', label: 'Golden Hour', start: '16:30', preview: '18:25' },
  { id: 'night', label: 'Night', start: '19:30', preview: '22:00' },
];

/** When the sun and moon cross the painted sky behind the island (screen arcs, not astronomy). */
export const SKY_ARCS = { sunRise: '05:50', sunSet: '19:30', moonRise: '19:00', moonSet: '06:10' } as const;

/** Shooting stars (Night only): random gaps, sometimes a second one shortly after. Times in ms. */
export const SHOOTING_STARS = {
  minDelay: 25_000,
  maxDelay: 50_000,
  pairChance: 0.2,
  pairDelay: [1_200, 3_500] as [number, number],
  duration: [800, 1_500] as [number, number],
};

/** Colours are hex strings; everything else is a number. */
export type EnvLook = {
  /** The painted sky behind the island (top of the screen → bottom), plus a soft glow behind the island. */
  sky: { top: string; mid: string; low: string; horizon: string; glow: string; glowAlpha: number };
  /** The one shadow-casting light: the sun by day, the moon by night. Angles in degrees: azimuth round
   *  the island (0 = front, 90 = right-hand side), elevation above the horizon. */
  light: { az: number; el: number; color: string; intensity: number; shadow: number };
  hemi: { sky: string; ground: string; intensity: number };
  /** Strength of the soft studio reflections (scene.environmentIntensity). */
  envIntensity: number;
  fog: { color: string; near: number; far: number };
  water: { shallow: string; deep: string; foam: string; sky: string; spec: string; specStrength: number; fallTint: string };
  /** Warm lit windows, and other small lamps (path lamps, porch lights). `pane` is the glass colour: cream
   *  by day, darker at night so the warm glow (`window` × `windowIntensity`) shows as lit windows; `glass` is
   *  the opacity of the glazing in front (clearer at night, as lit windows look from outside). */
  lights: { window: string; windowIntensity: number; pane: string; glass: number; lamps: number };
  clouds: { emissive: string; emissiveIntensity: number };
  /** 1 = birds out, 0 = gone for the night. */
  birds: number;
  /** Opacity of the painted sun, moon and stars, and the sun's colours. */
  celestial: { sun: number; moon: number; stars: number; sunCore: string; sunHalo: string; sunHaloAlpha: number };
  /** The 2D map has no sky (seen from above): the sea reflects it, and a light tint is laid over sea and land. */
  map2d: { sea: string; seaLight: string; shade: string; shadeAlpha: number };
};

export type EnvKeyframe = { at: string; look: EnvLook };

const NIGHT_SKY: EnvLook['sky'] = { top: '#131d3b', mid: '#1f2b50', low: '#323865', horizon: '#433f6b', glow: '#3d4a7c', glowAlpha: 0.42 };
const NIGHT_HEMI: EnvLook['hemi'] = { sky: '#7087c2', ground: '#2c3652', intensity: 0.86 };
const NIGHT_FOG: EnvLook['fog'] = { color: '#28315a', near: 70, far: 150 };
const NIGHT_WATER: EnvLook['water'] = {
  shallow: '#466684',
  deep: '#1e3659',
  foam: '#a3b3cc',
  sky: '#3a4672',
  spec: '#d4e0ff',
  specStrength: 0.4,
  fallTint: '#8394b6',
};
const NIGHT_LIGHTS: EnvLook['lights'] = { window: '#ffa84a', windowIntensity: 1.35, pane: '#5a4836', glass: 0.14, lamps: 1.45 };
const NIGHT_CLOUDS: EnvLook['clouds'] = { emissive: '#3a4668', emissiveIntensity: 0.26 };
const NIGHT_CELESTIAL: EnvLook['celestial'] = {
  sun: 0,
  moon: 1,
  stars: 1,
  sunCore: '#ffe3c0',
  sunHalo: '#ff9d6a',
  sunHaloAlpha: 0.4,
};
const NIGHT_MAP: EnvLook['map2d'] = { sea: '#3b5283', seaLight: '#465e90', shade: '#18224a', shadeAlpha: 0.42 };

const night = (az: number, el: number): EnvLook => ({
  sky: NIGHT_SKY,
  light: { az, el, color: '#b4c4ff', intensity: 1.12, shadow: 0.55 },
  hemi: NIGHT_HEMI,
  envIntensity: 0.12,
  fog: NIGHT_FOG,
  water: NIGHT_WATER,
  lights: NIGHT_LIGHTS,
  clouds: NIGHT_CLOUDS,
  birds: 0,
  celestial: NIGHT_CELESTIAL,
  map2d: NIGHT_MAP,
});

const DAY_SKY: EnvLook['sky'] = { top: '#b7d4f1', mid: '#d3e5f6', low: '#e8f1f8', horizon: '#f2f3ee', glow: '#fdfeff', glowAlpha: 0.9 };
const DAY_WATER: EnvLook['water'] = {
  shallow: '#9fd4d6',
  deep: '#4789c2',
  foam: '#f5f9f5',
  sky: '#ddecf9',
  spec: '#ffffff',
  specStrength: 0.55,
  fallTint: '#ffffff',
};

export const KEYFRAMES: readonly EnvKeyframe[] = [
  { at: '01:00', look: night(12, 50) },
  { at: '04:40', look: night(-28, 30) },
  {
    // before sunrise: deep indigo with a first blush of pink low in the sky
    at: '05:35',
    look: {
      sky: { top: '#2c335f', mid: '#4d4c7f', low: '#8f7aa2', horizon: '#d6a3a6', glow: '#6f6a98', glowAlpha: 0.4 },
      light: { az: 92, el: 8, color: '#c6b8ea', intensity: 0.95, shadow: 0.5 },
      hemi: { sky: '#9395c2', ground: '#46485b', intensity: 0.78 },
      envIntensity: 0.16,
      fog: { color: '#5f5f88', near: 70, far: 150 },
      water: { shallow: '#5f7e9a', deep: '#2e4771', foam: '#c4c3d9', sky: '#8b87b2', spec: '#ecc9da', specStrength: 0.38, fallTint: '#b6b6ce' },
      lights: { window: '#ffad55', windowIntensity: 1.2, pane: '#6e5a46', glass: 0.18, lamps: 1.3 },
      clouds: { emissive: '#8c86ad', emissiveIntensity: 0.28 },
      birds: 0,
      celestial: { sun: 0, moon: 0.35, stars: 0.4, sunCore: '#ffe9d6', sunHalo: '#ffb08a', sunHaloAlpha: 0.45 },
      map2d: { sea: '#7a7eae', seaLight: '#888bb7', shade: '#3a3d6e', shadeAlpha: 0.3 },
    },
  },
  {
    // dawn: pastel pink, lavender and peach, the sun just up on the right
    at: '06:20',
    look: {
      sky: { top: '#b4b3da', mid: '#e7c2d2', low: '#f6d0c0', horizon: '#ffd7af', glow: '#fff1e8', glowAlpha: 0.72 },
      light: { az: 96, el: 15, color: '#ffc8a4', intensity: 2.15, shadow: 0.85 },
      hemi: { sky: '#e9d4e6', ground: '#a69c8a', intensity: 0.7 },
      envIntensity: 0.28,
      fog: { color: '#ecd6d9', near: 70, far: 150 },
      water: { shallow: '#b5ced6', deep: '#6e86b5', foam: '#fbeee8', sky: '#f0d4de', spec: '#ffd6b6', specStrength: 0.5, fallTint: '#f7e7ec' },
      lights: { window: '#ffbf7a', windowIntensity: 0.9, pane: '#cdb59c', glass: 0.32, lamps: 0.95 },
      clouds: { emissive: '#ffe6df', emissiveIntensity: 0.34 },
      birds: 1,
      celestial: { sun: 1, moon: 0, stars: 0, sunCore: '#fff0da', sunHalo: '#ffbf94', sunHaloAlpha: 0.58 },
      map2d: { sea: '#d6cfe6', seaLight: '#e2d7ea', shade: '#ffc6ae', shadeAlpha: 0.12 },
    },
  },
  {
    at: '07:10',
    look: {
      sky: { top: '#c2d3ee', mid: '#dfe2ee', low: '#f2e6dc', horizon: '#f7e2c8', glow: '#fdf8f2', glowAlpha: 0.85 },
      light: { az: 72, el: 26, color: '#ffe1c2', intensity: 2.65, shadow: 1 },
      hemi: { sky: '#e3e4f2', ground: '#a8a692', intensity: 0.62 },
      envIntensity: 0.33,
      fog: { color: '#ece9ed', near: 70, far: 150 },
      water: { shallow: '#a7cfd3', deep: '#5589b8', foam: '#f6f3ec', sky: '#e5e3ee', spec: '#ffecda', specStrength: 0.5, fallTint: '#fcf9f7' },
      lights: { window: '#ffcd8f', windowIntensity: 0.85, pane: '#f7e8d2', glass: 0.38, lamps: 0.85 },
      clouds: { emissive: '#f6f0f0', emissiveIntensity: 0.32 },
      birds: 1,
      celestial: { sun: 1, moon: 0, stars: 0, sunCore: '#fff6e6', sunHalo: '#ffd9ae', sunHaloAlpha: 0.55 },
      map2d: { sea: '#c6d8ef', seaLight: '#d1e0f3', shade: '#ffe1c8', shadeAlpha: 0.06 },
    },
  },
  {
    // morning: the island's original look
    at: '08:30',
    look: {
      sky: { top: '#c9dcf0', mid: '#dce8f4', low: '#eaf0f4', horizon: '#f1eee6', glow: '#fafcfe', glowAlpha: 0.9 },
      light: { az: 47.3, el: 49.7, color: '#ffeed8', intensity: 3.1, shadow: 1 },
      hemi: { sky: '#dfeaf7', ground: '#a9ab95', intensity: 0.62 },
      envIntensity: 0.36,
      fog: { color: '#e4edf6', near: 70, far: 150 },
      water: { shallow: '#a4d2d4', deep: '#4f88b9', foam: '#f3f6f0', sky: '#dbe9f6', spec: '#fffbf3', specStrength: 0.5, fallTint: '#ffffff' },
      lights: { window: '#ffcf8f', windowIntensity: 0.8, pane: '#fff3dc', glass: 0.4, lamps: 0.8 },
      clouds: { emissive: '#eef4fb', emissiveIntensity: 0.32 },
      birds: 1,
      celestial: { sun: 1, moon: 0, stars: 0, sunCore: '#fffaf0', sunHalo: '#fff0d2', sunHaloAlpha: 0.55 },
      map2d: { sea: '#bfd9f2', seaLight: '#c9e0f5', shade: '#ffffff', shadeAlpha: 0 },
    },
  },
  {
    // daytime: brighter, neutral light, crisp shadows
    at: '10:45',
    look: {
      sky: DAY_SKY,
      light: { az: 16, el: 62, color: '#fff6ea', intensity: 3.25, shadow: 1 },
      hemi: { sky: '#e3eefa', ground: '#abae97', intensity: 0.66 },
      envIntensity: 0.38,
      fog: { color: '#e6f0f9', near: 70, far: 150 },
      water: DAY_WATER,
      lights: { window: '#ffd59c', windowIntensity: 0.55, pane: '#fff3dc', glass: 0.4, lamps: 0.6 },
      clouds: { emissive: '#f2f7fd', emissiveIntensity: 0.34 },
      birds: 1,
      celestial: { sun: 1, moon: 0, stars: 0, sunCore: '#fffdf6', sunHalo: '#fff6dc', sunHaloAlpha: 0.5 },
      map2d: { sea: '#bfd9f2', seaLight: '#c9e0f5', shade: '#ffffff', shadeAlpha: 0 },
    },
  },
  {
    at: '15:15',
    look: {
      sky: DAY_SKY,
      light: { az: -20, el: 47, color: '#fff2e0', intensity: 3.15, shadow: 1 },
      hemi: { sky: '#e4edf7', ground: '#acac93', intensity: 0.65 },
      envIntensity: 0.37,
      fog: { color: '#e7eff7', near: 70, far: 150 },
      water: DAY_WATER,
      lights: { window: '#ffd398', windowIntensity: 0.6, pane: '#fff3dc', glass: 0.4, lamps: 0.62 },
      clouds: { emissive: '#f3f6fb', emissiveIntensity: 0.34 },
      birds: 1,
      celestial: { sun: 1, moon: 0, stars: 0, sunCore: '#fffcf2', sunHalo: '#fff2d4', sunHaloAlpha: 0.5 },
      map2d: { sea: '#bfd9f2', seaLight: '#c9e0f5', shade: '#ffffff', shadeAlpha: 0 },
    },
  },
  {
    // golden hour begins: the light warms and drops
    at: '17:15',
    look: {
      sky: { top: '#bacde7', mid: '#e1dadc', low: '#f5dbc4', horizon: '#fad3a8', glow: '#fff3e2', glowAlpha: 0.8 },
      light: { az: -32, el: 24, color: '#ffd8a6', intensity: 2.85, shadow: 1 },
      hemi: { sky: '#ecdfd6', ground: '#ab9f83', intensity: 0.6 },
      envIntensity: 0.3,
      fog: { color: '#f0e1d6', near: 70, far: 150 },
      water: { shallow: '#b3d0c8', deep: '#5e86ae', foam: '#fbf1e4', sky: '#f1dbcb', spec: '#ffd79e', specStrength: 0.58, fallTint: '#fdf3e8' },
      lights: { window: '#ffc47c', windowIntensity: 0.9, pane: '#f3dfc4', glass: 0.38, lamps: 0.9 },
      clouds: { emissive: '#fbe9da', emissiveIntensity: 0.33 },
      birds: 1,
      celestial: { sun: 1, moon: 0, stars: 0, sunCore: '#fff3d6', sunHalo: '#ffd096', sunHaloAlpha: 0.58 },
      map2d: { sea: '#cfd5e5', seaLight: '#dadce5', shade: '#ffd8a8', shadeAlpha: 0.08 },
    },
  },
  {
    // golden hour at its richest: peach, pink and orange
    at: '18:25',
    look: {
      sky: { top: '#9eaed6', mid: '#e5b7bf', low: '#f6c29b', horizon: '#fab17a', glow: '#ffe2c2', glowAlpha: 0.75 },
      light: { az: -46, el: 16, color: '#ffb671', intensity: 2.55, shadow: 0.95 },
      hemi: { sky: '#f4cdb2', ground: '#a48b69', intensity: 0.68 },
      envIntensity: 0.24,
      fog: { color: '#edcfbd', near: 70, far: 150 },
      water: { shallow: '#c3c2ad', deep: '#697ba5', foam: '#fde7d1', sky: '#f5c8a7', spec: '#ffc078', specStrength: 0.68, fallTint: '#fbe3cf' },
      lights: { window: '#ffb45e', windowIntensity: 1.0, pane: '#b99c7d', glass: 0.3, lamps: 1.1 },
      clouds: { emissive: '#ffd8bf', emissiveIntensity: 0.36 },
      birds: 1,
      celestial: { sun: 1, moon: 0, stars: 0, sunCore: '#ffefcc', sunHalo: '#ffa766', sunHaloAlpha: 0.62 },
      map2d: { sea: '#e3c6c6', seaLight: '#efd1c6', shade: '#ffb98a', shadeAlpha: 0.14 },
    },
  },
  {
    // the sun has just set: a pink and purple afterglow, first stars
    at: '19:15',
    look: {
      sky: { top: '#4e5a8f', mid: '#987ea6', low: '#d7948f', horizon: '#eca07d', glow: '#f3c2a8', glowAlpha: 0.45 },
      light: { az: -56, el: 6, color: '#ff9f72', intensity: 1.25, shadow: 0.7 },
      hemi: { sky: '#b8a3bd', ground: '#6d6160', intensity: 0.66 },
      envIntensity: 0.17,
      fog: { color: '#a78a9c', near: 70, far: 150 },
      water: { shallow: '#8c92a4', deep: '#3e5386', foam: '#e1c6c4', sky: '#c899a6', spec: '#ffaa7a', specStrength: 0.5, fallTint: '#dcc6cc' },
      lights: { window: '#ffaa52', windowIntensity: 1.2, pane: '#7d6650', glass: 0.2, lamps: 1.3 },
      clouds: { emissive: '#c69aa8', emissiveIntensity: 0.3 },
      birds: 0.6,
      celestial: { sun: 0.5, moon: 0.25, stars: 0.25, sunCore: '#ffe6c4', sunHalo: '#ff9566', sunHaloAlpha: 0.55 },
      map2d: { sea: '#9686ad', seaLight: '#a593b4', shade: '#6a5a8a', shadeAlpha: 0.24 },
    },
  },
  { at: '20:10', look: night(52, 32) },
];
