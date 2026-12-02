import { describe, expect, it } from 'vitest';
import { addDays, addMonths, dayNumber, localDate, monthWeeks, nextDayStart } from './calendar';
import { at, inEachZone } from './timeZones';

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

describe('addDays', () => {
  it('moves across months, years and leap days, both ways', () => {
    expect(addDays('2026-11-30', 1)).toBe('2026-12-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2027-02-28', 1)).toBe('2027-03-01');
    expect(addDays('2026-12-02', -7)).toBe('2026-11-25');
  });
});

describe('months', () => {
  it('steps a month back and forth across years', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01');
    expect(addMonths('2027-01', -1)).toBe('2026-12');
    expect(addMonths('2026-11', 14)).toBe('2028-01');
  });

  it('lays a month out in weeks from Monday, with blanks before the first and after the last day', () => {
    const november = monthWeeks('2026-11');
    expect(november).toHaveLength(6);
    expect(november[0]).toEqual([null, null, null, null, null, null, '2026-11-01']);
    expect(november[5]).toEqual(['2026-11-30', null, null, null, null, null, null]);
    expect(monthWeeks('2026-12')[0]).toEqual([null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']);
    // February 2027 starts on a Monday and fills four weeks exactly; February 2028 has a 29th.
    expect(monthWeeks('2027-02').map((week) => [week[0], week[6]])).toEqual([
      ['2027-02-01', '2027-02-07'],
      ['2027-02-08', '2027-02-14'],
      ['2027-02-15', '2027-02-21'],
      ['2027-02-22', '2027-02-28'],
    ]);
    expect(monthWeeks('2028-02').flat().filter(Boolean)).toHaveLength(29);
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
