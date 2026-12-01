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
  /** The button is up but the pointerup has not arrived yet. */
  lifted: boolean;
};

/** A pointer event reduced to what drawing needs; `cell` is clamped to the board. */
export type PointerInput =
  /** `edits` is false for a press that does not draw or erase: off the board, on a solved board, moving it, or a two-click tap. */
  | { type: 'down'; pointerId: number; cell: Cell; edits: boolean; button: number; isPrimary: boolean }
  /** `pressed` is false once the button is up. */
  | { type: 'move'; pointerId: number; cell: Cell; pressed: boolean }
  | { type: 'up'; pointerId: number; cell: Cell }
  /** The board area stopped capturing the pointer: events still arrive while it is over the page. */
  | { type: 'captureLost'; pointerId: number }
  /** The browser took the pointer over, for a scroll or a system gesture. */
  | { type: 'cancel'; pointerId: number }
  | { type: 'escape' };

type Step = {
  /** The press still in progress after this event. */
  aim: Aim | null;
  /** A press that ended with a release and now takes effect. */
  released: Aim | null;
  /** A cell whose piece a secondary click removes. */
  erase: Cell | null;
};

const sameCell = (a: Cell, b: Cell) => a.x === b.x && a.y === b.y;

/** The pointer id of an aim drawn with the keyboard, which no real pointer has. */
export const KEYBOARD = -1;

/**
 * An aim drawn with the keyboard, from the cell where it started to the cursor. Unlike a drag,
 * ending on the start cell is a tap: Space on a piece removes it, wherever the cursor went between.
 */
export function keyboardAim(start: Cell, end: Cell): Aim {
  return { pointerId: KEYBOARD, start, end, dragged: !sameCell(start, end), lifted: false };
}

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
      // it (outside an embedded browser view, for example): that press ends where it was last seen.
      const missed: Step = { aim: null, released: aim, erase: null };
      if (!input.edits) return missed;
      if (input.button === 2) return { ...missed, erase: input.cell };
      if (input.button !== 0 || !input.isPrimary) return missed;
      return { ...missed, aim: { pointerId: input.pointerId, start: input.cell, end: input.cell, dragged: false, lifted: false } };
    }
    case 'move':
    case 'up': {
      if (!aim || input.pointerId !== aim.pointerId) return none;
      if (input.type === 'move' && !input.pressed) {
        // Chrome on macOS reports a trackpad release as a move with the button up, then sends the
        // pointerup, which ends the press where it happened. A release the page never hears gives
        // no pointerup: the next move ends the press where it was last seen.
        return aim.lifted ? { ...none, aim: null, released: aim } : { ...none, aim: { ...aim, lifted: true } };
      }
      const moved = sameCell(input.cell, aim.end)
        ? aim
        : { ...aim, end: input.cell, dragged: aim.dragged || !sameCell(input.cell, aim.start) };
      return input.type === 'move' ? { ...none, aim: moved } : { ...none, aim: null, released: moved };
    }
    case 'captureLost':
      // Capture only decides which element gets the events; losing it does not end the press.
      // Chrome on macOS drops it before the pointerup of a trackpad release.
      return none;
    case 'cancel':
      return aim && input.pointerId === aim.pointerId ? { ...none, aim: null } : none;
    case 'escape':
      return { ...none, aim: null };
  }
}

/**
 * Two-click select: what a tap on `cell` does, given the first corner if one is chosen. The first
 * tap chooses the corner. The second places the rectangle between the two corners, or, on the
 * corner itself, does what a tap does without two-click: 1×1 on an empty cell, removal on a piece.
 */
export function twoClickTap(corner: Cell | null, cell: Cell, color: number, pieces: readonly Piece[]): { corner: Cell | null; action: PieceAction | null } {
  if (!corner) return { corner: cell, action: null };
  if (sameCell(corner, cell) && pieces.some((p) => contains(p, cell.x, cell.y))) return { corner: null, action: { type: 'remove', ...cell } };
  return { corner: null, action: { type: 'place', piece: { ...rectBetween(corner, cell), color } } };
}

/** What releasing a press does: a tap on a piece removes it; anything else places the rectangle it spans. */
export function outcome(aim: Aim, color: number, pieces: readonly Piece[]): PieceAction {
  if (!aim.dragged && pieces.some((p) => contains(p, aim.start.x, aim.start.y))) return { type: 'remove', ...aim.start };
  return { type: 'place', piece: { ...rectBetween(aim.start, aim.end), color } };
}
