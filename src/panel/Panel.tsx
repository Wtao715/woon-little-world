import { useEffect, useRef, useState } from 'react';
import { locations, locationById, type LocationId } from '../data/locations';
import { useFocusTrap } from '../hooks/misc';
import { Icon } from '../ui/basics';
import { VIEWS, type ViewProps } from './views';

type Props = {
  place: LocationId | null;
  params: URLSearchParams;
  go: ViewProps['go'];
  onClose: () => void;
};

/** Information panel: right-hand drawer on desktop, bottom sheet on tablet/mobile. */
export function Panel({ place, params, go, onClose }: Props) {
  const open = place !== null;
  // Keep showing the last place while the panel slides out.
  const [lastShown, setLastShown] = useState<LocationId | null>(place);
  const shown = place ?? lastShown;
  const ref = useRef<HTMLElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (place) setLastShown(place);
  }, [place]);

  // Focus the heading when a place opens or changes, and scroll content back to the top.
  useEffect(() => {
    if (!place) return;
    bodyRef.current?.scrollTo({ top: 0 });
    // Wait a frame so the panel is visible (not inert) before moving focus.
    const id = requestAnimationFrame(() => titleRef.current?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(id);
  }, [place]);

  useFocusTrap(ref, open, onClose);

  const loc = shown ? locationById[shown] : null;
  const idx = shown ? locations.findIndex((l) => l.id === shown) : -1;
  const prev = idx >= 0 ? locations[(idx - 1 + locations.length) % locations.length] : null;
  const next = idx >= 0 ? locations[(idx + 1) % locations.length] : null;
  const View = shown ? VIEWS[shown] : null;

  return (
    <>
      <div className={`panel-backdrop${open ? ' open' : ''}`} onClick={onClose} aria-hidden="true" />
      <aside
        ref={ref}
        className={`panel${open ? ' open' : ''}`}
        role="dialog"
        aria-modal={open}
        aria-labelledby="panel-title"
        inert={!open}
        style={loc ? { ['--accent' as string]: loc.accent } : undefined}
      >
        <div className="sheet-handle" aria-hidden="true" />
        <header className="panel-head">
          <button type="button" className="back-btn" onClick={onClose}>
            <Icon name="arrowLeft" size={17} />
            Back to island
          </button>
          <span className="panel-count" aria-hidden="true">
            {idx + 1} / {locations.length}
          </span>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close and return to the island">
            <Icon name="close" size={18} />
          </button>
        </header>
        {loc && (
          <div className="panel-title-wrap">
            <span className="place-dot" aria-hidden="true" />
            <div>
              <h2 id="panel-title" ref={titleRef} tabIndex={-1}>
                {loc.name}
              </h2>
              <p className="muted small">{loc.tagline}</p>
            </div>
          </div>
        )}
        <div className="panel-body" ref={bodyRef}>
          {View && <View go={go} params={params} />}
        </div>
        {prev && next && (
          <footer className="panel-foot">
            <button type="button" className="nav-btn" onClick={() => go(prev.id)}>
              <Icon name="arrowLeft" size={16} />
              <span>
                <small>Previous</small>
                {prev.name}
              </span>
            </button>
            <button type="button" className="nav-btn nav-next" onClick={() => go(next.id)}>
              <span>
                <small>Next stop</small>
                {next.name}
              </span>
              <Icon name="arrowRight" size={16} />
            </button>
          </footer>
        )}
      </aside>
    </>
  );
}
