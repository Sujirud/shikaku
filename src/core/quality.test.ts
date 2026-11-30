import { describe, expect, it } from 'vitest';
import { generatePuzzle } from './generator';
import { type GeneratorParams, generatorParams } from './params';
import { faultLines } from './partition';
import type { Rect } from './puzzle';
import { type Random, seededRandom } from './random';

// Measures how natural generated boards look, over a fixed seed set per board size. Two simpler
// approaches that leave visible construction patterns must fail the criteria the generator
// passes, which shows the criteria detect those patterns.

const SWEEP = import.meta.env.MODE === 'sweep';

/**
 * Board sizes measured, with the number of boards for the full sweep and for a quick run. Small
 * boards need many samples: at 8×8 the half-board share of small pieces varies by about 2.5
 * percentage points between sets of 40 boards.
 */
const SIZES: [width: number, height: number, sweep: number, quick: number][] = [
  [8, 8, 400, 200],
  [12, 12, 200, 100],
  [16, 16, 200, 40],
  [10, 20, 100, 40],
  [24, 24, 60, 8],
  [36, 36, 30, 3],
];

type Metrics = {
  boards: number;
  meanPieces: number;
  /** Largest gap, in percentage points, between a half board's share of cells in small pieces (area ≤ 3) and the whole board's. */
  halfGapPP: number;
  faultShare: number;
  identicalShare: number;
  equalAreaShare: number;
  alignedShare: number;
  /** How much likelier a piece of area ≤ 2 is to touch another such piece than chance. */
  smallClustering: number;
  singleShare: number;
  thinShare: number;
};

function measure(width: number, height: number, boards: Rect[][]): Metrics {
  let pieces = 0, singles = 0, thin = 0, faulty = 0;
  let pairs = 0, identical = 0, equalArea = 0, aligned = 0;
  let smallCells = 0;
  const halfSmall = [0, 0, 0, 0];
  const halfCells = [0, 0, 0, 0];
  // Both ends of every neighbour pair, for the small-piece clustering ratio.
  let ends = 0, smallEnds = 0, smallSmallEnds = 0;

  for (const board of boards) {
    const owner = new Int32Array(width * height);
    board.forEach((p, i) => {
      const area = p.w * p.h;
      pieces++;
      if (area === 1) singles++;
      if (Math.min(p.w, p.h) === 1 && Math.max(p.w, p.h) >= 5) thin++;
      for (let y = p.y; y < p.y + p.h; y++)
        for (let x = p.x; x < p.x + p.w; x++) {
          owner[y * width + x] = i;
          const small = area <= 3 ? 1 : 0;
          smallCells += small;
          // Top, bottom, left and right halves; the middle row or column of an odd side belongs to neither.
          [y < height >> 1, y >= (height + 1) >> 1, x < width >> 1, x >= (width + 1) >> 1].forEach((inHalf, k) => {
            if (!inHalf) return;
            halfCells[k]++;
            halfSmall[k] += small;
          });
        }
    });
    if (faultLines(width, height, board).length > 0) faulty++;

    const seen = new Set<number>();
    const pair = (a: number, b: number) => {
      const key = Math.min(a, b) * 65536 + Math.max(a, b);
      if (seen.has(key)) return;
      seen.add(key);
      const p = board[a];
      const q = board[b];
      pairs++;
      if (p.w === q.w && p.h === q.h) identical++;
      if (p.w * p.h === q.w * q.h) equalArea++;
      if ((p.x === q.x && p.w === q.w) || (p.y === q.y && p.h === q.h)) aligned++;
      for (const [u, v] of [[p, q], [q, p]]) {
        ends++;
        if (u.w * u.h > 2) continue;
        smallEnds++;
        if (v.w * v.h <= 2) smallSmallEnds++;
      }
    };
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        const o = owner[y * width + x];
        if (x + 1 < width && owner[y * width + x + 1] !== o) pair(o, owner[y * width + x + 1]);
        if (y + 1 < height && owner[(y + 1) * width + x] !== o) pair(o, owner[(y + 1) * width + x]);
      }
  }

  const overall = smallCells / (boards.length * width * height);
  const chance = smallEnds / ends;
  return {
    boards: boards.length,
    meanPieces: pieces / boards.length,
    halfGapPP: 100 * Math.max(...halfSmall.map((s, k) => Math.abs(s / halfCells[k] - overall))),
    faultShare: faulty / boards.length,
    identicalShare: identical / pairs,
    equalAreaShare: equalArea / pairs,
    alignedShare: aligned / pairs,
    smallClustering: smallEnds > 0 ? smallSmallEnds / smallEnds / chance : 0,
    singleShare: singles / pieces,
    thinShare: thin / pieces,
  };
}

