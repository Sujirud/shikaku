import { describe, expect, it } from 'vitest';
import { countSolutionsBruteForce } from './bruteForce';
import { type Generated, generatePuzzle } from './generator';
import { identityKey, puzzleFor } from './identity';
import { generatorParams } from './params';
import type { Puzzle } from './puzzle';
import { sampleIdentities } from './sampleIdentities';
import { solve } from './solver';

const SWEEP = import.meta.env.MODE === 'sweep';

/** FNV-1a of the clue list: a short, stable name for a whole puzzle. */
function fingerprint({ width, height, clues }: Puzzle): string {
  const text = `${width}x${height}:${clues.map((c) => `${c.x},${c.y},${c.n}`).join(';')}`;
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(16).padStart(8, '0');
}

/** Problems that make a generated puzzle invalid; empty when the hidden solution is a correct answer. */
function invalidities({ puzzle, solution }: Generated): string[] {
  const { width, height, clues } = puzzle;
  const problems: string[] = [];
  const { maxArea } = generatorParams(width, height);
  const owner = new Int32Array(width * height).fill(-1);
  if (solution.length !== clues.length) problems.push('one rectangle per clue');
  solution.forEach((r, i) => {
    if (r.x < 0 || r.y < 0 || r.w < 1 || r.h < 1 || r.x + r.w > width || r.y + r.h > height) problems.push(`rect ${i} off the board`);
    if (r.w * r.h > maxArea) problems.push(`rect ${i} larger than ${maxArea}`);
    for (let y = r.y; y < r.y + r.h; y++)
      for (let x = r.x; x < r.x + r.w; x++) {
        if (owner[y * width + x] >= 0) problems.push(`cell ${x},${y} covered twice`);
        owner[y * width + x] = i;
      }
  });
  if (owner.includes(-1)) problems.push('a cell is not covered');
  const cluesPerRect = new Int32Array(solution.length);
  clues.forEach((c, i) => {
    const r = solution[i];
    if (c.n !== r.w * r.h) problems.push(`clue ${i} is not its rectangle's area`);
    if (c.x < r.x || c.y < r.y || c.x >= r.x + r.w || c.y >= r.y + r.h) problems.push(`clue ${i} outside its rectangle`);
    cluesPerRect[owner[c.y * width + c.x]]++;
  });
  if (cluesPerRect.some((n) => n !== 1)) problems.push('a rectangle without exactly one clue');
  return problems;
}

describe('generatePuzzle', () => {
  // Shared links and saved games name puzzles by identity, so these must never change without
  // increasing GENERATOR_VERSION.
  it('builds the pinned puzzle for each sample identity', () => {
    const prints = Object.fromEntries(sampleIdentities.map((id) => [identityKey(id), fingerprint(puzzleFor(id)!.puzzle)]));
    expect(prints).toEqual({
      'std|easy|a1b2c3': '601a7918',
      'std|easy|zz9x0q': '3d4fd087',
      'std|medium|k3j9x2': '11a33176',
      'std|medium|Hello world': '9327bdc5',
      'std|hard|k3j9x2': '12fac895',
      'std|hard|ก้อนหิน 🪨': '258fef6e',
      'std|expert|k3j9x2': '469ee0e2',
      'std|expert|a|b&c=d': '5452ff9d',
      'custom|1x1|one': 'f235b522',
      'custom|1x20|strip': 'f76ab077',
      'custom|20x1|strip': '0d2bda7a',
      'custom|2x36|k3j9x2': 'a72a9150',
      'custom|3x30|k3j9x2': '08939608',
      'custom|7x5|k3j9x2': '19404c85',
      'custom|20x15|k3j9x2': 'eb0d6df7',
      'custom|36x36|k3j9x2': '8310c94e',
      'daily|2026-11-30|easy': '886b1b92',
      'daily|2026-11-30|expert': '31d8caf0',
      'daily|2027-02-28|medium': 'bf92659d',
      'daily|2028-02-29|hard': 'faf586c9',
    });
  });

  const small = [[1, 1], [1, 2], [2, 1], [2, 2], [1, 6], [6, 1], [2, 6], [3, 3], [4, 4], [4, 6], [5, 5], [6, 5], [6, 6]];
  const large = [[1, 20], [2, 36], [3, 30], [36, 2], [8, 8], [7, 13], [12, 12], [16, 16], [20, 15], [36, 36]];

  it('gives every puzzle exactly one solution, its hidden one', () => {
    const failures: string[] = [];
    for (const [width, height] of [...small, ...large]) {
      const area = width * height;
      const seeds = (SWEEP ? 200 : 30) / (area > 400 ? 10 : 1);
      for (let s = 0; s < seeds; s++) {
        const name = `${width}x${height} #${s}`;
        const generated = generatePuzzle(width, height, `custom|${width}x${height}|${s}`);
        if (!generated) {
          failures.push(`${name}: no puzzle`);
          continue;
        }
        failures.push(...invalidities(generated).map((p) => `${name}: ${p}`));
        const { solutions, aborted } = solve(generated.puzzle, 2, Infinity);
        if (aborted || solutions.length !== 1) failures.push(`${name}: ${solutions.length} solutions`);
        else if (JSON.stringify(solutions[0]) !== JSON.stringify(generated.solution)) failures.push(`${name}: another solution`);
        if (area <= 36 && countSolutionsBruteForce(generated.puzzle, 2) !== 1) failures.push(`${name}: brute force disagrees`);
      }
    }
    expect(failures).toEqual([]);
  });
});

// Speed depends on the machine, so the full sweep reports it instead of asserting it.
it.runIf(SWEEP)('reports generation time', () => {
  const lines = ['board      p50 ms  p95 ms  max ms'];
  const sizes = [[1, 1, 50], [5, 5, 200], [8, 8, 200], [12, 12, 200], [16, 16, 200], [24, 24, 40], [36, 36, 20], [1, 20, 50], [2, 36, 50], [3, 30, 50]];
  for (const [width, height, count] of sizes) {
    const times: number[] = [];
    for (let s = 0; s < count; s++) {
      const start = performance.now();
      generatePuzzle(width, height, `time|${width}x${height}|${s}`);
      times.push(performance.now() - start);
    }
    times.sort((a, b) => a - b);
    const at = (q: number) => times[Math.min(count - 1, Math.floor(q * count))].toFixed(1).padStart(8);
    lines.push(`${`${width}×${height}`.padEnd(8)}${at(0.5)}${at(0.95)}${at(1)}`);
  }
  console.log(lines.join('\n'));
});
