// Test-only: runs date tests in time zones whose clock changes make days 23 and 25 hours long.
// Santiago moves its clocks at midnight, so on the day they go forward there is no midnight at
// all; Auckland is so far ahead of UTC that its date is often a day later than UTC's.
import { afterAll, beforeAll, describe } from 'vitest';

/** A time zone and two of its days in 2026: one 23 hours long, one 25 hours long. */
export type Zone = { zone: string; short: string; long: string };

export const zones: Zone[] = [
  { zone: 'America/Santiago', short: '2026-09-06', long: '2026-04-04' },
  { zone: 'Pacific/Auckland', short: '2026-09-27', long: '2026-04-05' },
];

/** Declares the tests `body` adds once for each zone, with the device clock in that zone while they run. */
export function inEachZone(body: (zone: Zone) => void) {
  describe.each(zones)('in $zone', (zone) => {
    const before = process.env.TZ;
    beforeAll(() => {
      process.env.TZ = zone.zone;
    });
    afterAll(() => {
      if (before === undefined) delete process.env.TZ;
      else process.env.TZ = before;
    });
    body(zone);
  });
}

/** The local moment at a time of day on a date; a time the clocks skip comes out an hour later. */
export function at(date: string, hour: number, minute = 0): Date {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year, month - 1, day, hour, minute);
}

/** The date `days` after (or before) another. */
export function addDays(date: string, days: number): string {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}
