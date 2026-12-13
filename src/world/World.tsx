import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { locations, locationById, type LocationId } from '../data/locations';
import { Place } from './Place';
import { Terrain } from './Terrain';
import { Ambient } from './Ambient';
import { HomeArt } from './places/Home';
import { DevStudioArt } from './places/DevStudio';
import { SecurityLabArt } from './places/SecurityLab';
import { BookNestArt } from './places/BookNest';
import { AutomationOfficeArt } from './places/AutomationOffice';
import { SkillGardenArt } from './places/SkillGarden';
import { MailboxArt } from './places/Mailbox';

type Box = [number, number, number, number];

/** World-space box that must always be visible in the overview. */
const BASE = { x: -10, y: 40, w: 1660, h: 990 };
const ZOOM = 1.55;
const MOBILE_MIN_ASPECT = 1.5; // mobile: the island is wider than the screen and pans

type PlaceSpec = {
  art: ReactNode;
  hit: { x: number; y: number; w: number; h: number };
  ring?: { rx: number; ry: number; cy?: number };
  labelY?: number;
};

const SPECS: Record<LocationId, PlaceSpec> = {
  home: { art: <HomeArt />, hit: { x: -95, y: -170, w: 200, h: 185 } },
  'dev-studio': { art: <DevStudioArt />, hit: { x: -95, y: -160, w: 205, h: 175 }, ring: { rx: 110, ry: 22 } },
  'security-lab': { art: <SecurityLabArt />, hit: { x: -75, y: -150, w: 150, h: 170 }, ring: { rx: 84, ry: 20, cy: 6 } },
  booknest: { art: <BookNestArt />, hit: { x: -105, y: -250, w: 210, h: 265 }, ring: { rx: 104, ry: 22 } },
  'automation-office': { art: <AutomationOfficeArt />, hit: { x: -85, y: -170, w: 170, h: 185 } },
  'skill-garden': {
    art: <SkillGardenArt />,
    hit: { x: -160, y: -100, w: 320, h: 120 },
    ring: { rx: 160, ry: 56, cy: -30 },
    labelY: 40,
  },
  mailbox: { art: <MailboxArt />, hit: { x: -45, y: -120, w: 95, h: 150 }, ring: { rx: 52, ry: 16, cy: 16 }, labelY: 50 },
};

/** Smallest box with the given aspect ratio that contains BASE, centred on it. */
function fitBox(aspect: number): Box {
  const baseAspect = BASE.w / BASE.h;
  if (aspect > baseAspect) {
    const w = BASE.h * aspect;
    return [BASE.x - (w - BASE.w) / 2, BASE.y, w, BASE.h];
  }
  const h = BASE.w / aspect;
  return [BASE.x, BASE.y - (h - BASE.h) / 2, BASE.w, h];
}

const ease = (t: number) => 1 - Math.pow(1 - t, 3);

type Props = {
  active: LocationId | null;
  onOpen: (id: LocationId) => void;
  onBackground: () => void;
  isDesktop: boolean;
  panelWidth: number;
  reducedMotion: boolean;
};

export function World({ active, onOpen, onBackground, isDesktop, panelWidth, reducedMotion }: Props) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const current = useRef<Box | null>(null);
  const raf = useRef(0);
  const [size, setSize] = useState({ w: 1200, h: 800 });

  // Track container size.
  useLayoutEffect(() => {
    const el = scrollerRef.current!;
    const update = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener('resize', update);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', update);
    };
  }, []);

  const prevActive = useRef<LocationId | null | undefined>(undefined);

  // On mobile the SVG is wider than the screen and scrolls horizontally.
  const svgW = isDesktop ? size.w : Math.max(size.w, Math.round(size.h * MOBILE_MIN_ASPECT));
  const svgH = size.h;
  const overview = fitBox(svgW / svgH);

  // Camera: animate the viewBox toward the overview or the active place (desktop only).
  useEffect(() => {
    let target: Box = overview;
    if (active && isDesktop) {
      const loc = locationById[active];
      const w = overview[2] / ZOOM;
      const h = overview[3] / ZOOM;
      const visibleFrac = Math.max(0.35, (svgW - panelWidth) / svgW);
      const x = loc.x - (visibleFrac / 2) * w;
      const y = loc.y - 70 - h / 2;
      target = [x, y, w, h];
    }
    const svg = svgRef.current!;
    const from = current.current ?? target;
    const apply = (b: Box) => {
      current.current = b;
      svg.setAttribute('viewBox', b.map((n) => n.toFixed(2)).join(' '));
    };
    cancelAnimationFrame(raf.current);
    // Only animate when the focus changes; resizes and first paint snap into place.
    const focusChanged = prevActive.current !== undefined && prevActive.current !== active;
    prevActive.current = active;
    if (reducedMotion || !focusChanged) {
      apply(target);
      return;
    }
    const start = performance.now();
    const dur = 750;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / dur);
      const k = ease(t);
      apply(from.map((v, i) => v + (target[i] - v) * k) as Box);
      if (t < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, isDesktop, svgW, svgH, panelWidth, reducedMotion]);

  // Mobile: centre the scroller on the island at load, and on the active place when one opens.
  useEffect(() => {
    if (isDesktop) return;
    const el = scrollerRef.current!;
    const [vx, , vw] = overview;
    const toPx = (x: number) => ((x - vx) / vw) * svgW;
    const cx = active ? toPx(locationById[active].x) : toPx(BASE.x + BASE.w / 2);
    el.scrollTo({ left: cx - el.clientWidth / 2, behavior: reducedMotion || !active ? 'auto' : 'smooth' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, isDesktop, svgW, svgH]);

  return (
    <div
      ref={scrollerRef}
      className="world-scroller"
      onClick={(e) => {
        if (!(e.target as Element).closest('.place')) onBackground();
      }}
    >
      <svg
        ref={svgRef}
        className={`world${active ? ' has-active' : ''}`}
        width={svgW}
        height={svgH}
        style={isDesktop ? { width: '100%', height: '100%' } : { width: svgW, height: '100%' }}
        viewBox={overview.join(' ')}
        preserveAspectRatio="xMidYMid slice"
        role="group"
        aria-label="Woon's Little World — an illustrated island. Each place opens a section of the portfolio."
      >
        <Terrain />
        <Ambient />
        {/* Time of day: a tint over sea and land (warm at golden hour, deep blue at night); the places
            stay bright on top, so their lit windows and lamps glow. */}
        <rect className="atmosphere" x={-3000} y={-3000} width={7600} height={7000} aria-hidden="true" />
        <g className="places">
          {locations.map((loc) => {
            const spec = SPECS[loc.id];
            return (
              <Place
                key={loc.id}
                loc={loc}
                active={active === loc.id}
                onOpen={onOpen}
                hit={spec.hit}
                ring={spec.ring}
                labelY={spec.labelY}
              >
                {spec.art}
              </Place>
            );
          })}
        </g>
      </svg>
    </div>
  );
}
