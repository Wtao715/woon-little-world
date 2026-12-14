import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { WELCOME_STORAGE_KEY } from './config';
import type { LocationId } from './data/locations';
import { profile } from './data/profile';
import { startEnvironment } from './env/store';
import { useHashRoute } from './hooks/useHashRoute';
import { useMediaQuery, useReducedMotion } from './hooks/misc';
import { Panel } from './panel/Panel';
import { CompassMenu } from './ui/CompassMenu';
import { TimeOfDayControl } from './ui/TimeOfDayControl';
import { Welcome } from './ui/Welcome';
import { WorldBoundary, WorldLoading } from './ui/WorldBoundary';
import { World } from './world/World';
import { supportsWebGL, wants2D } from './world3d/supportsWebGL';

// The 3D island is a separate download, fetched only when the browser can show it.
const World3D = lazy(() => import('./world3d/World3D'));

const PANEL_WIDTH = 460;

function readDismissed() {
  try {
    return localStorage.getItem(WELCOME_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export default function App() {
  const { place, params, navigate } = useHashRoute();
  const isDesktop = useMediaQuery('(min-width: 900px)');
  const reducedMotion = useReducedMotion();
  const [welcome, setWelcome] = useState(() => !readDismissed() && place === null);
  const [mode, setMode] = useState<'3d' | '2d'>(() => (wants2D() || !supportsWebGL() ? '2d' : '3d'));
  const lastPlace = useRef<LocationId | null>(place);

  // Day & night: follow the time in Malaysia. Before the first paint, so the sky is right from the start.
  useLayoutEffect(() => startEnvironment(), []);

  useEffect(() => {
    if (!place) return;
    lastPlace.current = place;
    // Anyone who has opened a place has found their way around: skip the welcome next time.
    dismissWelcome();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [place]);

  const dismissWelcome = useCallback(() => {
    setWelcome(false);
    try {
      localStorage.setItem(WELCOME_STORAGE_KEY, '1');
    } catch {
      /* storage unavailable: fine */
    }
  }, []);

  const go = useCallback(
    (id: LocationId | null, p?: Record<string, string>) => {
      if (welcome) dismissWelcome();
      navigate(id, p);
    },
    [navigate, welcome, dismissWelcome],
  );

  const close = useCallback(() => {
    const prev = lastPlace.current;
    navigate(null);
    // Return keyboard focus to the place that was open.
    requestAnimationFrame(() => {
      if (prev) document.getElementById(`place-${prev}`)?.focus({ preventScroll: true });
    });
  }, [navigate]);

  useEffect(() => {
    if (!welcome) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && dismissWelcome();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [welcome, dismissWelcome]);

  const worldProps = {
    active: place,
    onOpen: (id: LocationId) => go(id),
    onBackground: () => {
      if (place) close();
    },
    isDesktop,
    panelWidth: PANEL_WIDTH,
    reducedMotion,
  };

  return (
    <div className={`app${place ? ' panel-open' : ''} world-${mode}`}>
      <a className="skip-link" href="#/home">
        Skip to the introduction
      </a>
      <main aria-label="Woon's Little World">
        {mode === '3d' ? (
          <WorldBoundary onError={() => setMode('2d')}>
            <Suspense fallback={<WorldLoading />}>
              <World3D {...worldProps} onFatal={() => setMode('2d')} />
            </Suspense>
          </WorldBoundary>
        ) : (
          <World {...worldProps} />
        )}
      </main>

      <header className="topbar">
        <button type="button" className="brand" onClick={() => (place ? close() : go(null))}>
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 64 64" width="34" height="34">
              <circle cx="32" cy="32" r="30" fill="#BFD9F2" />
              <ellipse cx="32" cy="38" rx="22" ry="13" fill="#A8C99B" stroke="#2B3A55" strokeWidth="1.5" />
              <path d="M22 36 L32 24 L42 36 Z" fill="#E8B86D" stroke="#2B3A55" strokeWidth="1.5" strokeLinejoin="round" />
              <rect x="25" y="35" width="14" height="9" rx="1" fill="#F6F0E1" stroke="#2B3A55" strokeWidth="1.5" />
            </svg>
          </span>
          <span className="brand-text">
            <strong>Woon's Little World</strong>
            <small>{profile.name} · Software Engineer</small>
          </span>
        </button>
        <div className="topbar-end">
          <TimeOfDayControl />
          <CompassMenu active={place} onGo={(id) => (id ? go(id) : place ? close() : undefined)} />
        </div>
      </header>

      {!place && !welcome && (
        <p className="hint" aria-hidden="true">
          {mode === '3d' ? (
            <>
              <span className="hint-desktop">Drag to turn the island · scroll to zoom · click a building · click the ground to walk</span>
              <span className="hint-mobile">Drag to turn · tap a building or the ground</span>
            </>
          ) : (
            <>
              <span className="hint-desktop">Click a place to explore · or use Tab + Enter</span>
              <span className="hint-mobile">Swipe to look around · tap a place to explore</span>
            </>
          )}
        </p>
      )}

      {welcome && <Welcome onStart={dismissWelcome} onTour={() => go('home')} />}

      <Panel place={place} params={params} go={go} onClose={close} />
    </div>
  );
}
