import { describe, expect, it } from 'vitest';
import { feedbackFor } from './feedback';
import { type Game, type GameAction, newGame, type Piece, play } from './game';
import type { Puzzle } from './puzzle';

// 4×2 board: a 6 on the left, a 2 on the right. The answer is a 3×2 block and a 1×2 strip.
const puzzle: Puzzle = { width: 4, height: 2, clues: [{ x: 0, y: 0, n: 6 }, { x: 3, y: 1, n: 2 }] };
const piece = (x: number, y: number, w: number, h: number): Piece => ({ x, y, w, h, color: 0 });
const place = (p: Piece): GameAction => ({ type: 'place', piece: p });

function feedback(action: GameAction, highlightErrors: boolean, before: Game = newGame()) {
  return feedbackFor(puzzle, before, play(puzzle, before, action), action, highlightErrors);
}

describe('feedbackFor', () => {
  it('tells right from wrong placements only with Highlight errors on', () => {
    const right = piece(0, 0, 3, 2);
    expect(feedback(place(right), true)).toEqual({ cue: 'correct', placed: right });
    for (const wrong of [piece(0, 0, 2, 2), piece(1, 1, 1, 1), piece(0, 0, 4, 2)])
      expect(feedback(place(wrong), true)).toEqual({ cue: 'wrong', placed: wrong });
    for (const any of [right, piece(0, 0, 2, 2)]) expect(feedback(place(any), false)).toEqual({ cue: 'place', placed: any });
  });

  it('cheers the move that solves the puzzle, whatever the setting', () => {
    const before = play(puzzle, newGame(), place(piece(0, 0, 3, 2)));
    for (const highlightErrors of [true, false])
      expect(feedback(place(piece(3, 0, 1, 2)), highlightErrors, before)).toEqual({ cue: 'win', placed: piece(3, 0, 1, 2) });
  });

  it('gives removing, clearing, undo and redo their own cues without a placed piece', () => {
    const board = play(puzzle, newGame(), place(piece(0, 0, 1, 1)));
    expect(feedback({ type: 'remove', x: 0, y: 0 }, true, board)).toEqual({ cue: 'remove', placed: null });
    expect(feedback({ type: 'clear' }, true, board)).toEqual({ cue: 'remove', placed: null });
    expect(feedback({ type: 'undo' }, true, board)).toEqual({ cue: 'undo', placed: null });
    const undone = play(puzzle, board, { type: 'undo' });
    expect(feedback({ type: 'redo' }, true, undone)).toEqual({ cue: 'redo', placed: null });
  });

  it('stays silent when the action changes nothing', () => {
    expect(feedback({ type: 'undo' }, true)).toBeNull();
    expect(feedback({ type: 'remove', x: 3, y: 1 }, true)).toBeNull();
  });
});
