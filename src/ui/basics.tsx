import type { ReactNode } from 'react';
import { skillById } from '../data/skills';
import type { FlowNode } from '../data/projects';

/** A tech chip. When `onSelect` is given it becomes a button that jumps to the Skill Garden. */
export function Chip({ skillId, onSelect, active }: { skillId: string; onSelect?: (id: string) => void; active?: boolean }) {
  const skill = skillById[skillId];
  const name = skill?.name ?? skillId;
  const color = skill?.bed.color ?? '#8A9BB0';
  const style = { ['--chip' as string]: color };
  if (!onSelect) {
    return (
      <span className="chip" style={style}>
        <i aria-hidden="true" />
        {name}
      </span>
    );
  }
  return (
    <button
      type="button"
      className={`chip chip-btn${active ? ' is-active' : ''}`}
      style={style}
      onClick={() => onSelect(skillId)}
      aria-pressed={active}
      title={`See ${name} in the Skill Garden`}
    >
      <i aria-hidden="true" />
      {name}
    </button>
  );
}

export function Pending({ children = 'Details pending' }: { children?: ReactNode }) {
  return <span className="pending-tag">{children}</span>;
}

export function Section({ title, children, aside }: { title: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="view-section">
      <div className="section-head">
        <h3>{title}</h3>
        {aside}
      </div>
      {children}
    </section>
  );
}

/** Vertical flow diagram; an array inside `nodes` renders as parallel branches. */
export function FlowDiagram({ title, nodes }: { title: string; nodes: (FlowNode | FlowNode[])[] }) {
  return (
    <figure className="flow">
      <figcaption>{title}</figcaption>
      <ol>
        {nodes.map((n, i) => (
          <li key={i} className={Array.isArray(n) ? 'flow-branch' : undefined}>
            {(Array.isArray(n) ? n : [n]).map((node) => (
              <div className="flow-node" key={node.label}>
                <strong>{node.label}</strong>
                {node.sub && <span>{node.sub}</span>}
              </div>
            ))}
          </li>
        ))}
      </ol>
    </figure>
  );
}

export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[name]}
    </svg>
  );
}

export type IconName = keyof typeof ICONS;
const ICONS = {
  arrowLeft: <path d="M15 18l-6-6 6-6" />,
  arrowRight: <path d="M9 18l6-6-6-6" />,
  close: <path d="M18 6L6 18M6 6l12 12" />,
  compass: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M15.5 8.5l-2 5-5 2 2-5z" />
    </>
  ),
  mail: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 7l9 6 9-6" />
    </>
  ),
  phone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2" />,
  github: <path d="M9 19c-4 1.5-4-2-6-2.5m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 00-1.3-3.2 4.2 4.2 0 00-.1-3.2s-1-.3-3.4 1.3a11.6 11.6 0 00-6 0C6.8 2.3 5.8 2.6 5.8 2.6a4.2 4.2 0 00-.1 3.2A4.6 4.6 0 004.4 9c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21" />,
  linkedin: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="3" />
      <path d="M8 10v7M8 7v.01M12 17v-4a2 2 0 014 0v4M12 10v7" />
    </>
  ),
  copy: (
    <>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15V6a2 2 0 012-2h9" />
    </>
  ),
  check: <path d="M5 12l5 5L20 7" />,
  download: <path d="M12 4v11m0 0l-4-4m4 4l4-4M5 20h14" />,
  external: <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5" />,
  shield: <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />,
  star: <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />,
  cap: (
    <>
      <path d="M2 9l10-5 10 5-10 5z" />
      <path d="M6 11v5c3 2 9 2 12 0v-5" />
    </>
  ),
  briefcase: (
    <>
      <rect x="3" y="7" width="18" height="13" rx="2" />
      <path d="M9 7V5a2 2 0 012-2h2a2 2 0 012 2v2M3 13h18" />
    </>
  ),
  chevronDown: <path d="M6 9l6 6 6-6" />,
  expand: <path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" />,
  play: <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />,
  pause: (
    <>
      <rect x="6.5" y="5" width="3.6" height="14" rx="1" fill="currentColor" stroke="none" />
      <rect x="13.9" y="5" width="3.6" height="14" rx="1" fill="currentColor" stroke="none" />
    </>
  ),
  restart: (
    <>
      <path d="M4 4.5v5h5" />
      <path d="M5.1 14.5a7.5 7.5 0 101.8-7.7L4 9.5" />
    </>
  ),
  sparkle: <path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6" />,
  // time of day
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  sunrise: (
    <>
      <path d="M3 19h18M7 19a5 5 0 0110 0M4.8 14.2l1.5 1M19.2 14.2l-1.5 1" />
      <path d="M12 3.5v6.5M9.3 6.2L12 3.5l2.7 2.7" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4" />
    </>
  ),
  sunHigh: (
    <>
      <circle cx="12" cy="12" r="4.6" fill="currentColor" />
      <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />
    </>
  ),
  sunset: (
    <>
      <path d="M3 19h18M7 19a5 5 0 0110 0M4.8 14.2l1.5 1M19.2 14.2l-1.5 1" />
      <path d="M12 3.5v6.5M9.3 7.3L12 10l2.7-2.7" />
    </>
  ),
  moon: <path d="M19.5 14.6A8 8 0 019.4 4.5a8 8 0 1010.1 10.1z" />,
};
