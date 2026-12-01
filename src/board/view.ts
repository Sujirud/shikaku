// Where the board sits in its area and how far it is zoomed, kept apart from the DOM so the limits
// can be tested.

import { cellCentre, FIT_MARGIN, fitCellSize, spanX, spanY } from './geometry';

/**
 * The player's view of the board. The zoom is relative to the fitted size, so 1 is "100%" at any
 * window size. The centre is the board point shown in the middle of the area, as a share of the
 * board's width and height, so a resized window keeps the same part of the board in the middle.
 */
export type View = { zoom: number; centreX: number; centreY: number };

/** How every puzzle opens: the whole board, fitted and centred. */
export const FITTED: View = { zoom: 1, centreX: 0.5, centreY: 0.5 };

/** The area the board is shown in, in px, and the board's size in cells. */
export type Frame = { width: number; height: number; cols: number; rows: number };

/** The board as shown: the zoom within its limits, the cell size and the board's box in the area. */
type Layout = { zoom: number; cell: number; x: number; y: number; width: number; height: number };

const MIN_ZOOM = 0.5;
/** Zooming in stops once cells are this wide, unless a fitted board already has larger cells. */
const MAX_CELL = 96;
const ZOOM_STEPS = [0.5, 0.75, 1, 1.5, 2, 3, 4, 6, 8];
/** How far, as a share of the area, the board may be moved past the area's edges. */
const OVERSCROLL = 0.15;
/** Distance from the area's edge within which aiming moves the board. */
const EDGE = 32;
/** Auto-pan speed in px per ms with the pointer on or past the edge; it slows to nothing at EDGE. */
const EDGE_SPEED = 1;
/** Largest wheel step, in px, that zooms at once: a mouse notch is ~100px, a pinch sends many small steps. */
const WHEEL_STEP = 20;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const fit = (frame: Frame) => fitCellSize(frame.cols, frame.rows, frame.width, frame.height);

export function zoomLimits(frame: Frame): { min: number; max: number } {
  return { min: MIN_ZOOM, max: Math.max(1, MAX_CELL / fit(frame)) };
}

/** The zoom menu's choices, those within the limits. */
export function zoomSteps(frame: Frame): number[] {
  const { min, max } = zoomLimits(frame);
  return ZOOM_STEPS.filter((zoom) => zoom >= min && zoom <= max);
}

/**
 * The zoom menu's next step above (`direction` 1) or below (-1) the zoom, or null past the last
 * one. A zoom that rounds to a step, as after a pinch, counts as on it.
 */
export function nextZoomStep(steps: number[], zoom: number, direction: 1 | -1): number | null {
  const next = direction > 0 ? steps.find((step) => step > zoom + 0.005) : steps.filter((step) => step < zoom - 0.005).at(-1);
  return next ?? null;
}

/**
 * Keeps the board's leading edge where some of the board stays in view: a board smaller than the
 * area may go up to the overscroll past either edge, and a larger one may show at most that much
 * space beyond its own edges.
 */
function clampOffset(offset: number, board: number, area: number): number {
  const m = OVERSCROLL * area;
  return board <= area ? clamp(offset, -m, area - board + m) : clamp(offset, area - board - m, m);
}

export function layout(view: View, frame: Frame): Layout {
  const { min, max } = zoomLimits(frame);
  const zoom = clamp(view.zoom, min, max);
  const cell = fit(frame) * zoom;
  const width = spanX(frame.cols) * cell;
  const height = spanY(frame.rows) * cell;
  const x = clampOffset(frame.width / 2 - view.centreX * width, width, frame.width);
  const y = clampOffset(frame.height / 2 - view.centreY * height, height, frame.height);
  return { zoom, cell, x, y, width, height };
}

/** The view that shows a board of this layout's size with its top-left corner at (x, y), within limits. */
function viewAt(board: Layout, frame: Frame, x: number, y: number): View {
  const left = clampOffset(x, board.width, frame.width);
  const top = clampOffset(y, board.height, frame.height);
  return { zoom: board.zoom, centreX: (frame.width / 2 - left) / board.width, centreY: (frame.height / 2 - top) / board.height };
}

