// Board proportions, all relative to the cell size.
export const GAP = 0.09; // space between cells
export const PADDING = 0.32; // panel padding around the cells

/** Board width or height in units of one cell: n cells, n-1 gaps and padding on both sides. */
export function boardSpan(cells: number): number {
  return cells * (1 + GAP) - GAP + 2 * PADDING;
}

/** Largest cell size that fits the whole board inside the area with a margin on every side ("100%" zoom). */
export function fitCellSize(cols: number, rows: number, areaWidth: number, areaHeight: number, margin = 16): number {
  const w = Math.max(0, areaWidth - 2 * margin) / boardSpan(cols);
  const h = Math.max(0, areaHeight - 2 * margin) / boardSpan(rows);
  return Math.min(w, h);
}
