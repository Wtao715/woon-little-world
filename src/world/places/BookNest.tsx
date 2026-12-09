// A cozy bookshop built into a big tree, with a nest on top and books in the windows.
const BOOKS = ['#4A7FC1', '#E8B86D', '#7FA77A', '#D98C7A', '#9B8CC4'];

function BookWindow({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <path d="M0 -20 V-46 a12 12 0 0 1 24 0 V-20 Z" fill="#FBF1D9" />
      {BOOKS.slice(0, 4).map((c, i) => (
        <rect key={c} x={3.5 + i * 4.4} y={-33 + (i % 2) * 2} width={3.8} height={12 - (i % 2) * 2} fill={c} strokeWidth={0.8} />
      ))}
      <path d="M2 -21 H22" fill="none" strokeWidth={1.2} />
    </g>
  );
}

export function BookNestArt() {
  return (
    <g>
      <ellipse className="shadow" cx={14} cy={5} rx={110} ry={19} />
      <g className="ink">
        {/* back canopy */}
        <circle cx={-62} cy={-146} r={42} fill="#7FA77A" />
        <circle cx={62} cy={-148} r={44} fill="#7FA77A" />
        <circle cx={0} cy={-186} r={52} fill="#7FA77A" />
        {/* front canopy */}
        <circle cx={-34} cy={-170} r={36} fill="#A8C99B" />
        <circle cx={32} cy={-176} r={38} fill="#A8C99B" />
        <circle cx={-72} cy={-118} r={26} fill="#A8C99B" />
        <circle cx={74} cy={-120} r={27} fill="#A8C99B" />
        {/* nest */}
        <ellipse cx={6} cy={-236} rx={13} ry={9} fill="#F6F0E1" />
        <ellipse cx={20} cy={-234} rx={10} ry={8} fill="#EEE3CB" />
        <path d="M-20 -232 Q8 -214 36 -232 L32 -224 Q8 -208 -16 -224 Z" fill="#B9875A" />
        <path d="M-14 -227 L30 -229 M-10 -221 L26 -224" fill="none" stroke="#8C6A4F" strokeWidth={1.1} />
        {/* trunk */}
        <path d="M-60 0 C-48 -22 -44 -62 -40 -106 L40 -106 C44 -62 48 -22 60 0 Z" fill="#C9A27E" />
        <path d="M-40 -106 C-48 -118 -60 -124 -70 -124 M40 -106 C50 -120 62 -124 72 -124" fill="none" strokeWidth={3} stroke="#B9875A" />
        <path d="M-60 0 C-66 2 -72 2 -76 0 M60 0 C66 2 72 2 76 0" fill="none" />
        {/* sign */}
        <path d="M-24 -104 V-96 M24 -104 V-96" fill="none" strokeWidth={1.2} />
        <rect x={-38} y={-97} width={76} height={22} rx={5} fill="#F6F0E1" />
        <text x={0} y={-81} textAnchor="middle" className="shop-sign" stroke="none">
          BookNest
        </text>
        {/* windows + door */}
        <BookWindow x={-44} />
        <BookWindow x={20} />
        <path d="M-12 0 V-34 a12 12 0 0 1 24 0 V0 Z" fill="#9B7653" />
        <circle cx={6} cy={-16} r={1.8} fill="#F6F0E1" stroke="none" />
        {/* book stack */}
        <rect x={44} y={-7} width={20} height={7} rx={1.5} fill="#4A7FC1" />
        <rect x={46} y={-13} width={17} height={6} rx={1.5} fill="#E8B86D" />
        <rect x={45} y={-18} width={18} height={5} rx={1.5} fill="#7FA77A" />
      </g>
      {/* pages that flutter on hover */}
      <g className="pages">
        <path className="page p1" d="M60 -40 l12 -4 l2 9 l-12 4 Z" />
        <path className="page p2" d="M70 -60 l10 -5 l3 8 l-10 5 Z" />
        <path className="page p3" d="M52 -70 l9 -2 l1 8 l-9 2 Z" />
      </g>
    </g>
  );
}
