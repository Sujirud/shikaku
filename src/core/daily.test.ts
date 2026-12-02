import { describe, expect, it } from 'vitest';
import { addDays, localDate } from './calendar';
import { dailySolves, openedOn, streakFor, streaks } from './daily';
import type { DifficultyId } from './difficulty';
import { GENERATOR_VERSION } from './generator';
import { type Identity, parseQuery } from './identity';
import { recordSolve, type SolveLog, statsTable } from './solveLog';
import { at, inEachZone } from './timeZones';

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

const streakOf = (log: SolveLog, today: string, difficulty: DifficultyId = 'easy') => {
  const { current, longest } = streaks(log, today).find((s) => s.difficulty === difficulty)!;
  return { current, longest };
};

describe('streaks', () => {
  /** Solves each daily puzzle on the date given beside it. */
  const solved = (solves: [Identity, string][]) => solves.reduce<SolveLog>((log, [identity, date]) => recordSolve(log, identity, 60_000, date).log, []);

  it('runs to today, or to yesterday while today is still to play, and is broken by a missed day', () => {
    const log = solved([
      [daily('2026-12-01'), '2026-12-01'],
      [daily('2026-12-02'), '2026-12-02'],
      [daily('2026-12-03'), '2026-12-03'],
    ]);
    expect(streakOf(log, '2026-12-03')).toEqual({ current: 3, longest: 3 });
    expect(streakOf(log, '2026-12-04')).toEqual({ current: 3, longest: 3 });
    expect(streakOf(log, '2026-12-05')).toEqual({ current: 0, longest: 3 });
    expect(streakOf([], '2026-12-05')).toEqual({ current: 0, longest: 0 });
  });

  it('keeps the longest run after a shorter one starts again', () => {
    const days = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-08', '2026-12-09'];
    const log = solved(days.map((date) => [daily(date), date]));
    expect(streakOf(log, '2026-12-09')).toEqual({ current: 2, longest: 4 });
  });

  it('counts each difficulty on its own', () => {
    const log = solved([
      [daily('2026-12-01', 'hard'), '2026-12-01'],
      [daily('2026-12-02', 'hard'), '2026-12-02'],
      [daily('2026-12-02', 'easy'), '2026-12-02'],
    ]);
    expect(streaks(log, '2026-12-02').map((s) => [s.difficulty, s.current, s.longest])).toEqual([
      ['easy', 1, 1],
      ['medium', 0, 0],
      ['hard', 2, 2],
      ['expert', 0, 0],
    ]);
  });

  it('counts a day once when a new generator made its puzzle again and it was solved again', () => {
    const log: SolveLog = [
      { identity: daily('2026-12-01'), version: GENERATOR_VERSION + 1, time: 60_000, date: '2026-12-01' },
      { identity: daily('2026-12-01'), version: GENERATOR_VERSION, time: 60_000, date: '2026-12-01' },
      { identity: daily('2026-12-02'), version: GENERATOR_VERSION, time: 60_000, date: '2026-12-02' },
    ];
    expect(streakOf(log, '2026-12-02')).toEqual({ current: 2, longest: 2 });
  });

  it('leaves out random and custom puzzles solved on the same days', () => {
    const log = solved([
      [{ kind: 'std', difficulty: 'easy', seed: 'a' }, '2026-12-01'],
      [{ kind: 'custom', width: 5, height: 5, seed: 'a' }, '2026-12-02'],
    ]);
    expect(streakOf(log, '2026-12-02')).toEqual({ current: 0, longest: 0 });
  });
});

describe('daily history', () => {
  const solve = (identity: Identity, date: string, time: number, version = GENERATOR_VERSION) => ({ identity, version, time, date });

  it("gives each day's solved difficulties with their times, played on the day or later", () => {
    const log: SolveLog = [
      solve(daily('2026-12-01', 'hard'), '2026-12-01', 400_000),
      solve(daily('2026-12-01'), '2026-12-03', 50_000),
      solve(daily('2026-12-02', 'expert'), '2026-12-02', 900_000),
      solve({ kind: 'std', difficulty: 'easy', seed: 'a' }, '2026-12-02', 30_000),
    ];
    expect(dailySolves(log)).toEqual(
      new Map([
        ['2026-12-01', { hard: 400_000, easy: 50_000 }],
        ['2026-12-02', { expert: 900_000 }],
      ]),
    );
  });

  it('takes the time from the latest generator when a day was solved again after it changed', () => {
    const log: SolveLog = [solve(daily('2026-12-01'), '2026-12-01', 60_000), solve(daily('2026-12-01'), '2026-12-05', 45_000, GENERATOR_VERSION + 1)];
    expect(dailySolves(log).get('2026-12-01')).toEqual({ easy: 45_000 });
  });
});

