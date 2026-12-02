import { describe, expect, it } from 'vitest';
import { inEachZone } from '../core/timeZones';
import { formatClock, formatDate, formattingLocale, weekdayNames } from './format';

describe('formatClock', () => {
  it.each([
    [0, '0:00'],
    [7_999, '0:07'],
    [65_000, '1:05'],
    [3_599_999, '59:59'],
    [3_600_000, '1:00:00'],
    [37_230_000, '10:20:30'],
  ])('shows %i ms as %s', (ms, text) => {
    expect(formatClock(ms, 'en')).toBe(text);
  });
});

describe('formattingLocale', () => {
  it('takes the region from the first browser preference in the UI language', () => {
    expect(formattingLocale('en', ['th-TH', 'en-GB', 'en-US'])).toBe('en-GB');
    expect(formattingLocale('en', ['en'])).toBe('en');
  });

  it('falls back to the bare language when the browser prefers none in it', () => {
    expect(formattingLocale('en', ['th-TH', 'de'])).toBe('en');
  });
});

describe('formatDate', () => {
  it("writes a date in the locale's order", () => {
    expect(formatDate('2026-11-30', 'short', 'en-GB')).toBe('30 Nov');
    expect(formatDate('2026-11-30', 'short', 'en-US')).toBe('Nov 30');
    expect(formatDate('2026-11-30', 'day', 'en-GB')).toBe('Mon 30 Nov');
    expect(formatDate('2026-11-30', 'month', 'en-GB')).toBe('November 2026');
  });

  it('names the weekdays from Monday', () => {
    expect(weekdayNames('en-GB')).toEqual([
      { narrow: 'M', long: 'Monday' },
      { narrow: 'T', long: 'Tuesday' },
      { narrow: 'W', long: 'Wednesday' },
      { narrow: 'T', long: 'Thursday' },
      { narrow: 'F', long: 'Friday' },
      { narrow: 'S', long: 'Saturday' },
      { narrow: 'S', long: 'Sunday' },
    ]);
  });
});

// A date is a day, not a moment: the device's time zone must not move it to the day before or after.
inEachZone(() => {
  it('writes the same day whatever the time zone', () => {
    expect(formatDate('2026-12-31', 'short', 'en-GB')).toBe('31 Dec');
    expect(formatDate('2027-01-01', 'day', 'en-GB')).toBe('Fri 1 Jan');
    expect(formatDate('2026-04-05', 'short', 'en-GB')).toBe('5 Apr');
  });
});
