import { useEffect, useRef, useState } from 'react';
import { locations, type LocationId } from '../data/locations';
import { Icon } from './basics';
import { ResumeActions } from './ResumeActions';

/** Corner menu listing every place — the accessible text navigation and a mobile shortcut. */
export function CompassMenu({ active, onGo }: { active: LocationId | null; onGo: (id: LocationId | null) => void }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [open]);

  return (
    <div className="compass" ref={wrap}>
      <button
        ref={button}
        type="button"
        className="compass-btn"
        aria-expanded={open}
        aria-controls="compass-menu"
        onClick={() => setOpen((o) => !o)}
      >
        <span className="compass-icon">
          <Icon name="compass" size={20} />
        </span>
        <span>Explore</span>
      </button>
      {open && (
        <nav id="compass-menu" className="compass-menu" aria-label="Places on the island">
          <ul>
            <li>
              <button
                type="button"
                className={`compass-item${active === null ? ' is-current' : ''}`}
                onClick={() => {
                  setOpen(false);
                  onGo(null);
                }}
              >
                <span className="dot" style={{ background: '#BFD9F2' }} />
                <span>
                  <strong>Whole island</strong>
                  <small>Overview</small>
                </span>
              </button>
            </li>
            {locations.map((l, i) => (
              <li key={l.id}>
                <button
                  type="button"
                  className={`compass-item${active === l.id ? ' is-current' : ''}`}
                  aria-current={active === l.id ? 'page' : undefined}
                  onClick={() => {
                    setOpen(false);
                    onGo(l.id);
                  }}
                >
                  <span className="dot" style={{ background: l.accent }}>
                    {i + 1}
                  </span>
                  <span>
                    <strong>{l.name}</strong>
                    <small>{l.tagline}</small>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <div className="compass-foot">
            <ResumeActions compact />
          </div>
        </nav>
      )}
    </div>
  );
}
