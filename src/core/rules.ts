import type { Clue, Puzzle, Rect } from './puzzle';

/**
 * How a placed piece relates to the rules: exactly one clue equal to its area, no clue, one clue
 * with another area, or more than one clue.
 */
type PieceStatus = 'correct' | 'noClue' | 'wrongSize' | 'manyClues';

function cluesIn(clues: readonly Clue[], r: Rect): Clue[] {
  return clues.filter((c) => c.x >= r.x && c.x < r.x + r.w && c.y >= r.y && c.y < r.y + r.h);
}

export function pieceStatus(clues: readonly Clue[], piece: Rect): PieceStatus {
  const inside = cluesIn(clues, piece);
  if (inside.length === 0) return 'noClue';
  if (inside.length > 1) return 'manyClues';
  return inside[0].n === piece.w * piece.h ? 'correct' : 'wrongSize';
}

/** Every cell covered exactly once by pieces that all follow the rules: any such answer counts, not only the generator's. */
export function isSolved({ width, height, clues }: Puzzle, pieces: readonly Rect[]): boolean {
  const covered = new Uint8Array(width * height);
  for (const p of pieces) {
    if (p.x < 0 || p.y < 0 || p.x + p.w > width || p.y + p.h > height) return false;
    for (let y = p.y; y < p.y + p.h; y++)
      for (let x = p.x; x < p.x + p.w; x++) {
        if (covered[y * width + x]) return false;
        covered[y * width + x] = 1;
      }
  }
  return !covered.includes(0) && pieces.every((p) => pieceStatus(clues, p) === 'correct');
}
