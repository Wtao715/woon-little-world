// Small on-screen camera buttons: for anyone who doesn't discover dragging, trackpad users,
// and keyboard users.

import type { RefObject } from 'react';
import type { CameraApi } from './CameraRig';

type Props = { api: RefObject<CameraApi | null>; hidden: boolean };

const STEP = Math.PI / 6; // 30°

export function ControlsHud({ api, hidden }: Props) {
  return (
    <div className={`w3-hud${hidden ? ' is-hidden' : ''}`} role="group" aria-label="Island view controls">
      <button type="button" className="w3-hud-btn" aria-label="Turn island left" onClick={() => api.current?.rotate(STEP)}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M8.5 7.5H4.5V3.5" />
          <path d="M4.9 7.3A8 8 0 1 1 4 12" />
        </svg>
      </button>
      <button type="button" className="w3-hud-btn" aria-label="Turn island right" onClick={() => api.current?.rotate(-STEP)}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M15.5 7.5h4v-4" />
          <path d="M19.1 7.3A8 8 0 1 0 20 12" />
        </svg>
      </button>
      <span className="w3-hud-sep w3-hud-zoom" aria-hidden="true" />
      <button type="button" className="w3-hud-btn w3-hud-zoom" aria-label="Zoom in" onClick={() => api.current?.zoom(0.8)}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 6v12M6 12h12" />
        </svg>
      </button>
      <button type="button" className="w3-hud-btn w3-hud-zoom" aria-label="Zoom out" onClick={() => api.current?.zoom(1.25)}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 12h12" />
        </svg>
      </button>
      <span className="w3-hud-sep" aria-hidden="true" />
      <button type="button" className="w3-hud-btn" aria-label="Reset view" onClick={() => api.current?.reset()}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 3.5 20 8v8l-8 4.5L4 16V8z" />
          <path d="M4 8l8 4.5L20 8M12 12.5v8" />
        </svg>
      </button>
    </div>
  );
}
