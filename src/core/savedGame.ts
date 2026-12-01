// The game in progress, as kept between visits. Stored data can be broken or hand-edited, so it is
// checked as a whole: a game that is not entirely valid is dropped, never half restored.
import { PIECE_COLORS } from './colors';
import type { Change, Game, Piece } from './game';
import { GENERATOR_VERSION } from './generator';
import { boardSize, type Identity, parseQuery, toQuery } from './identity';

export type SavedGame = { identity: Identity; game: Game; elapsed: number };

/** The puzzle is kept as its link query: checked like any link, and it carries the generator version. */
type StoredGame = { query: string; pieces: Piece[]; undo: Change[]; redo: Change[]; solved: boolean; elapsed: number };

export function storeGame({ identity, game, elapsed }: SavedGame): StoredGame {
  const { pieces, undo, redo, solved } = game;
  return { query: toQuery(identity), pieces, undo, redo, solved, elapsed: Math.round(elapsed) };
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const isInteger = (v: unknown): v is number => Number.isInteger(v);

/** The game in stored data; null when anything is invalid, or when another generator made its puzzle, which would differ. */
export function readGame(data: unknown): SavedGame | null {
  if (!isObject(data) || typeof data.query !== 'string') return null;
  const link = parseQuery(`?${data.query}`);
  if (!link || link.version !== GENERATOR_VERSION) return null;
  const { width, height } = boardSize(link.identity);

  const isPiece = (p: unknown): p is Piece =>
    isObject(p) &&
    [p.x, p.y, p.w, p.h, p.color].every(isInteger) &&
    (p.x as number) >= 0 &&
    (p.y as number) >= 0 &&
    (p.w as number) >= 1 &&
    (p.h as number) >= 1 &&
    (p.x as number) + (p.w as number) <= width &&
    (p.y as number) + (p.h as number) <= height &&
    (p.color as number) >= 0 &&
    (p.color as number) < PIECE_COLORS;
  const isPieces = (v: unknown): v is Piece[] => Array.isArray(v) && v.every(isPiece);
  const isHistory = (v: unknown): v is Change[] => Array.isArray(v) && v.every((c) => isObject(c) && isPieces(c.removed) && isPieces(c.added));

  const { pieces, undo, redo, solved, elapsed } = data;
  if (!isPieces(pieces) || !isHistory(undo) || !isHistory(redo) || typeof solved !== 'boolean') return null;
  if (typeof elapsed !== 'number' || !Number.isFinite(elapsed) || elapsed < 0) return null;
  const strip = (p: Piece): Piece => ({ x: p.x, y: p.y, w: p.w, h: p.h, color: p.color });
  const history = (changes: Change[]) => changes.map((c) => ({ removed: c.removed.map(strip), added: c.added.map(strip) }));
  return { identity: link.identity, game: { pieces: pieces.map(strip), undo: history(undo), redo: history(redo), solved }, elapsed };
}
