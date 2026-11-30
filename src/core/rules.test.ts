import { describe, expect, it } from 'vitest';
import { generatePuzzle } from './generator';
import type { Puzzle } from './puzzle';
import { isSolved, pieceStatus } from './rules';

// 2×2 board with a 2 in two opposite corners: two pairs side by side, or two pairs stacked.
const twoWays: Puzzle = { width: 2, height: 2, clues: [{ x: 0, y: 0, n: 2 }, { x: 1, y: 1, n: 2 }] };

describe('pieceStatus', () => {
  const clues = [{ x: 1, y: 1, n: 4 }, { x: 3, y: 1, n: 2 }];
  it.each([
    ['correct', { x: 0, y: 0, w: 2, h: 2 }],
    ['noClue', { x: 0, y: 2, w: 4, h: 1 }],
    ['wrongSize', { x: 1, y: 1, w: 1, h: 1 }],
    ['manyClues', { x: 1, y: 1, w: 3, h: 1 }],
  ])('tells a %s piece', (status, piece) => {
    expect(pieceStatus(clues, piece)).toBe(status);
  });
});

describe('isSolved', () => {
  it('accepts every answer that follows the rules', () => {
    expect(isSolved(twoWays, [{ x: 0, y: 0, w: 2, h: 1 }, { x: 0, y: 1, w: 2, h: 1 }])).toBe(true);
    expect(isSolved(twoWays, [{ x: 0, y: 0, w: 1, h: 2 }, { x: 1, y: 0, w: 1, h: 2 }])).toBe(true);
  });

  it("accepts a generated puzzle's solution", () => {
    const { puzzle, solution } = generatePuzzle(8, 8, 'rules')!;
    expect(isSolved(puzzle, solution)).toBe(true);
    expect(isSolved(puzzle, solution.slice(1))).toBe(false);
  });

  it('refuses a board with an empty cell, a broken piece or overlapping pieces', () => {
    expect(isSolved(twoWays, [{ x: 0, y: 0, w: 2, h: 1 }])).toBe(false);
    expect(isSolved(twoWays, [{ x: 0, y: 0, w: 2, h: 1 }, { x: 0, y: 1, w: 1, h: 1 }, { x: 1, y: 1, w: 1, h: 1 }])).toBe(false);
    // Areas add up to the board, but the pieces overlap and leave a cell empty.
    expect(isSolved(twoWays, [{ x: 0, y: 0, w: 2, h: 1 }, { x: 1, y: 0, w: 1, h: 2 }])).toBe(false);
  });
});
