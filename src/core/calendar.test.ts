import { describe, expect, it } from 'vitest';
import { dayNumber, localDate, nextDayStart } from './calendar';
import { addDays, at, inEachZone } from './timeZones';

const HOUR = 3_600_000;

describe('dayNumber', () => {
  it('counts every calendar day as one, across months, years and leap days', () => {
    const between = (from: string, to: string) => dayNumber(to) - dayNumber(from);
    expect(between('2026-11-30', '2026-12-01')).toBe(1);
    expect(between('2026-12-31', '2027-01-01')).toBe(1);
    expect(between('2027-02-28', '2027-03-01')).toBe(1);
    expect(between('2028-02-28', '2028-02-29')).toBe(1);
    expect(between('2028-02-29', '2028-03-01')).toBe(1);
    expect(between('2026-01-01', '2027-01-01')).toBe(365);
    expect(between('2028-01-01', '2029-01-01')).toBe(366);
    expect(Number.isInteger(dayNumber('2026-04-04'))).toBe(true);
  });
});

inEachZone(({ short, long }) => {
  it('makes the clocks change on the days these tests count on', () => {
    expect(nextDayStart(at(short, 12)).getTime() - at(short, 0).getTime()).toBe(23 * HOUR);
    expect(nextDayStart(at(long, 12)).getTime() - at(long, 0).getTime()).toBe(25 * HOUR);
  });

  it('dates a moment by the device calendar, at either end of a day', () => {
    expect(localDate(at('2026-01-05', 23, 59))).toBe('2026-01-05');
    expect(localDate(new Date(at('2027-01-01', 0).getTime() - 1))).toBe('2026-12-31');
    expect(localDate(at('2027-01-01', 0))).toBe('2027-01-01');
  });

  it('dates every moment of a 23-hour and a 25-hour day as that day', () => {
    for (const date of [short, long]) {
      const end = nextDayStart(at(date, 12)).getTime();
      for (let moment = at(date, 0).getTime(); moment < end; moment += HOUR / 4) expect(localDate(new Date(moment))).toBe(date);
      expect(localDate(new Date(end))).toBe(addDays(date, 1));
    }
  });

  it('finds the moment the date changes, however long the day', () => {
    const moments = [short, long, '2026-12-31', '2028-02-28', '2028-02-29'].flatMap((date) =>
      [-1, 0, 1].flatMap((days) => [0, 1, 2, 3, 12, 23].map((hour) => at(addDays(date, days), hour, 30))),
    );
    for (const moment of moments) {
      const next = nextDayStart(moment);
      expect(localDate(next)).toBe(addDays(localDate(moment), 1));
      expect(localDate(new Date(next.getTime() - 1))).toBe(localDate(moment));
    }
  });
});
