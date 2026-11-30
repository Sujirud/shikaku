import { type Clue, type Puzzle, type Rect, sameRect } from './puzzle';
import { generatorParams } from './params';
import { faultLines, faultLinesMatter, partition } from './partition';
import { type Random, seededRandom } from './random';
import { solve } from './solver';

/**
 * Version of the generator's output. Any change that makes an existing identity produce a different
 * puzzle must increase it: it seeds the randomness, and links and saved games record it.
 */
export const GENERATOR_VERSION = 1;

/** Fresh layouts tried before giving up; each attempt is seeded from the identity and its number. */
const ATTEMPTS = 8;
/** Search nodes allowed per uniqueness check, counted rather than timed so every machine agrees. */
const SOLVER_BUDGET = 200_000;

export type Generated = {
  puzzle: Puzzle;
  /** The only solution: one rectangle per clue, indexed like `puzzle.clues`. */
  solution: Rect[];
};

/**
 * Builds the puzzle a key names on a board of the given size: the same key, size and generator
 * version always give the same puzzle, in every JavaScript engine. Returns null only if every
 * attempt fails, which no tested board does.
 */
export function generatePuzzle(width: number, height: number, key: string): Generated | null {
  const params = generatorParams(width, height);
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    const random = seededRandom(`v${GENERATOR_VERSION}|${key}|${attempt}`);
    // A straight line across the board gives away how it was cut, but a puzzle with one beats no puzzle.
    const allowFaults = !faultLinesMatter(width, height) || attempt === ATTEMPTS - 1;
    const pieces = partition(width, height, params, random);
    if (!allowFaults && faultLines(width, height, pieces).length > 0) continue;
    const generated = placeClues(width, height, pieces, random, allowFaults);
    if (generated) return generated;
  }
  return null;
}

const inside = (r: Rect, x: number, y: number) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
const randomClue = (r: Rect, random: Random): Clue => ({ x: r.x + random.int(r.w), y: r.y + random.int(r.h), n: r.w * r.h });

/**
 * Puts one clue in each piece, then repairs until the layout is the only solution: while a second
 * solution exists, a piece it changes gets its clue moved to a cell the other solution's rectangle
 * does not cover. Moves are tried first; the last rounds split the largest differing piece instead,
 * which always makes progress because smaller pieces have fewer alternatives (1×1 has none).
 */
function placeClues(width: number, height: number, input: Rect[], random: Random, allowFaults: boolean): Generated | null {
  const pieces = input.slice();
  const clues = pieces.map((r) => randomClue(r, random));
  const rounds = 4 * pieces.length + 40;
  const splitRounds = 10;
  for (let round = 0; round <= rounds; round++) {
    const { solutions, aborted } = solve({ width, height, clues }, 2, SOLVER_BUDGET);
    if (aborted) return null;
    if (solutions.length === 0) throw new Error('Generated clues have no solution');
    if (solutions.length === 1) {
      if (!allowFaults && faultLines(width, height, pieces).length > 0) return null;
      return { puzzle: { width, height, clues }, solution: pieces };
    }

    const other = solutions.find((s) => s.some((r, i) => !sameRect(r, pieces[i])))!;
    const differing: number[] = [];
    other.forEach((r, i) => {
      if (!sameRect(r, pieces[i])) differing.push(i);
    });

    if (round < rounds - splitRounds) {
      const i = differing[random.int(differing.length)];
      const own = pieces[i];
      const cells: [number, number][] = [];
      for (let y = own.y; y < own.y + own.h; y++)
        for (let x = own.x; x < own.x + own.w; x++) if (!inside(other[i], x, y)) cells.push([x, y]);
      const [x, y] = cells[random.int(cells.length)];
      clues[i] = { x, y, n: own.w * own.h };
      continue;
    }

    const i = differing.reduce((best, k) => (pieces[k].w * pieces[k].h > pieces[best].w * pieces[best].h ? k : best));
    const r = pieces[i];
    const vertical = r.w >= r.h;
    const k = (vertical ? r.w : r.h) >> 1;
    const halves: Rect[] = vertical
      ? [{ x: r.x, y: r.y, w: k, h: r.h }, { x: r.x + k, y: r.y, w: r.w - k, h: r.h }]
      : [{ x: r.x, y: r.y, w: r.w, h: k }, { x: r.x, y: r.y + k, w: r.w, h: r.h - k }];
    const c = clues[i];
    const halfClues = halves.map((half) => (inside(half, c.x, c.y) ? { x: c.x, y: c.y, n: half.w * half.h } : randomClue(half, random)));
    pieces.splice(i, 1, ...halves);
    clues.splice(i, 1, ...halfClues);
  }
  return null;
}
