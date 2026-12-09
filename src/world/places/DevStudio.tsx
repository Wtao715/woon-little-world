// A glass-front workshop with softly glowing monitors and a </> sign on the roof.
export function DevStudioArt() {
  return (
    <g>
      <ellipse className="shadow" cx={12} cy={4} rx={116} ry={19} />
      <g className="ink">
        {/* sign on the roof */}
        <path d="M-4 -116 V-128 M26 -116 V-128" fill="none" />
        <rect x={-22} y={-152} width={64} height={28} rx={7} fill="#4A7FC1" />
        <text x={10} y={-132.5} textAnchor="middle" className="code-sign" stroke="none">
          {'</>'}
        </text>
        {/* side */}
        <path d="M50 0 L96 -24 L96 -116 L50 -92 Z" fill="#DCE5EE" />
        <path d="M60 -42 L86 -55 L86 -82 L60 -69 Z" fill="#CFE3F5" />
        {/* front */}
        <rect x={-84} y={-92} width={134} height={92} fill="#F6F0E1" />
        <path d="M-84 -92 L50 -92 L96 -116 L-38 -116 Z" fill="#E8EEF4" />
        {/* glass front */}
        <rect x={-74} y={-82} width={114} height={50} rx={3} fill="#CFE3F5" />
        <path d="M-36 -82 V-32 M2 -82 V-32" fill="none" strokeWidth={1.1} />
        {/* monitors */}
        <g className="monitors">
          <rect className="screen s1" x={-66} y={-62} width={22} height={15} rx={2} fill="#FFF3D6" />
          <rect className="screen s2" x={-27} y={-64} width={24} height={17} rx={2} fill="#FFF3D6" />
          <rect className="screen s3" x={12} y={-62} width={20} height={15} rx={2} fill="#FFF3D6" />
        </g>
        <path d="M-72 -44 H38" fill="none" strokeWidth={1.2} />
        {/* door + plants */}
        <rect x={12} y={-28} width={24} height={28} rx={2} fill="#4A7FC1" />
        <rect x={-74} y={-24} width={70} height={14} rx={3} fill="#E3E9F0" />
        <rect x={-60} y={-7} width={14} height={7} fill="#EADFC8" />
        <circle cx={-53} cy={-14} r={8} fill="#A8C99B" />
        <rect x={64} y={-36} width={12} height={8} fill="#EADFC8" />
      </g>
    </g>
  );
}
