// Daily puzzles: four a day, one per difficulty, named by the date on the device's calendar, so
// everyone whose date is the same gets the same puzzles.
import type { PuzzleLink } from './identity';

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
