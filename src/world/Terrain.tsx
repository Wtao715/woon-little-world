import { memo } from 'react';

const ISLAND =
  'M180 560 C140 420 300 250 520 230 C700 210 820 150 1000 170 C1220 190 1420 300 1440 470 ' +
  'C1460 640 1330 760 1120 790 C980 810 900 800 820 820 C640 850 420 830 300 760 C210 710 190 640 180 560 Z';

// Path stops: dock → each place's front door, in tour order.
const PATH_POINTS: [number, number][] = [
  [258, 740], [322, 614], [470, 520], [634, 404], [800, 330], [980, 344], [1140, 410],
  [1255, 506], [1150, 640], [1045, 684], [880, 690], [700, 702], [790, 760], [868, 790],
];

/** Catmull-Rom → cubic Bézier for a smooth winding path. */
function smoothPath(pts: [number, number][]) {
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0]} ${p2[1]}`;
  }
  return d;
}
const PATH_D = smoothPath(PATH_POINTS);

const TREES: [number, number, number][] = [
  [440, 330, 1], [492, 292, 0.85], [790, 232, 1], [1150, 252, 0.95], [1385, 620, 1],
  [1300, 705, 0.85], [470, 762, 1], [560, 520, 0.8], [1165, 625, 0.75], [232, 520, 0.85],
  [380, 420, 0.7], [880, 250, 0.7], [1330, 360, 0.8],
];

const FLOWERS: [number, number, string][] = [
  [420, 560, '#E8B86D'], [432, 570, '#F6F0E1'], [760, 610, '#D98C7A'], [772, 618, '#F6F0E1'],
  [1080, 470, '#E8B86D'], [1300, 600, '#9B8CC4'], [600, 790, '#E8B86D'], [970, 760, '#F6F0E1'],
  [720, 300, '#D98C7A'], [1200, 740, '#E8B86D'], [300, 680, '#F6F0E1'], [940, 470, '#9B8CC4'],
];

function Tree({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} className="tree">
      <ellipse cx={6} cy={2} rx={26} ry={7} className="shadow" />
      <g className="ink">
        <rect x={-3.5} y={-22} width={7} height={22} fill="#B9875A" />
        <circle cx={0} cy={-38} r={22} fill="#7FA77A" />
        <circle cx={-8} cy={-44} r={12} fill="#A8C99B" stroke="none" />
      </g>
    </g>
  );
}

export const Terrain = memo(function Terrain() {
  return (
    <g aria-hidden="true">
      {/* sea */}
      <rect x={-3000} y={-3000} width={7600} height={7000} fill="#BFD9F2" className="sea" />
      <ellipse cx={810} cy={520} rx={900} ry={520} fill="#C9E0F5" className="sea-light" />
      {/* island: foam, cliff edge, beach, grass */}
      <path d={ISLAND} fill="none" stroke="#E4F0FB" strokeWidth={70} strokeLinejoin="round" className="foam" />
      <path d={ISLAND} transform="translate(0 16)" fill="#C9B48F" stroke="#C9B48F" strokeWidth={44} strokeLinejoin="round" />
      <path d={ISLAND} fill="#EADFC8" stroke="#EADFC8" strokeWidth={44} strokeLinejoin="round" />
      <path d={ISLAND} fill="#A8C99B" stroke="#2B3A55" strokeWidth={1.4} strokeOpacity={0.35} />
      {/* soft hills */}
      <ellipse cx={500} cy={450} rx={130} ry={52} fill="#B5D3A8" />
      <ellipse cx={1150} cy={420} rx={120} ry={46} fill="#B5D3A8" />
      <ellipse cx={920} cy={730} rx={150} ry={40} fill="#B5D3A8" />
      {/* pond */}
      <ellipse cx={832} cy={548} rx={74} ry={28} fill="#9CC3EA" stroke="#2B3A55" strokeWidth={1.3} strokeOpacity={0.5} />
      <path d="M800 544 q10 -4 20 0 M840 556 q8 -3 16 0" stroke="#E4F0FB" strokeWidth={2} fill="none" strokeLinecap="round" className="shimmer" />
      {/* walking path */}
      <path d={PATH_D} fill="none" stroke="#D9C9A6" strokeWidth={30} strokeLinecap="round" strokeLinejoin="round" />
      <path d={PATH_D} fill="none" stroke="#F6F0E1" strokeWidth={24} strokeLinecap="round" strokeLinejoin="round" />
      <path d={PATH_D} fill="none" stroke="#E6D9BC" strokeWidth={2} strokeDasharray="2 18" strokeLinecap="round" />
      {/* arrival dock */}
      <g className="ink">
        <path d="M246 728 L272 744 L214 824 L188 808 Z" fill="#D9C2A0" />
        <path d="M232 748 L258 764 M218 768 L244 784 M204 788 L230 804" stroke="#B99A78" fill="none" strokeWidth={1} />
      </g>
      {/* flowers + trees */}
      {FLOWERS.map(([x, y, c], i) => (
        <circle key={i} cx={x} cy={y} r={3.4} fill={c} stroke="#2B3A55" strokeWidth={0.8} strokeOpacity={0.6} />
      ))}
      {TREES.map(([x, y, s]) => (
        <Tree key={`${x}-${y}`} x={x} y={y} s={s} />
      ))}
      {/* rocks */}
      <g className="ink" strokeOpacity={0.6}>
        <ellipse cx={1468} cy={560} rx={14} ry={7} fill="#C9D3DE" />
        <ellipse cx={1486} cy={566} rx={8} ry={4.5} fill="#DCE3EA" />
        <ellipse cx={150} cy={430} rx={12} ry={6} fill="#C9D3DE" />
      </g>
      {/* lighthouse islet (decorative) */}
      <g transform="translate(1500 210)" className="ink">
        <ellipse cx={0} cy={6} rx={56} ry={16} fill="#EADFC8" />
        <ellipse cx={0} cy={2} rx={46} ry={11} fill="#A8C99B" strokeOpacity={0.4} />
        <path d="M-12 0 L-8 -66 L8 -66 L12 0 Z" fill="#F6F0E1" />
        <path d="M-10.6 -22 L10.6 -22 L10 -34 L-10 -34 Z M-9.4 -46 L9.4 -46 L9 -56 L-9 -56 Z" fill="#4A7FC1" />
        <rect x={-10} y={-80} width={20} height={14} rx={2} fill="#FFF3D6" className="lamp" />
        <path d="M-13 -80 L0 -92 L13 -80 Z" fill="#4A7FC1" />
      </g>
    </g>
  );
});
