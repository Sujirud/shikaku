import { describe, expect, it } from 'vitest';
import { cellAt, GAP, PADDING } from './geometry';

// A 5×4 board drawn with 10px cells: 60px wide, 49.1px high.
const pitch = 1 + GAP;
const centre = (i: number) => PADDING + i * pitch + 0.5;
const [width, height] = [60, 49.1];

describe('cellAt', () => {
  it('finds the cell under a point at any rendered size', () => {
    expect(cellAt(centre(2) * 10, centre(1) * 10, width, height, 5, 4)).toEqual({ x: 2, y: 1 });
    expect(cellAt(centre(2) * 25, centre(1) * 25, width * 2.5, height * 2.5, 5, 4)).toEqual({ x: 2, y: 1 });
  });

  it('gives a gap to the cell before it', () => {
    expect(cellAt((PADDING + 1 + GAP / 2) * 10, centre(3) * 10, width, height, 5, 4)).toEqual({ x: 0, y: 3 });
  });

  it('clamps points on the panel edge or outside the board to the nearest cell', () => {
    expect(cellAt(1, 1, width, height, 5, 4)).toEqual({ x: 0, y: 0 });
    expect(cellAt(-50, 500, width, height, 5, 4)).toEqual({ x: 0, y: 3 });
    expect(cellAt(999, -1, width, height, 5, 4)).toEqual({ x: 4, y: 0 });
  });
});
