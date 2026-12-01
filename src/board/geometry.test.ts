import { describe, expect, it } from 'vitest';
import { cellAt, cellCentre, fitCellSize, GAP, LIP, PADDING } from './geometry';

// A 5×4 board drawn with 10px cells: 6 cells wide and 5.11 cells high once the padding, the gaps
// and the row lips are counted.
const [cols, rows] = [5, 4];
const [width, height] = [60, 51.1];

describe('cellAt', () => {
  it('finds the cell under the middle of every cell, at any rendered size', () => {
    for (const scale of [1, 2.5])
      for (let y = 0; y < rows; y++)
        for (let x = 0; x < cols; x++) {
          const centre = cellCentre(x, y, width * scale, cols);
          expect(cellAt(centre.x, centre.y, width * scale, height * scale, cols, rows)).toEqual({ x, y });
        }
  });

  it('gives a gap, and a lip under a row, to the cell before it', () => {
    const afterColumn = (PADDING + 1 + GAP / 2) * 10;
    const belowRowLip = (PADDING + 1 + LIP + GAP / 2) * 10;
    expect(cellAt(afterColumn, belowRowLip, width, height, cols, rows)).toEqual({ x: 0, y: 0 });
  });

  it('clamps points on the panel edge or outside the board to the nearest cell', () => {
    expect(cellAt(1, 1, width, height, cols, rows)).toEqual({ x: 0, y: 0 });
    expect(cellAt(-50, 500, width, height, cols, rows)).toEqual({ x: 0, y: 3 });
    expect(cellAt(999, -1, width, height, cols, rows)).toEqual({ x: 4, y: 0 });
  });
});

describe('fitCellSize', () => {
  it('fits the board by its taller side when rows take more room than columns', () => {
    // 4 columns span 4.91 cells and 4 rows 5.11 cells, so a square area is limited by the height.
    expect(fitCellSize(4, 4, 5.11 * 10 + 32, 5.11 * 10 + 32)).toBeCloseTo(10);
  });
});
