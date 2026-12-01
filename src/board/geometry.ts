// Board proportions, all relative to the cell size.
export const GAP = 0.09; // space between cells
export const PADDING = 0.32; // panel padding around the cells

/** Board width or height in units of one cell: n cells, n-1 gaps and padding on both sides. */
function boardSpan(cells: number): number {
  return cells * (1 + GAP) - GAP + 2 * PADDING;
}

/** Largest cell size that fits the whole board inside the area with a margin on every side ("100%" zoom). */
export function fitCellSize(cols: number, rows: number, areaWidth: number, areaHeight: number, margin = 16): number {
  const w = Math.max(0, areaWidth - 2 * margin) / boardSpan(cols);
  const h = Math.max(0, areaHeight - 2 * margin) / boardSpan(rows);
  return Math.min(w, h);
}

/**
 * The cell under a point, given relative to the board's box (panel padding included) and the
 * box's rendered size, so it holds at any zoom. A point in a gap belongs to the cell before it;
 * points beyond the cells are clamped to the nearest one, which is how a drag released outside
 * the board ends at its edge.
 */
export function cellAt(x: number, y: number, width: number, height: number, cols: number, rows: number): { x: number; y: number } {
  const index = (offset: number, size: number, count: number) => {
    const units = (offset / size) * boardSpan(count) - PADDING;
    return Math.min(count - 1, Math.max(0, Math.floor(units / (1 + GAP))));
  };
  return { x: index(x, width, cols), y: index(y, height, rows) };
}
