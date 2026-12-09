import { skillBeds } from '../../data/skills';

// Raised flower beds, one per skill category. The flowers sway gently.
const SLOTS: [number, number][] = [
  [-102, -58], [-36, -62], [30, -60], [96, -56],
  [-70, -14], [0, -12], [70, -14],
];

function Bed({ x, y, color, index }: { x: number; y: number; color: string; index: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="ink">
        <path d="M-26 0 L18 0 L28 -10 L-16 -10 Z" fill="#B99A78" />
        <path d="M-26 0 L18 0 L18 8 L-26 8 Z" fill="#D9C2A0" />
        <path d="M18 0 L28 -10 L28 -2 L18 8 Z" fill="#C9AE8A" />
      </g>
      {[-14, 0, 14].map((fx, i) => (
        <g key={fx} transform={`translate(${fx} -5)`}>
          <g className="flower" style={{ animationDelay: `${(index * 3 + i) * -0.45}s` }}>
            <path d={`M0 0 V-${16 + (i % 2) * 6}`} stroke="#7FA77A" strokeWidth={1.8} fill="none" />
            <circle cx={0} cy={-(16 + (i % 2) * 6)} r={5.2} fill={color} stroke="#2B3A55" strokeWidth={1.1} />
            <circle cx={0} cy={-(16 + (i % 2) * 6)} r={1.8} fill="#F6F0E1" />
            <path d={`M0 -8 q5 -3 7 -8`} stroke="#7FA77A" strokeWidth={1.4} fill="none" />
          </g>
        </g>
      ))}
    </g>
  );
}

export function SkillGardenArt() {
  return (
    <g>
      <ellipse cx={0} cy={-30} rx={150} ry={50} fill="#BFD8AE" stroke="#2B3A55" strokeWidth={1.2} strokeDasharray="2 5" />
      {/* garden arch */}
      <g className="ink">
        <path d="M-150 -6 V-58 a22 22 0 0 1 44 0 V-6" fill="none" stroke="#B9875A" strokeWidth={5} />
        <path d="M-150 -6 V-58 a22 22 0 0 1 44 0 V-6" fill="none" strokeWidth={1} />
        <circle cx={-146} cy={-64} r={6} fill="#D98C7A" />
        <circle cx={-128} cy={-80} r={6} fill="#E8B86D" />
        <circle cx={-110} cy={-64} r={6} fill="#9B8CC4" />
      </g>
      {skillBeds.map((bed, i) => (
        <Bed key={bed.id} x={SLOTS[i][0]} y={SLOTS[i][1]} color={bed.color} index={i} />
      ))}
      {/* watering can */}
      <g className="ink" transform="translate(124 -12)">
        <path d="M-8 0 H8 L10 -14 H-10 Z" fill="#4A7FC1" />
        <path d="M10 -10 L20 -18" fill="none" strokeWidth={2} />
        <path d="M-6 -14 a6 6 0 0 1 12 0" fill="none" />
      </g>
    </g>
  );
}
