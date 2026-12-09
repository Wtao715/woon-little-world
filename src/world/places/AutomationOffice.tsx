// A tidy office with turning gears on the roof and a spreadsheet-grid window.
function Gear({ r, teeth, className }: { r: number; teeth: number; className: string }) {
  return (
    <g className={className}>
      {Array.from({ length: teeth }, (_, i) => (
        <rect
          key={i}
          x={-r * 0.22}
          y={-r - r * 0.32}
          width={r * 0.44}
          height={r * 0.5}
          rx={1.5}
          fill="#7FA77A"
          transform={`rotate(${(360 / teeth) * i})`}
        />
      ))}
      <circle r={r} fill="#7FA77A" />
      <circle r={r * 0.38} fill="#F6F0E1" />
    </g>
  );
}

export function AutomationOfficeArt() {
  return (
    <g>
      <ellipse className="shadow" cx={12} cy={4} rx={104} ry={18} />
      <g className="ink">
        {/* gears on the roof */}
        <path d="M-6 -122 V-132 M20 -122 V-130" fill="none" />
        <g transform="translate(-6 -148)">
          <Gear r={15} teeth={8} className="gear gear-a" />
        </g>
        <g transform="translate(20.5 -139)">
          <Gear r={9.5} teeth={7} className="gear gear-b" />
        </g>
        {/* side */}
        <path d="M36 0 L74 -20 L74 -122 L36 -102 Z" fill="#DCE7D8" />
        <path d="M46 -50 L64 -59 L64 -84 L46 -75 Z" fill="#CFE3F5" />
        {/* front */}
        <rect x={-66} y={-102} width={102} height={102} fill="#F6F0E1" />
        <path d="M-66 -102 L36 -102 L74 -122 L-28 -122 Z" fill="#E6EEE2" />
        {/* spreadsheet window */}
        <rect x={-56} y={-90} width={82} height={50} rx={3} fill="#F1F7EE" />
        <rect x={-56} y={-90} width={82} height={12} rx={2} fill="#A8C99B" />
        <g className="cells" stroke="none">
          <rect className="cell c1" x={-36} y={-78} width={20} height={12} />
          <rect className="cell c2" x={-16} y={-66} width={20} height={12} />
          <rect className="cell c3" x={4} y={-54} width={22} height={14} />
        </g>
        <path d="M-36 -90 V-40 M-16 -90 V-40 M4 -90 V-40 M-56 -66 H26 M-56 -54 H26" fill="none" strokeWidth={0.9} />
        <rect x={-56} y={-90} width={82} height={50} rx={3} fill="none" />
        {/* lower window + door */}
        <rect x={-56} y={-30} width={42} height={18} rx={2} fill="#CFE3F5" />
        <path d="M-35 -30 V-12" fill="none" strokeWidth={1.1} />
        <rect x={4} y={-34} width={22} height={34} rx={2} fill="#7FA77A" />
        <circle cx={21} cy={-16} r={1.8} fill="#F6F0E1" stroke="none" />
        <rect x={-2} y={-2} width={34} height={5} rx={2} fill="#EADFC8" />
        <circle cx={-74} cy={-8} r={11} fill="#A8C99B" />
      </g>
    </g>
  );
}
