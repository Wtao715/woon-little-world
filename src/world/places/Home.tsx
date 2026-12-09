// A small cottage with a chimney and slow smoke. Origin = front door on the ground.
export function HomeArt() {
  return (
    <g>
      <ellipse className="shadow" cx={16} cy={4} rx={104} ry={18} />
      <g className="smoke">
        <circle cx={63} cy={-166} r={6} />
        <circle cx={67} cy={-166} r={8} />
        <circle cx={60} cy={-166} r={5} />
      </g>
      <g className="ink">
        {/* side wall */}
        <path d="M40 0 L84 -22 L84 -100 L40 -78 Z" fill="#E4D9C1" />
        <path d="M54 -46 L72 -55 L72 -76 L54 -67 Z" fill="#CFE3F5" />
        {/* front wall + gable */}
        <rect x={-62} y={-78} width={102} height={78} fill="#F6F0E1" />
        <path d="M-70 -76 L-11 -132 L48 -76 Z" fill="#F6F0E1" />
        {/* roof */}
        <path d="M-11 -132 L33 -154 L92 -98 L48 -76 Z" fill="#4A7FC1" />
        <path d="M-74 -72 L-11 -134 L50 -72" fill="none" stroke="#3B6AA6" strokeWidth={4} strokeLinecap="round" />
        {/* chimney */}
        <rect x={56} y={-150} width={14} height={30} fill="#D9CDB3" />
        <rect x={53} y={-155} width={20} height={6} rx={1.5} fill="#E4D9C1" />
        {/* gable window */}
        <circle cx={-11} cy={-100} r={9} fill="#CFE3F5" />
        <path d="M-20 -100 H-2 M-11 -109 V-91" fill="none" strokeWidth={1.1} />
        {/* windows */}
        <rect x={-54} y={-60} width={24} height={22} rx={2} fill="#CFE3F5" />
        <path d="M-42 -60 V-38 M-54 -49 H-30" fill="none" strokeWidth={1.1} />
        <rect x={13} y={-60} width={20} height={22} rx={2} fill="#CFE3F5" />
        <path d="M23 -60 V-38" fill="none" strokeWidth={1.1} />
        <rect x={-58} y={-38} width={32} height={6} rx={2} fill="#A8C99B" />
        {/* door */}
        <path d="M-21 0 V-32 a11 11 0 0 1 22 0 V0 Z" fill="#4A7FC1" />
        <circle cx={-4} cy={-15} r={1.8} fill="#F6F0E1" stroke="none" />
        <rect x={-27} y={-2} width={34} height={5} rx={2} fill="#EADFC8" />
        {/* shrubs */}
        <circle cx={-76} cy={-7} r={12} fill="#A8C99B" />
        <circle cx={-61} cy={-3} r={9} fill="#7FA77A" />
        <circle cx={92} cy={-24} r={10} fill="#A8C99B" />
      </g>
    </g>
  );
}
