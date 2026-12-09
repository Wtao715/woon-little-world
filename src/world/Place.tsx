import type { KeyboardEvent, ReactNode } from 'react';
import type { Location, LocationId } from '../data/locations';

type Props = {
  loc: Location;
  active: boolean;
  onOpen: (id: LocationId) => void;
  /** Hit area relative to the ground point. */
  hit: { x: number; y: number; w: number; h: number };
  /** Ring under the place (focus/active indicator). */
  ring?: { rx: number; ry: number; cy?: number };
  labelY?: number;
  children: ReactNode;
};

// Rough text-width estimates so name plates can be drawn in pure SVG.
const nameWidth = (s: string) => s.length * 9.4 + 50;
const tagWidth = (s: string) => s.length * 6.9 + 26;

/** Interactive wrapper for one place: hover lift, focus ring, keyboard + click activation, name plate. */
export function Place({ loc, active, onOpen, hit, ring = { rx: 96, ry: 22 }, labelY = 34, children }: Props) {
  const onKeyDown = (e: KeyboardEvent<SVGGElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onOpen(loc.id);
    }
  };
  const nw = nameWidth(loc.name);
  const tw = tagWidth(loc.tagline);

  return (
    <g
      id={`place-${loc.id}`}
      className={`place${active ? ' is-active' : ''}`}
      transform={`translate(${loc.x} ${loc.y})`}
      role="button"
      tabIndex={0}
      aria-label={`${loc.name}: ${loc.tagline}`}
      aria-current={active ? 'true' : undefined}
      onClick={(e) => {
        e.stopPropagation();
        onOpen(loc.id);
      }}
      onKeyDown={onKeyDown}
      style={{ ['--accent' as string]: loc.accent }}
    >
      <ellipse className="place-ring" cx={0} cy={ring.cy ?? 2} rx={ring.rx} ry={ring.ry} />
      <g className="place-art">{children}</g>
      <rect className="place-hit" x={hit.x} y={hit.y} width={hit.w} height={hit.h} rx={24} />
      <g className="place-label" transform={`translate(0 ${labelY})`} aria-hidden="true">
        <rect className="plate" x={-nw / 2} y={-15} width={nw} height={30} rx={15} />
        <circle className="plate-dot" cx={-nw / 2 + 17} cy={0} r={4.5} />
        <text className="plate-name" x={8} y={5.5} textAnchor="middle">
          {loc.name}
        </text>
        <g className="plate-tag">
          <rect x={-tw / 2} y={20} width={tw} height={24} rx={12} />
          <text x={0} y={36.5} textAnchor="middle">
            {loc.tagline}
          </text>
        </g>
      </g>
    </g>
  );
}
