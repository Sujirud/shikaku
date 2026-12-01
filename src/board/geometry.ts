// Board proportions, all relative to the cell size, so the board looks the same at every size and zoom.
export const GAP = 0.09; // space between columns
export const LIP = 0.05; // darker "pressable" edge under each cell and piece
export const PADDING = 0.32; // panel padding around the cells

// A row is spaced by the gap plus its lip, so the space that shows between rows matches the space
// between columns. The bottom padding also holds the last row's lip.
const PITCH_X = 1 + GAP;
const PITCH_Y = 1 + GAP + LIP;

/** Space kept between a fitted board and the edges of its area. */
export const FIT_MARGIN = 16;

/** Board width in cells: n cells, n-1 gaps and the padding on both sides. */
export const spanX = (cols: number) => cols * PITCH_X - GAP + 2 * PADDING;
/** Board height in cells: n cells with their lips, n-1 gaps and the padding on both sides. */
export const spanY = (rows: number) => rows * PITCH_Y - GAP + 2 * PADDING;

/** Largest cell size that fits the whole board inside the area with a margin on every side ("100%" zoom). */
export function fitCellSize(cols: number, rows: number, areaWidth: number, areaHeight: number): number {
  const w = Math.max(0, areaWidth - 2 * FIT_MARGIN) / spanX(cols);
  const h = Math.max(0, areaHeight - 2 * FIT_MARGIN) / spanY(rows);
  return Math.min(w, h);
}

/**
 * The cell under a point, given relative to the board's box (panel padding included) and the
 * box's rendered size, so it holds at any zoom. A point in a gap belongs to the cell before it;
 * points beyond the cells are clamped to the nearest one, which is how a drag released outside
 * the board ends at its edge.
 */
export function cellAt(x: number, y: number, width: number, height: number, cols: number, rows: number): { x: number; y: number } {
  const index = (offset: number, size: number, count: number, span: number, pitch: number) => {
    const units = (offset / size) * span - PADDING;
    return Math.min(count - 1, Math.max(0, Math.floor(units / pitch)));
  };
  return { x: index(x, width, cols, spanX(cols), PITCH_X), y: index(y, height, rows, spanY(rows), PITCH_Y) };
}

/** The middle of a cell, relative to the board's box of the given rendered width. */
export function cellCentre(x: number, y: number, width: number, cols: number): { x: number; y: number } {
  const cell = width / spanX(cols);
  return { x: (PADDING + x * PITCH_X + 0.5) * cell, y: (PADDING + y * PITCH_Y + 0.5) * cell };
}
