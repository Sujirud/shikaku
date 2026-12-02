import { describe, expect, it } from 'vitest';
import { openedOn } from './daily';
import type { DifficultyId } from './difficulty';
import { type Identity, parseQuery } from './identity';

const daily = (date: string, difficulty: DifficultyId = 'easy'): Identity => ({ kind: 'daily', date, difficulty });

describe('the puzzle a link opens', () => {
  const today = '2026-12-02';
  const opens = (query: string, on = today) => {
    const link = parseQuery(query);
    return link && openedOn(link, on);
  };

  it('opens any puzzle but a daily one as the link names it', () => {
    for (const query of ['?d=hard&s=abc&v=1', '?w=20&h=15&s=abc', '?d=easy&s=x&v=7']) expect(opens(query)).toEqual(parseQuery(query));
  });

  it('opens the daily puzzle of today and of every day back to the first, 30 November 2026', () => {
    for (const date of [today, '2026-12-01', '2026-11-30'])
      expect(opens(`?daily=${date}&d=hard&v=1`)).toEqual({ identity: daily(date, 'hard'), version: 1 });
  });

  it("opens today's daily puzzle of the same difficulty for a day still to come", () => {
    for (const date of ['2026-12-03', '2027-01-01'])
      expect(opens(`?daily=${date}&d=expert&v=2`)).toEqual({ identity: daily(today, 'expert'), version: 2 });
  });

  it('opens nothing for a day before the first daily puzzle or a day that does not exist', () => {
    for (const date of ['2026-11-29', '2025-12-02', '2027-02-29', '2026-12-32']) expect(opens(`?daily=${date}&d=easy`)).toBeNull();
  });

  it("opens no daily puzzle while the device's date is before the first one", () => {
    expect(opens('?daily=2026-11-30&d=easy', '2026-11-29')).toBeNull();
    expect(opens('?d=easy&s=abc', '2026-11-29')).toEqual(parseQuery('?d=easy&s=abc'));
  });
});
