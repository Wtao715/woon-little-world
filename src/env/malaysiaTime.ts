// The time in Malaysia, whatever time zone the visitor's computer is set to.
// No location, no network: the browser's own time-zone data (Intl), with a fixed UTC+8 fallback.

import { MALAYSIA_TZ, MALAYSIA_UTC_OFFSET_MIN } from '../data/dayNight';

let formatter: Intl.DateTimeFormat | null | undefined;

function getFormatter() {
  if (formatter === undefined) {
    try {
      formatter = new Intl.DateTimeFormat('en-GB', { timeZone: MALAYSIA_TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
    } catch {
      formatter = null; // no time-zone support: use the fallback below
    }
  }
  return formatter;
}

/** Minutes since midnight in Malaysia (0–1439) at the given moment. */
export function malaysiaMinutes(date: Date): number {
  const f = getFormatter();
  if (f) {
    let h = NaN;
    let m = NaN;
    for (const part of f.formatToParts(date)) {
      if (part.type === 'hour') h = Number(part.value);
      else if (part.type === 'minute') m = Number(part.value);
    }
    if (Number.isFinite(h) && Number.isFinite(m)) return (h % 24) * 60 + m;
  }
  // Malaysia is UTC+8 all year round.
  return (date.getUTCHours() * 60 + date.getUTCMinutes() + MALAYSIA_UTC_OFFSET_MIN) % 1440;
}

/** "HH:MM" (24-hour) → minutes since midnight. */
export function toMinutes(hm: string): number {
  const [h, m] = hm.split(':').map(Number);
  return (((h * 60 + m) % 1440) + 1440) % 1440;
}

/** Minutes since midnight → "06:42 PM". */
export function formatClock(minutes: number): string {
  const h = Math.floor(minutes / 60) % 24;
  const m = minutes % 60;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

const short = (minutes: number) => {
  const h = Math.floor(minutes / 60) % 24;
  return { text: `${h % 12 === 0 ? 12 : h % 12}:${String(minutes % 60).padStart(2, '0')}`, pm: h >= 12 };
};

/** A span of the day for people to read: "5:30 – 7:00 AM", "10:00 AM – 4:30 PM". */
export function formatSpan(from: number, to: number): string {
  const a = short(from);
  const b = short(to);
  const suffix = (pm: boolean) => (pm ? 'PM' : 'AM');
  return a.pm === b.pm ? `${a.text} – ${b.text} ${suffix(b.pm)}` : `${a.text} ${suffix(a.pm)} – ${b.text} ${suffix(b.pm)}`;
}