describe('the streak a result shows', () => {
  const solved = (solves: [Identity, string][]) => solves.reduce<SolveLog>((log, [identity, date]) => recordSolve(log, identity, 60_000, date).log, []);
  const log = solved([
    [daily('2026-12-01'), '2026-12-01'],
    [daily('2026-12-02'), '2026-12-02'],
    [daily('2026-11-30', 'hard'), '2026-12-02'],
  ]);

  it("is the difficulty's current streak for a daily puzzle solved on its day", () => {
    expect(streakFor(log, daily('2026-12-02'), '2026-12-02')).toBe(2);
    expect(streakFor(log, daily('2026-12-01'), '2026-12-02')).toBe(2);
  });

  it('is shown for no other puzzle: played back later, not solved, or not daily', () => {
    expect(streakFor(log, daily('2026-11-30', 'hard'), '2026-12-02')).toBeNull();
    expect(streakFor(log, daily('2026-12-02', 'medium'), '2026-12-02')).toBeNull();
    expect(streakFor(log, { kind: 'std', difficulty: 'easy', seed: 'a' }, '2026-12-02')).toBeNull();
  });
});

inEachZone(({ short, long }) => {
  /** Records solves as the game does: each dated by the device calendar at the moment it was finished. */
  const played = (solves: [Identity, Date][]) =>
    solves.reduce<SolveLog>((log, [identity, finished]) => recordSolve(log, identity, 60_000, localDate(finished)).log, []);

  it('runs through the nights the clocks change', () => {
    for (const day of [short, long]) {
      const days = [-1, 0, 1].map((n) => addDays(day, n));
      // Just after midnight, the hour Santiago skips on its short day, and late in the evening.
      const log = played(days.flatMap((date) => [[daily(date), at(date, 0, 30)], [daily(date, 'hard'), at(date, 23, 30)]] as [Identity, Date][]));
      for (const difficulty of ['easy', 'hard'] as const) {
        expect(streakOf(log, days[2], difficulty)).toEqual({ current: 3, longest: 3 });
        expect(streakOf(log, addDays(day, 2), difficulty)).toEqual({ current: 3, longest: 3 });
        expect(streakOf(log, addDays(day, 3), difficulty)).toEqual({ current: 0, longest: 3 });
      }
    }
  });

  it('runs across the end of a month, a year and a leap day', () => {
    for (const days of [
      ['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02'],
      ['2027-02-27', '2027-02-28', '2027-03-01', '2027-03-02'],
      ['2028-02-28', '2028-02-29', '2028-03-01', '2028-03-02'],
    ]) {
      const log = played(days.map((date) => [daily(date), at(date, 21)]));
      expect(streakOf(log, days[3])).toEqual({ current: 4, longest: 4 });
    }
  });

  it('counts a puzzle finished after midnight as solved, but not on its day', () => {
    const [before, day, after] = [-1, 0, 1].map((n) => addDays(short, n));
    const log = played([
      [daily(before), at(before, 20)],
      // Started before midnight, finished on the next day.
      [daily(day), at(after, 0, 5)],
      [daily(after), at(after, 9)],
    ]);
    expect(log.map((s) => s.date)).toEqual([before, after, after]);
    expect(statsTable(log).daily[0].solved).toBe(3);
    expect(streakOf(log, after)).toEqual({ current: 1, longest: 1 });
  });

  it('counts a day played back later as solved, but not toward a streak', () => {
    const [first, missed, third] = ['2026-12-01', '2026-12-02', '2026-12-03'];
    const log = played([
      [daily(first), at(first, 8)],
      [daily(third), at(third, 8)],
      [daily(missed), at(third, 9)],
    ]);
    expect(statsTable(log).daily[0].solved).toBe(3);
    expect(streakOf(log, third)).toEqual({ current: 1, longest: 1 });
  });
});
