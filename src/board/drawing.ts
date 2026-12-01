// How pointer presses on the board become pieces, separate from the DOM so the rules can be tested.

import type { Piece, PieceAction } from '../core/game';
import { contains, type Rect } from '../core/puzzle';

export type Cell = { x: number; y: number };

/** A press in progress: the pointer that made it and the cells it spans so far. */
export type Aim = {
  pointerId: number;
  start: Cell;
  end: Cell;
  /** The pointer has entered a cell other than the start, so releasing places a rectangle rather than tapping. */
  dragged: boolean;
};

/** A pointer event reduced to what drawing needs; `cell` is clamped to the board. */
export type PointerInput =
  | { type: 'down'; pointerId: number; cell: Cell; onBoard: boolean; button: number; isPrimary: boolean }
  /** `pressed` is false when the button is already up, so the release went unseen. */
  | { type: 'move'; pointerId: number; cell: Cell; pressed: boolean }
  | { type: 'up'; pointerId: number; cell: Cell }
  /** The press was interrupted: the browser took the pointer, Esc, or a second finger. */
  | { type: 'cancel' };

export type Step = {
  /** The press still in progress after this event. */
  aim: Aim | null;
  /** A press that ended with a release and now takes effect. */
  released: Aim | null;
  /** A cell whose piece a secondary click removes. */
  erase: Cell | null;
};

const sameCell = (a: Cell, b: Cell) => a.x === b.x && a.y === b.y;

export function rectBetween(a: Cell, b: Cell): Rect {
  return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x) + 1, h: Math.abs(a.y - b.y) + 1 };
}

export function step(aim: Aim | null, input: PointerInput): Step {
  const none: Step = { aim, released: null, erase: null };
  switch (input.type) {
    case 'down': {
      // A second pointer while drawing drops the drawing rather than guessing what was meant.
      if (aim && input.pointerId !== aim.pointerId) return { ...none, aim: null };
      // The same pointer pressing again while drawing was released where the page could not hear
      // it (outside the window, or outside an embedded browser view): that press ends where it was last seen.
      const missed: Step = { aim: null, released: aim, erase: null };
      if (!input.onBoard) return missed;
      if (input.button === 2) return { ...missed, erase: input.cell };
      if (input.button !== 0 || !input.isPrimary) return missed;
      return { ...missed, aim: { pointerId: input.pointerId, start: input.cell, end: input.cell, dragged: false } };
    }
    case 'move':
    case 'up': {
      if (!aim || input.pointerId !== aim.pointerId) return none;
      // Moving with the button already up means the release went unseen; the press ends where it was last seen.
      if (input.type === 'move' && !input.pressed) return { ...none, aim: null, released: aim };
      const moved = sameCell(input.cell, aim.end)
        ? aim
        : { ...aim, end: input.cell, dragged: aim.dragged || !sameCell(input.cell, aim.start) };
      return input.type === 'move' ? { ...none, aim: moved } : { ...none, aim: null, released: moved };
    }
    case 'cancel':
      return { ...none, aim: null };
  }
}

/** What releasing a press does: a tap on a piece removes it; anything else places the rectangle it spans. */
export function outcome(aim: Aim, color: number, pieces: readonly Piece[]): PieceAction {
  if (!aim.dragged && pieces.some((p) => contains(p, aim.start.x, aim.start.y))) return { type: 'remove', ...aim.start };
  return { type: 'place', piece: { ...rectBetween(aim.start, aim.end), color } };
}
