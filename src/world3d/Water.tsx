// The lake, the stream and the waterfall that pours off the island's edge.
//
// The water uses a small custom shader instead of textures or reflections: colour deepens away from
// the shore, ripples move gently, glancing angles pick up the sky, and the sun leaves a soft glint.

import { memo, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  PerspectiveCamera,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
  Vector3,
} from 'three';
import { lightDirection } from '../env/interpolate';
import { environment } from '../env/store';
import { LAKE } from './layout';
import { TAU, rng } from './math';
import { RIVER, WATERFALL, WATER_Y, heightAt } from './terrain';

// ───────── shaders ─────────

const waterVertex = /* glsl */ `
  attribute float depth;
  attribute vec2 flow;
  varying float vDepth;
  varying vec2 vFlow;
  varying vec3 vWorld;
  #include <fog_pars_vertex>
  void main() {
    vDepth = depth;
    vFlow = flow;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorld = wp.xyz;
    vec4 mvPosition = viewMatrix * wp;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const waterFragment = /* glsl */ `
  uniform float uTime;
  uniform float uFlowAmt;
  uniform vec3 uShallow;
  uniform vec3 uDeep;
  uniform vec3 uFoam;
  uniform vec3 uSky;
  uniform vec3 uSun;
  uniform vec3 uSpec;
  varying float vDepth;
  varying vec2 vFlow;
  varying vec3 vWorld;
  #include <common>
  #include <fog_pars_fragment>
  void main() {
    float d = clamp(vDepth / 0.4, 0.0, 1.0);
    vec3 col = mix(uShallow, uDeep, smoothstep(0.04, 1.0, d));
    vec2 p = vWorld.xz;
    float t = uTime;
    float w1 = sin(p.x * 2.6 + t * 0.8) * cos(p.y * 2.2 - t * 0.6);
    float w2 = sin((p.x - p.y) * 4.7 - t * 1.25);
    float w3 = cos(p.x * 2.1 - t * 0.7) * sin(p.y * 3.3 + t * 0.9);
    float streak = sin((vFlow.x * 2.2 - t * 0.75) * 6.2832 + sin(vFlow.y * 4.0) * 1.4);
    vec2 slope = vec2(w1 * 0.07 + w2 * 0.03, w3 * 0.07) + uFlowAmt * vec2(streak * 0.05, 0.0);
    vec3 n = normalize(vec3(-slope.x, 1.0, -slope.y));
    vec3 V = normalize(cameraPosition - vWorld);
    float fres = pow(1.0 - clamp(dot(V, n), 0.0, 1.0), 4.0);
    col = mix(col, uSky, clamp(fres * 0.9, 0.0, 0.65));
    vec3 R = reflect(-uSun, n);
    float spec = pow(clamp(dot(R, V), 0.0, 1.0), 90.0);
    col += uSpec * spec;
    float shore = 1.0 - smoothstep(0.0, 0.075, vDepth);
    float ripple = 0.55 + 0.45 * sin(t * 1.3 + (p.x + p.y) * 7.0);
    col = mix(col, uFoam, shore * ripple * 0.7);
    col += uFlowAmt * smoothstep(0.8, 1.0, streak) * 0.05 * uFoam;
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

function makeWaterMaterial(flowAmt: number) {
  return new ShaderMaterial({
    uniforms: UniformsUtils.merge([
      UniformsLib.fog,
      {
        uTime: { value: 0 },
        uFlowAmt: { value: flowAmt },
        uShallow: { value: new Color('#a4d2d4') },
        uDeep: { value: new Color('#4f88b9') },
        uFoam: { value: new Color('#f3f6f0') },
        uSky: { value: new Color('#dbe9f6') },
        uSun: { value: new Vector3(13, 21, 12).normalize() },
        /** sun (or moon) glint: colour × strength */
        uSpec: { value: new Color(1, 0.97, 0.9).multiplyScalar(0.5) },
      },
    ]),
    vertexShader: waterVertex,
    fragmentShader: waterFragment,
    fog: true,
    polygonOffset: flowAmt > 0,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
}

const fallVertex = /* glsl */ `
  varying vec2 vUv;
  #include <fog_pars_vertex>
  void main() {
    vUv = uv;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const fallFragment = /* glsl */ `
  uniform float uTime;
  uniform vec3 uTint;
  varying vec2 vUv;
  #include <common>
  #include <fog_pars_fragment>
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  void main() {
    vec2 uv = vUv;
    float s = 0.6 * noise(vec2(uv.x * 16.0, uv.y * 3.0 - uTime * 1.7));
    s += 0.4 * noise(vec2(uv.x * 38.0, uv.y * 6.0 - uTime * 2.6));
    float edge = smoothstep(0.0, 0.2, uv.x) * smoothstep(1.0, 0.8, uv.x);
    float fade = 1.0 - smoothstep(0.45, 1.0, uv.y);
    vec3 col = mix(vec3(0.55, 0.74, 0.86), vec3(0.97, 0.99, 1.0), smoothstep(0.3, 0.8, s));
    float alpha = (0.45 + 0.55 * s) * edge * fade * 0.92;
    gl_FragColor = vec4(col * uTint, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

const mistVertex = /* glsl */ `
  uniform float uTime;
  uniform float uScale;
  attribute vec4 seed;
  varying float vAlpha;
  void main() {
    float life = fract(seed.x + uTime * (0.05 + 0.05 * seed.y));
    vec3 p = position;
    p.y += life * 1.6 * (0.6 + seed.z);
    p.x += sin(seed.w * 6.2832 + uTime * 0.4) * 0.35 * life;
    p.z += cos(seed.w * 6.2832 + uTime * 0.3) * 0.35 * life;
    vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    gl_PointSize = (0.35 + 0.8 * life) * (0.6 + seed.z) * uScale / -mvPosition.z;
    vAlpha = sin(life * 3.14159) * 0.2;
  }
`;

const mistFragment = /* glsl */ `
  uniform vec3 uTint;
  varying float vAlpha;
  #include <common>
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float a = smoothstep(0.5, 0.0, length(c)) * vAlpha;
    gl_FragColor = vec4(uTint, a);
    #include <colorspace_fragment>
  }
`;

// ───────── geometry ─────────

function finish(geo: BufferGeometry, pos: number[], idx: number[], extra: Record<string, [number[], number]>) {
  geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  for (const [name, [data, size]] of Object.entries(extra)) {
    geo.setAttribute(name, new BufferAttribute(new Float32Array(data), size));
  }
  geo.setIndex(idx);
  geo.computeBoundingSphere();
  return geo;
}

function buildLake() {
  const rings = 26;
  const segs = 72;
  const depth: number[] = [];
  const flow: number[] = [0, 0];
  const s = Math.sin(LAKE.rot);
  const c = Math.cos(LAKE.rot);
  const put = (x: number, z: number) => {
    depth.push(WATER_Y - heightAt(x, z));
    return [x, WATER_Y, z];
  };
  const pos: number[] = put(LAKE.x, LAKE.z);
  for (let i = 1; i <= rings; i++) {
    const e = (i / rings) * 1.12;
    for (let j = 0; j < segs; j++) {
      const phi = (j / segs) * TAU;
      const u = LAKE.a * e * Math.cos(phi);
      const v = LAKE.b * e * Math.sin(phi);
      pos.push(...put(LAKE.x + u * s + v * c, LAKE.z + u * c - v * s));
      flow.push(0, 0);
    }
  }
  const idx: number[] = [];
  for (let j = 0; j < segs; j++) idx.push(0, 1 + j, 1 + ((j + 1) % segs));
  for (let i = 1; i < rings; i++) {
    const a = 1 + (i - 1) * segs;
    const b = 1 + i * segs;
    for (let j = 0; j < segs; j++) {
      const j1 = (j + 1) % segs;
      idx.push(a + j, b + j, b + j1, a + j, b + j1, a + j1);
    }
  }
  const geo = finish(new BufferGeometry(), pos, idx, { depth: [depth, 1], flow: [flow, 2] });
  return orientUp(geo);
}

function buildRiver() {
  // Follow the stream from the lake to just past the edge of the island.
  const pts: [number, number][] = [];
  for (const p of RIVER) {
    pts.push(p);
    if (Math.hypot(p[0] - WATERFALL.x, p[1] - WATERFALL.z) < 0.25 || p[0] > WATERFALL.x) break;
  }
  pts.push([WATERFALL.x + WATERFALL.dirX * 0.06, WATERFALL.z + WATERFALL.dirZ * 0.06]);
  const across = [-0.62, -0.3, 0, 0.3, 0.62];
  const pos: number[] = [];
  const depth: number[] = [];
  const flow: number[] = [];
  const idx: number[] = [];
  let along = 0;
  pts.forEach(([x, z], i) => {
    if (i > 0) along += Math.hypot(x - pts[i - 1][0], z - pts[i - 1][1]);
    const [px, pz] = pts[Math.max(0, i - 1)];
    const [nx, nz] = pts[Math.min(pts.length - 1, i + 1)];
    const len = Math.hypot(nx - px, nz - pz) || 1;
    const sx = (nz - pz) / len;
    const sz = -(nx - px) / len;
    for (const o of across) {
      const vx = x + sx * o;
      const vz = z + sz * o;
      pos.push(vx, WATER_Y, vz);
      depth.push(Math.max(0, WATER_Y - heightAt(vx, vz)));
      flow.push(along, o);
    }
  });
  const m = across.length;
  for (let i = 0; i < pts.length - 1; i++) {
    for (let k = 0; k < m - 1; k++) {
      const a = i * m + k;
      const b = (i + 1) * m + k;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  return orientUp(finish(new BufferGeometry(), pos, idx, { depth: [depth, 1], flow: [flow, 2] }));
}

/** Flip triangles if needed so the surface faces the sky. */
function orientUp(geo: BufferGeometry) {
  const p = geo.getAttribute('position');
  const idx = geo.getIndex()!;
  const a = new Vector3().fromBufferAttribute(p, idx.getX(0));
  const b = new Vector3().fromBufferAttribute(p, idx.getX(1));
  const c = new Vector3().fromBufferAttribute(p, idx.getX(2));
  const n = b.sub(a).cross(c.sub(a));
  if (n.y < 0) {
    const arr = idx.array as Uint16Array | Uint32Array;
    for (let i = 0; i < arr.length; i += 3) [arr[i + 1], arr[i + 2]] = [arr[i + 2], arr[i + 1]];
    idx.needsUpdate = true;
  }
  return geo;
}

function buildFall() {
  const rows = 28;
  const cols = 6;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const { x: x0, z: z0, dirX, dirZ } = WATERFALL;
  const sideX = dirZ;
  const sideZ = -dirX;
  for (let i = 0; i <= rows; i++) {
    const t = i / rows;
    const drop = t * 6.4;
    const out = 0.05 + 0.44 * Math.sqrt(drop);
    const width = 0.4 + 0.22 * t;
    for (let j = 0; j <= cols; j++) {
      const u = j / cols;
      const o = (u - 0.5) * 2 * width;
      const bulge = 0.08 * (1 - (2 * u - 1) ** 2);
      pos.push(x0 + dirX * (out + bulge) + sideX * o, WATER_Y - 0.01 - drop, z0 + dirZ * (out + bulge) + sideZ * o);
      uv.push(u, t);
    }
  }
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      const a = i * (cols + 1) + j;
      const b = a + cols + 1;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  return finish(new BufferGeometry(), pos, idx, { uv: [uv, 2] });
}

function buildMist() {
  const rand = rng(41);
  const n = 46;
  const pos: number[] = [];
  const seed: number[] = [];
  const { x: x0, z: z0, dirX, dirZ } = WATERFALL;
  for (let i = 0; i < n; i++) {
    // Most of the spray hangs low where the water thins out; a little at the lip.
    const low = i > 8;
    const drop = low ? 3.6 + rand() * 2.4 : rand() * 0.3;
    const out = 0.1 + 0.44 * Math.sqrt(drop) + (rand() - 0.5) * 0.4;
    const side = (rand() - 0.5) * (low ? 1.4 : 0.8);
    pos.push(x0 + dirX * out + dirZ * side, WATER_Y - drop, z0 + dirZ * out - dirX * side);
    seed.push(rand(), rand(), rand(), rand());
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute('seed', new BufferAttribute(new Float32Array(seed), 4));
  geo.computeBoundingSphere();
  return geo;
}

// ───────── component ─────────

export const Water = memo(function Water({ animate }: { animate: boolean }) {
  const lakeMat = useMemo(() => makeWaterMaterial(0), []);
  const riverMat = useMemo(() => makeWaterMaterial(1), []);
  const fallMat = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: UniformsUtils.merge([UniformsLib.fog, { uTime: { value: 0 }, uTint: { value: new Color(1, 1, 1) } }]),
        vertexShader: fallVertex,
        fragmentShader: fallFragment,
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        fog: true,
      }),
    [],
  );
  const mistMat = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uScale: { value: 400 }, uTint: { value: new Color(1, 1, 1) } },
        vertexShader: mistVertex,
        fragmentShader: mistFragment,
        transparent: true,
        depthWrite: false,
      }),
    [],
  );
  const lake = useMemo(buildLake, []);
  const river = useMemo(buildRiver, []);
  const fall = useMemo(buildFall, []);
  const mist = useMemo(buildMist, []);

  useEffect(
    () => () => {
      for (const m of [lakeMat, riverMat, fallMat, mistMat]) m.dispose();
      for (const g of [lake, river, fall, mist]) g.dispose();
    },
    [lakeMat, riverMat, fallMat, mistMat, lake, river, fall, mist],
  );

  const applied = useRef(0);

  useFrame((state) => {
    const fov = (state.camera as PerspectiveCamera).fov ?? 35;
    mistMat.uniforms.uScale.value = (state.size.height * state.viewport.dpr * 0.5) / Math.tan((fov * Math.PI) / 360);
    // Time of day: reflections, depth colours, the sun's (or moon's) glint, and a dimmer waterfall at night.
    if (applied.current !== environment.version) {
      applied.current = environment.version;
      const { water, light } = environment.values;
      const [x, y, z] = lightDirection(light.az, Math.max(light.el, 5));
      for (const m of [lakeMat, riverMat]) {
        const u = m.uniforms;
        u.uShallow.value.set(water.shallow);
        u.uDeep.value.set(water.deep);
        u.uFoam.value.set(water.foam);
        u.uSky.value.set(water.sky);
        u.uSpec.value.set(water.spec).multiplyScalar(water.specStrength);
        u.uSun.value.set(x, y, z);
      }
      fallMat.uniforms.uTint.value.set(water.fallTint);
      mistMat.uniforms.uTint.value.set(water.fallTint);
    }
    if (!animate) return;
    const t = state.clock.elapsedTime;
    lakeMat.uniforms.uTime.value = t;
    riverMat.uniforms.uTime.value = t;
    fallMat.uniforms.uTime.value = t;
    mistMat.uniforms.uTime.value = t;
  });

  return (
    <group>
      <mesh geometry={lake} material={lakeMat} />
      <mesh geometry={river} material={riverMat} />
      <mesh geometry={fall} material={fallMat} renderOrder={3} />
      <points geometry={mist} material={mistMat} renderOrder={4} />
    </group>
  );
});
