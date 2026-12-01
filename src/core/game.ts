import { contains, overlaps, type Puzzle, type Rect, sameRect } from './puzzle';
import { isSolved } from './rules';

/** A rectangle the player has placed, with the index of its colour in the piece palette. */
export type Piece = Rect & { color: number };

/** One undoable action, stored as its difference so long histories stay small when saved. */
export type Change = { removed: Piece[]; added: Piece[] };

export type Game = {
  pieces: Piece[];
  /** Oldest first. */
  undo: Change[];
  /** The next change to redo last. */
  redo: Change[];
  solved: boolean;
};

/** What drawing on the board does: one piece placed or removed. */
export type PieceAction =
  /** Places a piece, replacing every piece it overlaps. */
  | { type: 'place'; piece: Piece }
  /** Removes the piece covering a cell. */
  | { type: 'remove'; x: number; y: number };

export type GameAction = PieceAction | { type: 'clear' } | { type: 'undo' } | { type: 'redo' };

export const HISTORY_LIMIT = 500;

export const newGame = (): Game => ({ pieces: [], undo: [], redo: [], solved: false });

// What the player may do: a solved board is locked.
export const canUndo = (game: Game) => !game.solved && game.undo.length > 0;
export const canRedo = (game: Game) => !game.solved && game.redo.length > 0;
export const canClear = (game: Game) => !game.solved && game.pieces.length > 0;

/** Whether changing puzzle would lose something: an unsolved game with an action to undo. */
export const hasProgress = canUndo;

/** The game after an action. A solved board is locked, and actions that change nothing leave the game as it is. */
export function play(puzzle: Puzzle, game: Game, action: GameAction): Game {
  if (game.solved) return game;
  switch (action.type) {
    case 'place': {
      const { piece } = action;
      const inBoard = piece.x >= 0 && piece.y >= 0 && piece.w >= 1 && piece.h >= 1 && piece.x + piece.w <= puzzle.width && piece.y + piece.h <= puzzle.height;
      if (!inBoard) return game;
      return record(puzzle, game, { removed: game.pieces.filter((p) => overlaps(p, piece)), added: [piece] });
    }
    case 'remove': {
      const piece = game.pieces.find((p) => contains(p, action.x, action.y));
      return piece ? record(puzzle, game, { removed: [piece], added: [] }) : game;
    }
    case 'clear':
      return game.pieces.length > 0 ? record(puzzle, game, { removed: game.pieces, added: [] }) : game;
    case 'undo': {
      const change = game.undo.at(-1);
      if (!change) return game;
      const pieces = apply(game.pieces, { removed: change.added, added: change.removed });
      return { pieces, undo: game.undo.slice(0, -1), redo: [...game.redo, change], solved: isSolved(puzzle, pieces) };
    }
    case 'redo': {
      const change = game.redo.at(-1);
      if (!change) return game;
      const pieces = apply(game.pieces, change);
      return { pieces, undo: [...game.undo, change], redo: game.redo.slice(0, -1), solved: isSolved(puzzle, pieces) };
    }
  }
}

function record(puzzle: Puzzle, game: Game, change: Change): Game {
  const pieces = apply(game.pieces, change);
  return { pieces, undo: [...game.undo, change].slice(-HISTORY_LIMIT), redo: [], solved: isSolved(puzzle, pieces) };
}

function apply(pieces: Piece[], { removed, added }: Change): Piece[] {
  return pieces.filter((p) => !removed.some((r) => sameRect(r, p))).concat(added);
}
