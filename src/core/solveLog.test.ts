import { describe, expect, it } from 'vitest';
import { GENERATOR_VERSION } from './generator';
import type { Identity } from './identity';
import { readLog, recordSolve, type SolveLog, statsTable, storeLog } from './solveLog';

const easy = (seed: string): Identity => ({ kind: 'std', difficulty: 'easy', seed });
const custom = (width: number, height: number, seed = 'abc'): Identity => ({ kind: 'custom', width, height, seed });
const daily = (date: string): Identity => ({ kind: 'daily', date, difficulty: 'easy' });
const DAY = '2026-12-02';
// Versions start at 1, so another generator is a later one here.
const OTHER_VERSION = GENERATOR_VERSION + 1;

/** Records each solve in turn, as the game does, and gives the log with each one's result. */
function solveAll(solves: [Identity, number][], log: SolveLog = []) {
  const results = solves.map(([identity, elapsed]) => {
    const recorded = recordSolve(log, identity, elapsed, DAY);
    log = recorded.log;
    return recorded.result;
  });
  return { log, results };
}

describe('recording a solve', () => {
  it('keeps the first solve of each puzzle and turns away the ones after it', () => {
    const { log, results } = solveAll([
      [easy('a'), 50_000],
      [easy('a'), 20_000],
      [easy('b'), 60_000],
    ]);
    expect(results).toEqual(['recorded', 'alreadySolved', 'recorded']);
    expect(log).toEqual([
      { identity: easy('a'), version: GENERATOR_VERSION, time: 50_000, date: DAY },
      { identity: easy('b'), version: GENERATOR_VERSION, time: 60_000, date: DAY },
    ]);
  });

  it('counts a puzzle another generator made as unsolved, since it was a different board', () => {
    const older: SolveLog = [{ identity: easy('a'), version: OTHER_VERSION, time: 50_000, date: DAY }];
    expect(recordSolve(older, easy('a'), 40_000, DAY).result).toBe('newBest');
  });

  it('calls only a time under the best of the same group a new best, and never a group\'s first', () => {
    const { results } = solveAll([
      [easy('a'), 50_000],
      [easy('b'), 50_000],
      [easy('c'), 49_000],
      [easy('d'), 55_000],
      // Daily easy and 15×20 beat the best of easy and of 20×15, but each is the first of its own group.
      [daily('2026-12-01'), 30_000],
      [custom(20, 15), 90_000],
      [custom(15, 20), 70_000],
      [custom(20, 15, 'xyz'), 80_000],
    ]);
    expect(results).toEqual(['recorded', 'recorded', 'newBest', 'recorded', 'recorded', 'recorded', 'recorded', 'newBest']);
  });

  it('keeps the time to the second the player saw, so a new best is always visibly faster', () => {
    const { log, results } = solveAll([
      [easy('a'), 41_000],
      [easy('b'), 41_999],
      [easy('c'), 40_999],
    ]);
    expect(results).toEqual(['recorded', 'recorded', 'newBest']);
    expect(log.map((s) => s.time)).toEqual([41_000, 41_000, 40_000]);
  });
});

describe('stats table', () => {
  it('lists every difficulty, and custom sizes from the most recently solved', () => {
    const { log } = solveAll([
      [easy('a'), 41_000],
      [easy('b'), 42_000],
      [easy('c'), 42_000],
      [custom(20, 15), 90_000],
      [custom(15, 20), 99_000],
      [custom(20, 15, 'xyz'), 80_000],
      [daily('2026-12-01'), 30_000],
    ]);
    const { std, custom: customRows, daily: dailyRows } = statsTable(log);
    expect(std).toEqual([
      { group: { kind: 'std', difficulty: 'easy' }, solved: 3, best: 41_000, average: 42_000 },
      { group: { kind: 'std', difficulty: 'medium' }, solved: 0, best: null, average: null },
      { group: { kind: 'std', difficulty: 'hard' }, solved: 0, best: null, average: null },
      { group: { kind: 'std', difficulty: 'expert' }, solved: 0, best: null, average: null },
    ]);
    expect(customRows).toEqual([
      { group: { kind: 'custom', width: 20, height: 15 }, solved: 2, best: 80_000, average: 85_000 },
      { group: { kind: 'custom', width: 15, height: 20 }, solved: 1, best: 99_000, average: 99_000 },
    ]);
    expect(dailyRows.map((row) => [row.group, row.solved])).toEqual([
      [{ kind: 'daily', difficulty: 'easy' }, 1],
      [{ kind: 'daily', difficulty: 'medium' }, 0],
      [{ kind: 'daily', difficulty: 'hard' }, 0],
      [{ kind: 'daily', difficulty: 'expert' }, 0],
    ]);
  });

  it('counts solves of every generator version', () => {
    const log: SolveLog = [
      { identity: easy('a'), version: OTHER_VERSION, time: 30_000, date: DAY },
      { identity: easy('a'), version: GENERATOR_VERSION, time: 40_000, date: DAY },
    ];
    expect(statsTable(log).std[0]).toMatchObject({ solved: 2, best: 30_000, average: 35_000 });
  });
});

describe('stored log', () => {
  const log: SolveLog = [
    { identity: easy('a|b&c=d'), version: GENERATOR_VERSION, time: 41_000, date: '2026-11-30' },
    { identity: custom(20, 15), version: OTHER_VERSION, time: 90_000, date: '2026-12-01' },
    { identity: daily('2026-12-01'), version: GENERATOR_VERSION, time: 30_000, date: '2026-12-02' },
  ];
  const stored = () => JSON.parse(JSON.stringify(storeLog(log)));

  it('comes back as it was stored, each solve with the generator version that made its puzzle', () => {
    expect(readLog(stored())).toEqual(log);
  });

  it('drops only the solves that are broken, keeping the rest of the record', () => {
    const broken: ((solve: Record<string, unknown>) => void)[] = [
      (s) => (s.query = 'd=impossible&s=x'),
      (s) => (s.time = -1000),
      (s) => (s.time = '41'),
      (s) => (s.date = '2026-02-30'),
      (s) => delete s.date,
    ];
    for (const breakIt of broken) {
      const data = stored();
      breakIt(data[1]);
      expect(readLog(data)).toEqual([log[0], log[2]]);
    }
    expect(readLog(null)).toEqual([]);
    expect(readLog({ query: 'd=easy&s=a' })).toEqual([]);
  });
});
