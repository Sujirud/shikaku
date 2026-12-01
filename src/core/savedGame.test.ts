import { describe, expect, it } from 'vitest';
import { type GameAction, newGame, type Piece, play } from './game';
import { GENERATOR_VERSION } from './generator';
import { type Identity, puzzleFor } from './identity';
import { readGame, type SavedGame, storeGame } from './savedGame';

const identity: Identity = { kind: 'custom', width: 4, height: 3, seed: 'abc' };
const { puzzle } = puzzleFor(identity)!;
const piece = (x: number, y: number, w: number, h: number, color = 2): Piece => ({ x, y, w, h, color });
const actions: GameAction[] = [
  { type: 'place', piece: piece(0, 0, 2, 2) },
  { type: 'place', piece: piece(2, 0, 2, 1, 5) },
  { type: 'undo' },
];
const saved: SavedGame = { identity, game: actions.reduce((g, a) => play(puzzle, g, a), newGame()), elapsed: 61_234 };

// What a reload sees: the stored form through JSON.
const roundTrip = (data: unknown) => readGame(JSON.parse(JSON.stringify(data)));
const stored = () => JSON.parse(JSON.stringify(storeGame(saved)));

describe('saved game', () => {
  it('comes back as it was stored: puzzle, pieces, history and time', () => {
    expect(roundTrip(storeGame(saved))).toEqual(saved);
    const fresh: SavedGame = { identity: { kind: 'std', difficulty: 'hard', seed: 'Ünï code' }, game: newGame(), elapsed: 0 };
    expect(roundTrip(storeGame(fresh))).toEqual(fresh);
  });

  it('is dropped when another generator made it, since its puzzle would differ', () => {
    const data = stored();
    data.query = data.query.replace(`v=${GENERATOR_VERSION}`, `v=${GENERATOR_VERSION + 1}`);
    expect(readGame(data)).toBeNull();
  });

  it('is dropped when any part is broken rather than half restored', () => {
    const broken: ((data: Record<string, any>) => void)[] = [
      (d) => (d.query = 'd=impossible&s=x'),
      (d) => (d.pieces[0].x = 3), // runs off the 4-wide board
      (d) => (d.pieces[0].color = 8),
      (d) => (d.pieces[0].w = 1.5),
      (d) => (d.undo[0].added = 'nothing'),
      (d) => delete d.redo,
      (d) => (d.solved = 'no'),
      (d) => (d.elapsed = -1),
    ];
    for (const breakIt of broken) {
      const data = stored();
      breakIt(data);
      expect(readGame(data)).toBeNull();
    }
    expect(readGame(null)).toBeNull();
  });
});
