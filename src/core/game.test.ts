import { describe, expect, it } from 'vitest';
import { type Game, type GameAction, HISTORY_LIMIT, newGame, type Piece, play } from './game';
import type { Puzzle } from './puzzle';

// 4×2 board: a 6 on the left, a 2 on the right. The answer is a 3×2 block and a 1×2 strip.
const puzzle: Puzzle = { width: 4, height: 2, clues: [{ x: 0, y: 0, n: 6 }, { x: 3, y: 1, n: 2 }] };
const piece = (x: number, y: number, w: number, h: number, color = 0): Piece => ({ x, y, w, h, color });
const run = (actions: GameAction[], from: Game = newGame()) => actions.reduce((g, a) => play(puzzle, g, a), from);
const place = (p: Piece): GameAction => ({ type: 'place', piece: p });
const undo: GameAction = { type: 'undo' };
const redo: GameAction = { type: 'redo' };
const sorted = (pieces: Piece[]) => pieces.map((p) => JSON.stringify(p)).sort();

describe('play', () => {
  it('places a piece over the pieces it overlaps, and one undo brings them all back', () => {
    const before = run([place(piece(0, 0, 1, 1, 1)), place(piece(1, 0, 1, 2, 2)), place(piece(3, 0, 1, 1, 3))]);
    const after = run([place(piece(0, 0, 2, 2, 4))], before);
    expect(sorted(after.pieces)).toEqual(sorted([piece(3, 0, 1, 1, 3), piece(0, 0, 2, 2, 4)]));
    expect(sorted(run([undo], after).pieces)).toEqual(sorted(before.pieces));
    expect(run([undo, redo], after).pieces).toEqual(after.pieces);
  });

  it('removes the piece under a cell, and clears the board, each as one undoable action', () => {
    const board = run([place(piece(0, 0, 2, 1)), place(piece(2, 1, 2, 1))]);
    expect(run([{ type: 'remove', x: 3, y: 1 }], board).pieces).toEqual([piece(0, 0, 2, 1)]);
    expect(run([{ type: 'clear' }], board).pieces).toEqual([]);
    expect(sorted(run([{ type: 'clear' }, undo], board).pieces)).toEqual(sorted(board.pieces));
  });

  it('records nothing for actions that change nothing', () => {
    const board = run([place(piece(0, 0, 1, 1))]);
    for (const action of [{ type: 'remove', x: 3, y: 0 }, place(piece(3, 1, 2, 1)), place(piece(-1, 0, 1, 1))] as GameAction[])
      expect(play(puzzle, board, action)).toBe(board);
    expect(run([{ type: 'clear' }])).toEqual(newGame());
    expect(run([undo, redo])).toEqual(newGame());
  });

  it('forgets what could be redone once a new action is played', () => {
    const game = run([place(piece(0, 0, 1, 1)), place(piece(1, 0, 1, 1)), undo, place(piece(2, 0, 1, 1))]);
    expect(game.redo).toEqual([]);
    expect(run([redo], game)).toBe(game);
  });

  it(`keeps the last ${HISTORY_LIMIT} actions`, () => {
    let game = newGame();
    for (let i = 0; i <= HISTORY_LIMIT; i++) game = play(puzzle, game, place(piece(i % 4, 0, 1, 1, i % 8)));
    expect(game.undo).toHaveLength(HISTORY_LIMIT);
    for (let i = 0; i < HISTORY_LIMIT; i++) game = play(puzzle, game, undo);
    expect(game.undo).toEqual([]);
    // The first placement fell out of the history, so it stays on the board.
    expect(game.pieces).toEqual([piece(0, 0, 1, 1, 0)]);
  });

  it('finishes when the board is solved, then locks it', () => {
    const solved = run([place(piece(0, 0, 3, 2)), place(piece(3, 0, 1, 2))]);
    expect(solved.solved).toBe(true);
    for (const action of [undo, { type: 'clear' }, { type: 'remove', x: 0, y: 0 }, place(piece(0, 0, 1, 1))] as GameAction[])
      expect(play(puzzle, solved, action)).toBe(solved);
  });
});