/** The quality criteria a set of boards fails. All sizes measured here are at least 8×8. */
function failedCriteria(m: Metrics): string[] {
  const failed: string[] = [];
  if (m.halfGapPP > 2.5) failed.push('G4');
  if (m.faultShare > 0) failed.push('G5');
  if (m.identicalShare > 0.03 || m.equalAreaShare > 0.08 || m.alignedShare > 0.15 || m.smallClustering > 0.9) failed.push('G6');
  if (m.singleShare > 0.06 || m.thinShare > 0.12) failed.push('G7');
  return failed;
}

function pickWeighted<T>(items: T[], weight: (item: T) => number, random: Random): T {
  let r = random.int(items.reduce((sum, item) => sum + weight(item), 0));
  for (const item of items) if ((r -= weight(item)) < 0) return item;
  return items[items.length - 1];
}

/** Rejected: fills the board row by row, always placing a rectangle at the first free cell. */
function rowScan(width: number, height: number, params: GeneratorParams, random: Random): Rect[] {
  const owner = new Uint8Array(width * height);
  const free = (x: number, y: number, w: number, h: number) => {
    if (x + w > width || y + h > height) return false;
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) if (owner[yy * width + xx]) return false;
    return true;
  };
  const pieces: Rect[] = [];
  for (let i = 0; i < width * height; i++) {
    if (owner[i]) continue;
    const x = i % width;
    const y = (i - x) / width;
    const options: Rect[] = [];
    for (let w = 1; w <= params.maxArea; w++)
      for (let h = 1; w * h <= params.maxArea; h++) if (params.weights[w * h] && free(x, y, w, h)) options.push({ x, y, w, h });
    const r = pickWeighted(options, (o) => params.weights[o.w * o.h], random);
    for (let yy = r.y; yy < r.y + r.h; yy++) for (let xx = r.x; xx < r.x + r.w; xx++) owner[yy * width + xx] = 1;
    pieces.push(r);
  }
  return pieces;
}

/** Rejected: cuts the board in two, again and again, until pieces reach a randomly drawn area. */
function guillotine(width: number, height: number, params: GeneratorParams, random: Random): Rect[] {
  const areas = params.weights.map((_, a) => a).filter((a) => params.weights[a] > 0);
  const pieces: Rect[] = [];
  const cut = (r: Rect) => {
    const target = pickWeighted(areas, (a) => params.weights[a], random);
    if (r.w * r.h <= target) {
      pieces.push(r);
      return;
    }
    if (r.w > r.h || (r.w === r.h && random.int(2) === 0)) {
      const k = 1 + random.int(r.w - 1);
      cut({ x: r.x, y: r.y, w: k, h: r.h });
      cut({ x: r.x + k, y: r.y, w: r.w - k, h: r.h });
    } else {
      const k = 1 + random.int(r.h - 1);
      cut({ x: r.x, y: r.y, w: r.w, h: k });
      cut({ x: r.x, y: r.y + k, w: r.w, h: r.h - k });
    }
  };
  cut({ x: 0, y: 0, w: width, h: height });
  return pieces;
}

describe.each(SIZES)('%ix%i boards', (width, height, sweep, quick) => {
  const seeds = [...Array(SWEEP ? sweep : quick).keys()];
  const params = generatorParams(width, height);
  const baseline = (method: typeof rowScan) =>
    measure(width, height, seeds.map((s) => method(width, height, params, seededRandom(`baseline|${width}x${height}|${s}`))));

  it('look natural', () => {
    const boards = seeds.map((s) => generatePuzzle(width, height, `custom|${width}x${height}|q${s}`)!.solution);
    const metrics = measure(width, height, boards);
    expect({ failed: failedCriteria(metrics), metrics }).toMatchObject({ failed: [] });
  });

  it('would not, built row by row', () => {
    expect(failedCriteria(baseline(rowScan))).toEqual(expect.arrayContaining(['G4', 'G5', 'G6']));
  });

  it('would not, built by repeated cuts', () => {
    expect(failedCriteria(baseline(guillotine))).toEqual(expect.arrayContaining(['G5', 'G6']));
  });
});

// The size classes set how many pieces a board holds; a slip in the table shows here first.
it.each([
  [5, 7.6],
  [8, 14.8],
  [12, 27.9],
  [16, 44.3],
  [36, 182],
])('%i×%i boards hold about %d pieces on average', (side, pieces) => {
  const boards = side > 20 ? 3 : 40;
  let total = 0;
  for (let s = 0; s < boards; s++) total += generatePuzzle(side, side, `pieces|${side}|${s}`)!.puzzle.clues.length;
  expect(total / boards / pieces).toBeCloseTo(1, 1);
});
