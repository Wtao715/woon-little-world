import { memo } from 'react';

// Purely decorative life: drifting clouds, bobbing boats, birds and wave marks.
function Cloud({ scale = 1 }: { scale?: number }) {
  return (
    <g transform={`scale(${scale})`}>
      <ellipse cx={0} cy={0} rx={62} ry={18} />
      <circle cx={-22} cy={-10} r={20} />
      <circle cx={10} cy={-18} r={26} />
      <circle cx={36} cy={-6} r={16} />
    </g>
  );
}

function Boat({ color }: { color: string }) {
  return (
    <g className="ink">
      <path d="M-26 0 L26 0 L18 10 L-18 10 Z" fill="#F6F0E1" />
      <path d="M0 -2 V-40" fill="none" />
      <path d="M2 -38 L24 -6 L2 -6 Z" fill={color} />
      <path d="M-2 -32 L-18 -6 L-2 -6 Z" fill="#F6F0E1" />
    </g>
  );
}

const WAVES: [number, number][] = [
  [120, 220], [260, 140], [1380, 120], [1560, 420], [1540, 760], [1260, 900], [560, 930],
  [120, 860], [60, 620], [1000, 960], [700, 90], [380, 960],
];

export const Ambient = memo(function Ambient() {
  return (
    <g aria-hidden="true" pointerEvents="none">
      <g className="waves">
        {WAVES.map(([x, y], i) => (
          <path
            key={i}
            className="wave"
            style={{ animationDelay: `${i * -0.7}s` }}
            d={`M${x} ${y} q8 -6 16 0 q8 6 16 0`}
          />
        ))}
      </g>
      <g transform="translate(120 330)">
        <g className="boat" style={{ animationDelay: '-1s' }}>
          <Boat color="#4A7FC1" />
        </g>
      </g>
      <g transform="translate(1430 880)">
        <g className="boat boat-slow">
          <Boat color="#E8B86D" />
        </g>
      </g>
      <g transform="translate(640 150)">
        <g className="birds">
          <path d="M0 0 q6 -6 12 0 q6 -6 12 0" />
          <path d="M30 -16 q5 -5 10 0 q5 -5 10 0" />
          <path d="M-24 -22 q5 -5 10 0 q5 -5 10 0" />
        </g>
      </g>
      {/* CSS animations own `transform`, so positioning lives on a wrapper group. */}
      <g className="clouds">
        <g transform="translate(0 70)"><g className="cloud c1"><Cloud /></g></g>
        <g transform="translate(0 150)"><g className="cloud c2"><Cloud scale={0.7} /></g></g>
        <g transform="translate(0 40)"><g className="cloud c3"><Cloud scale={0.85} /></g></g>
      </g>
    </g>
  );
});
