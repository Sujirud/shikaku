import { describe, expect, it } from 'vitest';
import { countSolutionsBruteForce } from './bruteForce';
import { generatorParams } from './params';
import { partition } from './partition';
import type { Clue } from './puzzle';
import { seededRandom } from './random';
import { solve } from './solver';

const SEEDS = import.meta.env.MODE === 'sweep' ? 150 : 40;

describe('solve', () => {
  // Clues dropped at random into a layout usually allow several solutions, which exercises counting.
  it('counts the same solutions as brute force on small boards', () => {
    let compared = 0;
    let ambiguous = 0;
    const mismatches: string[] = [];
    for (const [width, height] of [[3, 3], [4, 4], [5, 5], [6, 6], [4, 6], [2, 6], [1, 6], [6, 5]]) {
      const params = generatorParams(width, height);
      for (let s = 0; s < SEEDS; s++) {
        const random = seededRandom(`solver|${width}x${height}|${s}`);
        const pieces = partition(width, height, params, random);
        const clues: Clue[] = pieces.map((r) => ({ x: r.x + random.int(r.w), y: r.y + random.int(r.h), n: r.w * r.h }));
        const puzzle = { width, height, clues };
        const exact = solve(puzzle, 1000, Infinity).solutions.length;
        const brute = countSolutionsBruteForce(puzzle, 1000);
        compared++;
        if (exact > 1) ambiguous++;
        if (exact !== brute) mismatches.push(`${width}x${height} #${s}: ${exact} vs ${brute}`);
      }
    }
    expect(mismatches).toEqual([]);
    expect(ambiguous).toBeGreaterThan(compared / 10);
  });

  it('stops at the solution limit, and when the node budget runs out', () => {
    const twoWays = { width: 2, height: 2, clues: [{ x: 0, y: 0, n: 2 }, { x: 1, y: 1, n: 2 }] };
    expect(solve(twoWays, 1, Infinity).solutions).toHaveLength(1);
    expect(solve(twoWays, 5, Infinity).solutions).toHaveLength(2);
    expect(solve(twoWays, 5, 0).aborted).toBe(true);
  });
});
