// The record of solved puzzles, kept between visits. Everything the game knows about past solves
// comes from it, so clearing it resets all of that at once.
import { isCalendarDate } from './calendar';
import { type DifficultyId, difficulties } from './difficulty';
import { GENERATOR_VERSION } from './generator';
import { type Identity, identityKey, parseQuery, toQuery } from './identity';

/** A puzzle's first solve: the puzzle and the generator version that made it, the time taken and the local date it was finished. */
export type Solve = { identity: Identity; version: number; time: number; date: string };

/** Solves in the order they happened. */
export type SolveLog = readonly Solve[];

/** Stats are kept per group: each difficulty of random puzzles, each custom size (20×15 is not 15×20), each daily difficulty. */
export type Group = { kind: 'std' | 'daily'; difficulty: DifficultyId } | { kind: 'custom'; width: number; height: number };

function groupOf(id: Identity): Group {
  return id.kind === 'custom' ? { kind: 'custom', width: id.width, height: id.height } : { kind: id.kind, difficulty: id.difficulty };
}

const groupKey = (group: Group) => (group.kind === 'custom' ? `custom|${group.width}x${group.height}` : `${group.kind}|${group.difficulty}`);

/** A solve was added; added and faster than any before it in its group; or not added because the puzzle was solved before. */
export type SolveResult = 'recorded' | 'newBest' | 'alreadySolved';

/**
 * Adds the solve of a puzzle made by the current generator, unless that puzzle was solved before.
 * The time is kept to the second the player saw, so a new best is always visibly faster; the first
 * solve of a group has nothing to beat and is never a new best.
 */
export function recordSolve(log: SolveLog, identity: Identity, elapsed: number, date: string): { log: SolveLog; result: SolveResult } {
  const key = identityKey(identity);
  if (log.some((s) => s.version === GENERATOR_VERSION && identityKey(s.identity) === key)) return { log, result: 'alreadySolved' };
  const time = Math.floor(elapsed / 1000) * 1000;
  const group = groupKey(groupOf(identity));
  const best = bestTime(log.filter((s) => groupKey(groupOf(s.identity)) === group));
  return {
    log: [...log, { identity, version: GENERATOR_VERSION, time, date }],
    result: best !== null && time < best ? 'newBest' : 'recorded',
  };
}

const bestTime = (solves: readonly Solve[]) => solves.reduce<number | null>((best, s) => (best === null || s.time < best ? s.time : best), null);

/** A group's solves: how many, the best time and the average time, rounded to the second like every time shown. */
export type GroupStats = { group: Group; solved: number; best: number | null; average: number | null };

/**
 * The stats of every group in the order the Stats dialog lists them: the four difficulties of random
 * puzzles and of daily puzzles, solved or not, and each custom size solved, the most recently solved
 * first. Solves from every generator version count.
 */
export function statsTable(log: SolveLog): { std: GroupStats[]; custom: GroupStats[]; daily: GroupStats[] } {
  const groups = new Map<string, { group: Group; solves: Solve[] }>();
  for (const solve of log) {
    const group = groupOf(solve.identity);
    const key = groupKey(group);
    const entry = groups.get(key) ?? { group, solves: [] };
    entry.solves.push(solve);
    // Moving a group to the end on each solve leaves the most recently solved last.
    groups.delete(key);
    groups.set(key, entry);
  }
  const stats = (group: Group): GroupStats => {
    const solves = groups.get(groupKey(group))?.solves ?? [];
    if (solves.length === 0) return { group, solved: 0, best: null, average: null };
    const total = solves.reduce((sum, s) => sum + s.time, 0);
    return { group, solved: solves.length, best: bestTime(solves), average: Math.round(total / solves.length / 1000) * 1000 };
  };
  const customs = [...groups.values()].map((entry) => entry.group).filter((group) => group.kind === 'custom').reverse();
  return {
    std: difficulties.map((d) => stats({ kind: 'std', difficulty: d.id })),
    custom: customs.map(stats),
    daily: difficulties.map((d) => stats({ kind: 'daily', difficulty: d.id })),
  };
}

/** Each puzzle is kept as its link query, which is checked like any link and carries the generator version. */
type StoredSolve = { query: string; time: number; date: string };

export function storeLog(log: SolveLog): StoredSolve[] {
  return log.map(({ identity, version, time, date }) => ({ query: toQuery(identity, version), time, date }));
}

/** The solves in stored data. A broken solve is left out on its own, so one bad entry does not cost the whole record. */
export function readLog(data: unknown): Solve[] {
  if (!Array.isArray(data)) return [];
  return data.flatMap((entry: unknown) => {
    if (typeof entry !== 'object' || entry === null) return [];
    const { query, time, date } = entry as Record<string, unknown>;
    const link = typeof query === 'string' ? parseQuery(`?${query}`) : null;
    if (!link || !Number.isInteger(time) || (time as number) < 0 || typeof date !== 'string' || !isCalendarDate(date)) return [];
    return [{ identity: link.identity, version: link.version, time: time as number, date }];
  });
}
