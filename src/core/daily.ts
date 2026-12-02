// Daily puzzles: four a day, one per difficulty, named by the date on the device's calendar, so
// everyone whose date is the same gets the same puzzles.
import { dayNumber } from './calendar';
import { type DifficultyId, difficulties } from './difficulty';
import type { PuzzleLink } from './identity';
import type { SolveLog } from './solveLog';

/** The day of the first daily puzzles. */
export const FIRST_DAILY = '2026-11-30';

/**
 * The puzzle a link opens on a date. A daily puzzle from before the first day opens nothing, as does
 * any daily one while the device's date is before it. One from a day still to come opens today's of
 * the same difficulty: a day's puzzles are not played before their day.
 */
export function openedOn(link: PuzzleLink, today: string): PuzzleLink | null {
  const { identity } = link;
  if (identity.kind !== 'daily') return link;
  if (identity.date < FIRST_DAILY || today < FIRST_DAILY) return null;
  return identity.date > today ? { ...link, identity: { ...identity, date: today } } : link;
}

/** For one difficulty: the days in a row that end today or yesterday, and the most days in a row ever. */
export type DailyStreak = { difficulty: DifficultyId; current: number; longest: number };

/**
 * Each difficulty's streak: days in a row whose daily puzzle was solved on its own date. A day played
 * back later counts as solved but not here. Today still to play does not break the streak.
 */
export function streaks(log: SolveLog, today: string): DailyStreak[] {
  return difficulties.map(({ id: difficulty }) => {
    const days = new Set<number>();
    for (const { identity, date } of log)
      if (identity.kind === 'daily' && identity.difficulty === difficulty && date === identity.date) days.add(dayNumber(date));

    let longest = 0;
    for (const day of days) {
      // Count each run once, from its first day.
      if (days.has(day - 1)) continue;
      let length = 1;
      while (days.has(day + length)) length++;
      longest = Math.max(longest, length);
    }

    let day = dayNumber(today);
    if (!days.has(day)) day--;
    let current = 0;
    while (days.has(day - current)) current++;
    return { difficulty, current, longest };
  });
}
