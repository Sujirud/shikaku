import type { Game, GameAction } from './game';
import type { Puzzle, Rect } from './puzzle';
import { pieceStatus } from './rules';

/** What the player hears and feels after an action. */
export type Cue = 'place' | 'correct' | 'wrong' | 'remove' | 'undo' | 'redo' | 'win';

/** The cue for an action, and the piece it placed, which moves to show it landed. */
export type Feedback = { cue: Cue; placed: Rect | null };

/**
 * The feedback for an action that took the game from `before` to `after`, or null when it changed
 * nothing. Unless errors are highlighted every placement feels the same, so it gives no hint.
 */
export function feedbackFor(puzzle: Puzzle, before: Game, after: Game, action: GameAction, highlightErrors: boolean): Feedback | null {
  if (after === before) return null;
  switch (action.type) {
    case 'place': {
      const placed = action.piece;
      if (after.solved) return { cue: 'win', placed };
      if (!highlightErrors) return { cue: 'place', placed };
      return { cue: pieceStatus(puzzle.clues, placed) === 'correct' ? 'correct' : 'wrong', placed };
    }
    case 'remove':
    case 'clear':
      return { cue: 'remove', placed: null };
    case 'undo':
    case 'redo':
      return { cue: action.type, placed: null };
  }
}
