import { describe, expect, it } from 'vitest';
import { formatClock, formattingLocale } from './format';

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
