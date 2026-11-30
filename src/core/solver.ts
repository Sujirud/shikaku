import type { Puzzle, Rect } from './puzzle';

/**
 * Rectangles each clue could become: its area, inside the board, containing that clue and no other.
 * Indexed like `puzzle.clues`.
 */
function candidates({ width, height, clues }: Puzzle): Rect[][] {
  // Prefix sums of clue counts, so any rectangle's clue count is four lookups.
  const stride = width + 1;
  const sums = new Int32Array(stride * (height + 1));
  const grid = new Int32Array(width * height);
  for (const c of clues) grid[c.y * width + c.x]++;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      sums[(y + 1) * stride + x + 1] = grid[y * width + x] + sums[y * stride + x + 1] + sums[(y + 1) * stride + x] - sums[y * stride + x];
  const cluesIn = (x: number, y: number, w: number, h: number) =>
    sums[(y + h) * stride + x + w] - sums[y * stride + x + w] - sums[(y + h) * stride + x] + sums[y * stride + x];

  return clues.map((c) => {
    const out: Rect[] = [];
    for (let w = 1; w <= c.n; w++) {
      if (c.n % w !== 0) continue;
      const h = c.n / w;
      if (w > width || h > height) continue;
      for (let x = Math.max(0, c.x - w + 1); x <= Math.min(c.x, width - w); x++)
        for (let y = Math.max(0, c.y - h + 1); y <= Math.min(c.y, height - h); y++)
          if (cluesIn(x, y, w, h) === 1) out.push({ x, y, w, h });
    }
    return out;
  });
}

type SolveResult = {
  /** Solutions found, up to the limit; each lists one rectangle per clue, indexed like `puzzle.clues`. */
  solutions: Rect[][];
  /** The search ran out of budget before it could tell whether more solutions exist. */
  aborted: boolean;
};

/**
 * Finds up to `limit` solutions by exact cover (Knuth's Algorithm X with dancing links): every cell
 * must be covered by exactly one chosen candidate. Each candidate contains its own clue's cell and
 * no other clue, so covering that cell also picks exactly one rectangle per clue. Always branching
 * on the cell with the fewest candidates places forced pieces first, before any guessing.
 * `budget` caps the search nodes so the work, and therefore the result, is the same on every machine.
 */
export function solve(puzzle: Puzzle, limit: number, budget: number): SolveResult {
  const { width, height, clues } = puzzle;
  const result: SolveResult = { solutions: [], aborted: false };
  const options = candidates(puzzle);
  let covered = 0;
  for (let i = 0; i < clues.length; i++) {
    if (options[i].length === 0) return result;
    covered += clues[i].n;
  }
  if (covered !== width * height) return result;

  // Node 0 is the root, nodes 1..cells are the column headers, then one node per cell of each candidate.
  const columns = width * height;
  let total = columns + 1;
  for (const list of options) for (const r of list) total += r.w * r.h;
  const left = new Int32Array(total);
  const right = new Int32Array(total);
  const up = new Int32Array(total);
  const down = new Int32Array(total);
  const column = new Int32Array(total);
  const size = new Int32Array(columns + 1);
  const rowClue = new Int32Array(total);
  const rowOption = new Int32Array(total);
  for (let i = 0; i <= columns; i++) {
    left[i] = i === 0 ? columns : i - 1;
    right[i] = i === columns ? 0 : i + 1;
    up[i] = down[i] = column[i] = i;
  }
  let next = columns + 1;
  options.forEach((list, ci) => {
    list.forEach((r, k) => {
      let first = -1;
      for (let y = r.y; y < r.y + r.h; y++)
        for (let x = r.x; x < r.x + r.w; x++) {
          const col = 1 + y * width + x;
          const node = next++;
          column[node] = col;
          up[node] = up[col];
          down[node] = col;
          down[up[col]] = node;
          up[col] = node;
          size[col]++;
          rowClue[node] = ci;
          rowOption[node] = k;
          if (first < 0) {
            first = node;
            left[node] = right[node] = node;
          } else {
            left[node] = left[first];
            right[node] = first;
            right[left[first]] = node;
            left[first] = node;
          }
        }
    });
  });

  const cover = (c: number) => {
    right[left[c]] = right[c];
    left[right[c]] = left[c];
    for (let i = down[c]; i !== c; i = down[i])
      for (let j = right[i]; j !== i; j = right[j]) {
        down[up[j]] = down[j];
        up[down[j]] = up[j];
        size[column[j]]--;
      }
  };
  const uncover = (c: number) => {
    for (let i = up[c]; i !== c; i = up[i])
      for (let j = left[i]; j !== i; j = left[j]) {
        size[column[j]]++;
        down[up[j]] = j;
        up[down[j]] = j;
      }
    right[left[c]] = c;
    left[right[c]] = c;
  };

  const chosen: number[] = [];
  let nodes = 0;
  // Returns true to stop the search: enough solutions found, or out of budget.
  const search = (): boolean => {
    if (right[0] === 0) {
      const solution: Rect[] = new Array(clues.length);
      for (const node of chosen) solution[rowClue[node]] = options[rowClue[node]][rowOption[node]];
      result.solutions.push(solution);
      return result.solutions.length >= limit;
    }
    if (++nodes > budget) {
      result.aborted = true;
      return true;
    }
    let c = right[0];
    let fewest = size[c];
    for (let j = right[c]; j !== 0 && fewest > 1; j = right[j])
      if (size[j] < fewest) {
        fewest = size[j];
        c = j;
      }
    if (fewest === 0) return false;
    cover(c);
    for (let r = down[c]; r !== c; r = down[r]) {
      chosen.push(r);
      for (let j = right[r]; j !== r; j = right[j]) cover(column[j]);
      if (search()) return true;
      for (let j = left[r]; j !== r; j = left[j]) uncover(column[j]);
      chosen.pop();
    }
    uncover(c);
    return false;
  };
  search();
  return result;
}
