import { useEffect, useId, useRef, useState } from 'react';
import { PERIODS, type PeriodId } from '../data/dayNight';
import { periodById } from '../env/interpolate';
import { formatSpan, toMinutes } from '../env/malaysiaTime';
import { returnToAuto, setPreview, useEnvironmentState } from '../env/store';
import { useMediaQuery } from '../hooks/misc';
import { Icon, type IconName } from './basics';

const ICON: Record<PeriodId, IconName> = { dawn: 'sunrise', morning: 'sun', day: 'sunHigh', golden: 'sunset', night: 'moon' };

/** When each period starts and ends, for the menu ("5:30 – 7:00 AM"). */
const SPANS = Object.fromEntries(
  PERIODS.map((p, i) => [p.id, formatSpan(toMinutes(p.start), toMinutes(PERIODS[(i + 1) % PERIODS.length].start))]),
) as Record<PeriodId, string>;

/** The clock "06:42 PM" read aloud more naturally as "6:42 PM". */
const spoken = (clock: string) => clock.replace(/^0/, '');

/**
 * The time of day on the island: the current time in Malaysia (Kuala Lumpur), the period it falls in,
 * and a menu to preview any period for a while (not saved: a reload always follows the real time).
 */
export function TimeOfDayControl() {
  const env = useEnvironmentState();
  const compact = useMediaQuery('(max-width: 560px)');
  const [open, setOpen] = useState(false);
  const [announce, setAnnounce] = useState('');
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const preview = env.mode === 'preview';
  const shown = periodById[env.period].label;
  const actual = periodById[env.actual].label;

  // Close on a click or tap elsewhere, and on Esc (without also closing an open panel).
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

  // On phones the menu covers the island: close it after a choice, so the change can be seen.
  const done = (always = false) => {
    if (!always && !compact) return;
    setOpen(false);
    button.current?.focus({ preventScroll: true });
  };
  const choose = (id: PeriodId) => {
    setPreview(id);
    setAnnounce(`Previewing ${periodById[id].label}. The time in Malaysia is still ${spoken(env.clock)}.`);
    done();
  };
  const auto = (always = false) => {
    returnToAuto();
    setAnnounce(`Back to Malaysia time: ${spoken(env.clock)}, ${actual}.`);
    done(always);
  };

  const label = preview
    ? `Time of day: previewing ${shown}. Malaysia time ${spoken(env.clock)}, ${actual}.`
    : `Time of day: ${spoken(env.clock)} in Kuala Lumpur, ${actual}, following Malaysia time.`;

  return (
    <div className={`tod${preview ? ' is-preview' : ''}`} ref={wrap} data-period={env.period}>
      <button
        ref={button}
        type="button"
        className="tod-btn"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={label}
        onClick={() => setOpen((o) => !o)}
      >
        <span className="tod-icon">
          <Icon name={ICON[env.period]} size={20} />
        </span>
        <span className="tod-text">
          <span className="tod-time">{env.clock}</span>
          <small className="tod-sub">{preview ? `Previewing ${shown}` : `Kuala Lumpur · ${actual}`}</small>
        </span>
        <span className="tod-badge">{preview ? 'Preview' : 'Auto'}</span>
      </button>

      {open && (
        <div id={menuId} className="tod-menu">
          <div className="tod-now">
            <span className="tod-now-icon">
              <Icon name="clock" size={18} />
            </span>
            <span>
              <strong>{env.clock}</strong>
              <small>
                Malaysia time (UTC+8) · {actual}
              </small>
            </span>
          </div>

          {/* One slot, so nothing below moves when a preview starts or ends. */}
          {preview ? (
            <button type="button" className="tod-mode tod-return" onClick={() => auto(true)}>
              <Icon name="restart" size={16} />
              Return to Auto
            </button>
          ) : (
            <p className="tod-mode tod-following">
              <span className="tod-live" aria-hidden="true" />
              Following Malaysia time
            </p>
          )}

          <fieldset className="tod-options">
            <legend>Time of day</legend>
            <label className="tod-option">
              <input type="radio" name={`${menuId}-tod`} checked={!preview} onChange={() => auto()} />
              <span className="tod-row">
                <span className="tod-option-icon" data-period="auto">
                  <Icon name="clock" size={16} />
                </span>
                <span className="tod-option-text">
                  <strong>Auto</strong>
                  <small>Follows Malaysia time (UTC+8)</small>
                </span>
                <span className="tod-check" aria-hidden="true">
                  <Icon name="check" size={16} />
                </span>
              </span>
            </label>
            {PERIODS.map((p) => (
              <label key={p.id} className="tod-option">
                <input type="radio" name={`${menuId}-tod`} checked={preview && env.preview === p.id} onChange={() => choose(p.id)} />
                <span className="tod-row">
                  <span className="tod-option-icon" data-period={p.id}>
                    <Icon name={ICON[p.id]} size={16} />
                  </span>
                  <span className="tod-option-text">
                    <strong>{p.label}</strong>
                    <small>{SPANS[p.id]}</small>
                  </span>
                  <span className="tod-check" aria-hidden="true">
                    <Icon name="check" size={16} />
                  </span>
                </span>
              </label>
            ))}
          </fieldset>

          {import.meta.env.DEV && (
            <button type="button" className="tod-dev" onClick={() => window.__wlwEnv?.shootingStar()}>
              Shoot a star (dev only)
            </button>
          )}
        </div>
      )}

      <span className="sr-only" aria-live="polite">
        {announce}
      </span>
    </div>
  );
}
