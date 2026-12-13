import type { CSSProperties } from 'react';
import type { ArchLink } from '../../data/architecture';
import type { LinkState } from './model';

type Props = {
  link: ArchLink;
  state: LinkState | undefined;
  quiet: boolean; // something else is emphasised
  on: boolean;
  pressed: boolean;
  animKey: string; // changes per flow step, restarting the packet animation
  onSelect: (id: string) => void;
};

/** The connection between two layers: a request lane (down), a response lane (up) and a selectable label. */
export function ArchitectureConnection({ link, state, quiet, on, pressed, animKey, onSelect }: Props) {
  const mode = state?.mode;
  const cls = `arch-link${mode ? ` is-${mode}` : ''}${quiet && !mode ? ' is-quiet' : ''}`;
  return (
    <div className={cls} style={{ ['--order' as string]: state?.order ?? 0 } as CSSProperties}>
      <span className="arch-link-side is-down">{link.down}</span>
      <span className="arch-link-core">
        <Lane dir="down" active={mode === 'down'} animKey={animKey} />
        <button
          type="button"
          className={`arch-link-tag${on ? ' is-on' : ''}`}
          data-arch-item=""
          aria-pressed={pressed}
          aria-label={`${link.name} connection between ${cap(link.from)} and ${cap(link.to)}`}
          onClick={() => onSelect(link.id)}
        >
          {link.name}
        </button>
        <Lane dir="up" active={mode === 'up'} animKey={animKey} />
      </span>
      <span className="arch-link-side is-up">{link.up}</span>
    </div>
  );
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** A vertical arrow drawn 1:1 in pixels, so the packet's CSS transform travels the lane exactly. */
function Lane({ dir, active, animKey }: { dir: 'down' | 'up'; active: boolean; animKey: string }) {
  const down = dir === 'down';
  return (
    <svg className={`arch-lane is-${dir}${active ? ' is-active' : ''}`} width="14" height="46" viewBox="0 0 14 46" aria-hidden="true">
      <g key={active ? animKey : 'idle'}>
        <line x1="7" x2="7" y1={down ? 3 : 43} y2={down ? 39 : 7} />
        <path d={down ? 'M2.5 35l4.5 6 4.5-6' : 'M2.5 11l4.5-6 4.5 6'} />
        {active && <circle className="arch-packet" cx="7" cy={down ? 5 : 41} r="3.6" />}
      </g>
    </svg>
  );
}
