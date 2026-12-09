import { useEffect, useRef } from 'react';
import { profile } from '../data/profile';

type Props = { onStart: () => void; onTour: () => void };

/** First-visit welcome card. */
export function Welcome({ onStart, onTour }: Props) {
  const primary = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    primary.current?.focus();
  }, []);

  return (
    <div className="welcome-layer">
      <div className="welcome" role="dialog" aria-modal="false" aria-labelledby="welcome-title">
        <p className="eyebrow">Hello, I'm {profile.name}</p>
        <h1 id="welcome-title">Welcome to Woon's Little World</h1>
        <p>
          This little island holds my journey as a software engineer: my home, the studio and lab where I built
          things, the skills I've grown and a mailbox for getting in touch.
        </p>
        <p className="muted small">
          Click or tap any place to explore. Keyboard works too: <kbd>Tab</kbd> to move, <kbd>Enter</kbd> to open
          and <kbd>Esc</kbd> to come back.
        </p>
        <div className="welcome-actions">
          <button ref={primary} type="button" className="btn btn-primary" onClick={onTour}>
            Start the guided tour
          </button>
          <button type="button" className="btn btn-ghost" onClick={onStart}>
            Explore freely
          </button>
        </div>
      </div>
    </div>
  );
}
