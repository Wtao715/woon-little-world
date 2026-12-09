// A small observatory: a slow-sweeping scanner beam, a dome and a shield emblem.
export function SecurityLabArt() {
  return (
    <g>
      <defs>
        <linearGradient id="beam" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#4A7FC1" stopOpacity="0.45" />
          <stop offset="1" stopColor="#4A7FC1" stopOpacity="0" />
        </linearGradient>
      </defs>
      <ellipse className="shadow" cx={14} cy={6} rx={96} ry={18} />
      <g className="scanner">
        <path d="M0 -116 L-46 -250 L46 -250 Z" fill="url(#beam)" />
      </g>
      <g className="ink">
        {/* base */}
        <path d="M-62 -64 L-62 0 A62 14 0 0 0 62 0 L62 -64 Z" fill="#F6F0E1" />
        <path d="M34 -64 L34 11.7 A62 14 0 0 0 62 0 L62 -64 Z" fill="#E4D9C1" stroke="none" />
        <path d="M-62 -64 L-62 0 A62 14 0 0 0 62 0 L62 -64" fill="none" />
        <ellipse cx={0} cy={-64} rx={62} ry={14} fill="#E4D9C1" />
        {/* dome */}
        <path d="M-56 -66 A56 56 0 0 1 56 -66 Z" fill="#DCE8F5" />
        <path d="M-7 -121 L7 -121 L10 -67 L-10 -67 Z" fill="#4A7FC1" />
        <path d="M24 -113 A56 56 0 0 1 54 -78" fill="none" stroke="#F6F0E1" strokeWidth={3} strokeLinecap="round" />
        {/* antenna */}
        <path d="M34 -104 L46 -134" fill="none" />
        <circle className="blink" cx={46} cy={-136} r={3.5} fill="#E8B86D" />
        {/* shield emblem */}
        <path
          d="M0 -50 L18 -43 V-30 C18 -18 9 -11 0 -7 C-9 -11 -18 -18 -18 -30 V-43 Z"
          fill="#4A7FC1"
        />
        <path d="M-7 -29 L-2 -23 L8 -36" fill="none" stroke="#F6F0E1" strokeWidth={3} strokeLinecap="round" />
        {/* port windows */}
        <circle cx={-40} cy={-34} r={6} fill="#CFE3F5" />
        <circle cx={42} cy={-34} r={6} fill="#CFE3F5" />
        <rect x={-14} y={6} width={28} height={6} rx={2} fill="#EADFC8" />
      </g>
    </g>
  );
}