/** Moves the board by (dx, dy) px, as far as the limits allow. */
export function panBy(view: View, frame: Frame, dx: number, dy: number): View {
  const now = layout(view, frame);
  return viewAt(now, frame, now.x + dx, now.y + dy);
}

/** Zooms to `zoom`, within the limits, keeping the board point under (px, py) where it is. */
export function zoomAt(view: View, frame: Frame, zoom: number, px: number, py: number): View {
  const before = layout(view, frame);
  const after = layout({ ...view, zoom }, frame);
  const x = px - ((px - before.x) / before.width) * after.width;
  const y = py - ((py - before.y) / before.height) * after.height;
  return viewAt(after, frame, x, y);
}

/**
 * Moves the board as little as needed to show a cell with a fitted board's margin around it, so a
 * keyboard cursor stays on the screen. A cell already in view leaves the view as it is.
 */
export function revealCell(view: View, frame: Frame, col: number, row: number): View {
  const now = layout(view, frame);
  const centre = cellCentre(col, row, now.width, frame.cols);
  const reach = now.cell / 2 + FIT_MARGIN;
  const shift = (at: number, area: number) => (at - reach < 0 ? reach - at : at + reach > area ? area - at - reach : 0);
  const dx = shift(now.x + centre.x, frame.width);
  const dy = shift(now.y + centre.y, frame.height);
  return dx === 0 && dy === 0 ? view : panBy(view, frame, dx, dy);
}

/** Two fingers on the screen: their midpoint in the area and the distance between them. */
export type Spread = { x: number; y: number; distance: number };

/**
 * The view for a two-finger pinch that began on `start` with the fingers at `from` and has them at
 * `to` now: the zoom follows the change in their distance, and the board point that was under their
 * midpoint stays under it, so the board zooms and moves with the fingers at once.
 */
export function pinchView(start: View, frame: Frame, from: Spread, to: Spread): View {
  const before = layout(start, frame);
  const after = layout({ ...start, zoom: (before.zoom * to.distance) / Math.max(1, from.distance) }, frame);
  const x = to.x - ((from.x - before.x) / before.width) * after.width;
  const y = to.y - ((from.y - before.y) / before.height) * after.height;
  return viewAt(after, frame, x, y);
}

/** The zoom after one wheel step of `delta` px with Ctrl or ⌘ held. */
export function wheelZoom(zoom: number, delta: number): number {
  return zoom * Math.exp(-clamp(delta, -WHEEL_STEP, WHEEL_STEP) / 100);
}

/**
 * Moves the board for `ms` of aiming with the pointer at (px, py), near an edge of the area, so a
 * piece larger than the screen can be drawn. It moves only toward a side where part of the board is
 * out of view, and stops once that side is as far in as on a fitted board: a board already in view
 * never slides away under the pointer.
 */
export function edgePan(view: View, frame: Frame, px: number, py: number, ms: number): View {
  const now = layout(view, frame);
  const dx = edgeStep(px, frame.width, now.x, now.width, ms);
  const dy = edgeStep(py, frame.height, now.y, now.height, ms);
  return dx === 0 && dy === 0 ? view : viewAt(now, frame, now.x + dx, now.y + dy);
}

function edgeStep(pointer: number, area: number, offset: number, board: number, ms: number): number {
  const speed = (fromEdge: number) => EDGE_SPEED * ms * Math.min(1, (EDGE - fromEdge) / EDGE);
  // How far the board's side is beyond where a fitted board has it. A board already there can be a
  // rounding error away, which must not count, or it would be moved again on every frame.
  const beyond = (gap: number) => (gap > 1e-6 ? gap : 0);
  if (pointer < EDGE) return Math.min(speed(pointer), beyond(FIT_MARGIN - offset));
  if (pointer > area - EDGE) return -Math.min(speed(area - pointer), beyond(offset + board - area + FIT_MARGIN));
  return 0;
}
