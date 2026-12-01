import type { Piece } from './game';
import { overlaps, type Rect } from './puzzle';

/** Number of colours in the piece palette (`--piece-0` … `--piece-7`); a piece's `color` is an index into it. */
export const PIECE_COLORS = 8;

const touches = (a: Rect, b: Rect) =>
  ((a.x + a.w === b.x || b.x + b.w === a.x) && a.y < b.y + b.h && b.y < a.y + a.h) ||
  ((a.y + a.h === b.y || b.y + b.h === a.y) && a.x < b.x + b.w && b.x < a.x + a.w);

/**
 * Colours a piece about to cover `target` may take, judged on the board as it will be once the
 * pieces it replaces are gone. Colours of pieces sharing an edge with it are left out, so
 * neighbours always differ when they can; among the rest, the least used on the board keep the
 * palette balanced. When the neighbours use all eight, the least used of all colours remain.
 */
export function colorChoices(pieces: readonly Piece[], target: Rect): number[] {
  const used: number[] = new Array(PIECE_COLORS).fill(0);
  const nearby = new Set<number>();
  for (const p of pieces) {
    if (overlaps(p, target)) continue;
    used[p.color]++;
    if (touches(p, target)) nearby.add(p.color);
  }
  const palette = [...Array(PIECE_COLORS).keys()];
  const free = palette.filter((c) => !nearby.has(c));
  const allowed = free.length > 0 ? free : palette;
  const fewest = Math.min(...allowed.map((c) => used[c]));
  return allowed.filter((c) => used[c] === fewest);
}

/**
 * The colour to show while aiming and to place with. The current one stays while the rule still
 * allows it, so the outline does not flicker as the rectangle changes; otherwise one is drawn at random.
 */
export function chooseColor(choices: readonly number[], current: number | null, randomInt: (n: number) => number): number {
  return current !== null && choices.includes(current) ? current : choices[randomInt(choices.length)];
}
