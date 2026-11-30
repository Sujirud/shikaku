import type { Puzzle } from './puzzle';

/**
 * Counts solutions (up to `cap`) the simplest possible way: cover the first free cell with every
 * rectangle that starts there. It shares no code with the exact-cover solver, so tests use it to
 * check that solver on small boards.
 */
export function countSolutionsBruteForce({ width, height, clues }: Puzzle, cap: number): number {
  const clueAt = new Int32Array(width * height);
  for (const c of clues) clueAt[c.y * width + c.x] = c.n;
  const covered = new Uint8Array(width * height);
  const count = (from: number): number => {
    let p = from;
    while (p < width * height && covered[p]) p++;
    if (p === width * height) return 1;
    const px = p % width;
    const py = (p - px) / width;
    let total = 0;
    for (let w = 1; px + w <= width && !covered[py * width + px + w - 1]; w++) {
      for (let h = 1; py + h <= height; h++) {
        let free = true;
        let found = 0;
        let n = 0;
        for (let y = py; y < py + h && free; y++)
          for (let x = px; x < px + w; x++) {
            const i = y * width + x;
            if (covered[i]) free = false;
            else if (clueAt[i]) {
              found++;
              n = clueAt[i];
            }
          }
        if (!free) break;
        if (found !== 1 || n !== w * h) continue;
        for (let y = py; y < py + h; y++) for (let x = px; x < px + w; x++) covered[y * width + x] = 1;
        total += count(p + 1);
        for (let y = py; y < py + h; y++) for (let x = px; x < px + w; x++) covered[y * width + x] = 0;
        if (total >= cap) return total;
      }
    }
    return total;
  };
  return count(0);
}
