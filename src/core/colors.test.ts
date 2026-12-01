import { describe, expect, it } from 'vitest';
import { chooseColor, colorChoices } from './colors';
import type { Piece } from './game';

const piece = (x: number, y: number, w: number, h: number, color: number): Piece => ({ x, y, w, h, color });
const target = { x: 2, y: 2, w: 2, h: 2 };

describe('colorChoices', () => {
  it('leaves out the colours of pieces sharing an edge, but not a corner', () => {
    const far = [3, 4, 5, 6, 7].map((c) => piece(10 + c, 10, 1, 1, c));
    const pieces = [piece(0, 2, 2, 1, 0), piece(2, 4, 1, 1, 1), piece(4, 0, 1, 2, 2), ...far];
    expect(colorChoices(pieces, target)).toEqual([2, 3, 4, 5, 6, 7]);
  });

  it('keeps only the least used of the allowed colours', () => {
    const pieces = [piece(0, 0, 1, 1, 2), piece(6, 6, 1, 1, 3), piece(6, 0, 1, 1, 3), piece(0, 6, 1, 1, 4), piece(8, 8, 1, 1, 5)];
    // 2–5 are used, 0, 1, 6 and 7 are not.
    expect(colorChoices(pieces, target)).toEqual([0, 1, 6, 7]);
    const busy = [...Array(8).keys()].map((c) => piece(10 + c, 0, 1, 1, c)).concat(piece(10, 1, 1, 1, 0), piece(1, 2, 1, 1, 1));
    // 0 and 1 are used twice, the rest once, and 1 also touches the target: 2–7 tie.
    expect(colorChoices(busy, target)).toEqual([2, 3, 4, 5, 6, 7]);
  });

  it('falls back to the least used of all colours when the neighbours use all eight', () => {
    const cellsAround = [[1, 2], [1, 3], [4, 2], [4, 3], [2, 1], [3, 1], [2, 4], [3, 4]];
    const ring = cellsAround.map(([x, y], c) => piece(x, y, 1, 1, c)).concat(piece(9, 9, 1, 1, 4), piece(9, 8, 1, 1, 6));
    expect(colorChoices(ring, target)).toEqual([0, 1, 2, 3, 5, 7]);
  });

  it('judges the board without the pieces the new one replaces', () => {
    const covered = piece(2, 2, 1, 1, 0);
    const neighbour = piece(1, 2, 1, 1, 1);
    expect(colorChoices([covered, neighbour], target)).toEqual([0, 2, 3, 4, 5, 6, 7]);
  });
});

describe('chooseColor', () => {
  it('keeps the current colour while it is still a choice, so the aim does not flicker', () => {
    expect(chooseColor([1, 4, 6], 4, () => 0)).toBe(4);
  });

  it('draws among the choices otherwise', () => {
    expect(chooseColor([1, 4, 6], 3, () => 2)).toBe(6);
    expect(chooseColor([1, 4, 6], null, (n) => n - 3)).toBe(1);
  });
});
