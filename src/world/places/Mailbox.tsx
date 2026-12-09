// A post box at the end of a small pier. The flag raises on hover.
export function MailboxArt() {
  return (
    <g>
      <g className="ink">
        {/* pier posts in the water */}
        <rect x={-20} y={10} width={7} height={18} fill="#B99A78" />
        <rect x={28} y={10} width={7} height={18} fill="#B99A78" />
        <rect x={-30} y={-80} width={7} height={18} fill="#B99A78" />
        {/* pier deck */}
        <path d="M-36 -118 L18 -118 L38 16 L-16 16 Z" fill="#D9C2A0" />
        <path d="M-34 -96 L22 -96 M-31 -74 L25 -74 M-28 -52 L28 -52 M-25 -30 L31 -30 M-22 -8 L34 -8" fill="none" strokeWidth={1} stroke="#B99A78" />
        <path d="M-36 -118 L18 -118 L38 16 L-16 16 Z" fill="none" />
        {/* post */}
        <rect x={6} y={-50} width={6} height={46} fill="#B99A78" />
        {/* box */}
        <path d="M24 -50 L32 -56 L32 -80 L24 -74 Z" fill="#3B6AA6" />
        <path d="M-8 -50 V-74 a16 13 0 0 1 32 0 V-50 Z" fill="#4A7FC1" />
        <path d="M24 -74 a16 13 0 0 0 -4 -9 l8 -6 a16 13 0 0 1 4 9 Z" fill="#3B6AA6" />
        <path d="M0 -64 H16" fill="none" stroke="#F6F0E1" strokeWidth={2.4} strokeLinecap="round" />
      </g>
      {/* envelope that peeks out on hover */}
      <g className="envelope">
        <rect x={-4} y={-84} width={20} height={13} rx={1.5} fill="#FFFFFF" stroke="#2B3A55" strokeWidth={1.2} />
        <path d="M-4 -84 L6 -76 L16 -84" fill="none" stroke="#2B3A55" strokeWidth={1.2} />
      </g>
      <g className="flag">
        <rect x={26} y={-90} width={3} height={26} rx={1} fill="#E8B86D" stroke="#2B3A55" strokeWidth={1} />
        <path d="M29 -90 H42 L39 -85 L42 -80 H29 Z" fill="#E8B86D" stroke="#2B3A55" strokeWidth={1} />
      </g>
    </g>
  );
}
