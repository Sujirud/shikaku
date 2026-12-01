import { FIT_MARGIN } from './geometry';
import { edgePan, FITTED, type Frame, layout, panBy, pinchView, type Spread, type View, zoomAt, zoomSteps } from './view';

/** How long a zoom gesture must rest before the board is redrawn at its new size; until then it is scaled, which is fast but soft. */
const SETTLE_MS = 150;

/** A board's size in cells. */
type Board = { width: number; height: number };

/**
 * The board's zoom and position in the stage, shared by the stage, which measures itself and moves
 * the board, and the zoom menu. Every new board opens fitted and centred.
 */
export class Viewport {
  /** The stage's size in px. */
  width = $state(0);
  height = $state(0);
  #board: () => Board | null;
  // Derived from the board so that a new one starts from the fitted view; moving and zooming
  // overwrite it until then.
  #view = $derived.by((): View => {
    this.#board();
    return FITTED;
  });
  /** The zoom a gesture started from: the board stays drawn at it, scaled, until the gesture rests. */
  #gestureFrom = $state<number | null>(null);
  #settle: ReturnType<typeof setTimeout> | undefined;

  /** `board` gives the board being shown, or null while there is none. */
  constructor(board: () => Board | null) {
    this.#board = board;
  }

  frame = $derived.by((): Frame | null => {
    const board = this.#board();
    if (!board || this.width <= 2 * FIT_MARGIN || this.height <= 2 * FIT_MARGIN) return null;
    return { width: this.width, height: this.height, cols: board.width, rows: board.height };
  });

  /** The board's cell size and box in the stage, or null when there is no board to show. */
  layout = $derived(this.frame && layout(this.#view, this.frame));

  /** The cell size the board is drawn at, which differs from the layout's while a gesture scales it. */
  drawnCell = $derived(this.layout && (this.layout.cell * (this.#gestureFrom ?? this.layout.zoom)) / this.layout.zoom);

  /** 1 is the fitted size. */
  zoom = $derived(this.layout?.zoom ?? 1);

  /** The zoom menu's choices. */
  steps = $derived(this.frame ? zoomSteps(this.frame) : []);

  /** The view as it stands, for a pinch to start from. */
  get view(): View {
    return this.#view;
  }

  pan(dx: number, dy: number) {
    if (this.frame) this.#view = panBy(this.#view, this.frame, dx, dy);
  }

  /** Zooms around a point of the stage during a wheel or trackpad pinch gesture. */
  gestureZoom(zoom: number, x: number, y: number) {
    if (this.frame) this.#gesture(zoomAt(this.#view, this.frame, zoom, x, y));
  }

  /** Follows a two-finger pinch that began on `start` (see `pinchView`). */
  pinch(start: View, from: Spread, to: Spread) {
    if (this.frame) this.#gesture(pinchView(start, this.frame, from, to));
  }

  #gesture(view: View) {
    this.#gestureFrom ??= this.zoom;
    this.#view = view;
    clearTimeout(this.#settle);
    this.#settle = setTimeout(() => (this.#gestureFrom = null), SETTLE_MS);
  }

  /** Zooms around the middle of the stage, as the zoom menu does. */
  zoomTo(zoom: number) {
    if (this.frame) this.#view = zoomAt(this.#view, this.frame, zoom, this.width / 2, this.height / 2);
  }

  /** Moves the board for an aim near the stage's edge (see `edgePan`); tells whether it moved. */
  edgePan(x: number, y: number, ms: number): boolean {
    if (!this.frame) return false;
    const next = edgePan(this.#view, this.frame, x, y, ms);
    if (next === this.#view) return false;
    this.#view = next;
    return true;
  }
}
