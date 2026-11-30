import { type Rect, sameRect } from './puzzle';
import type { GeneratorParams } from './params';
import { type Random, shuffle } from './random';

/**
 * Splits a board into rectangles with areas drawn from the params, then reshapes the layout until
 * it shows no trace of how it was built: no straight line across the whole board, few identical or
 * aligned neighbours, and small pieces spread evenly instead of gathering on one side.
 */
export function partition(width: number, height: number, params: GeneratorParams, random: Random): Rect[] {
  const grown = growPieces(width, height, params, random);
  return polish(width, height, absorbSingles(width, height, grown, params, random), params, random);
}

/** Straight lines between pieces that run across the whole board without crossing any piece. */
export function faultLines(width: number, height: number, pieces: readonly (Rect | null)[]): { vertical: boolean; at: number }[] {
  const crossedX = new Uint8Array(width);
  const crossedY = new Uint8Array(height);
  for (const p of pieces) {
    if (!p) continue;
    for (let x = p.x + 1; x < p.x + p.w; x++) crossedX[x] = 1;
    for (let y = p.y + 1; y < p.y + p.h; y++) crossedY[y] = 1;
  }
  const lines: { vertical: boolean; at: number }[] = [];
  for (let x = 1; x < width; x++) if (!crossedX[x]) lines.push({ vertical: true, at: x });
  for (let y = 1; y < height; y++) if (!crossedY[y]) lines.push({ vertical: false, at: y });
  return lines;
}

/** Fault lines only read as a construction artefact when the board is large enough in both directions. */
export function faultLinesMatter(width: number, height: number): boolean {
  return width >= 6 && height >= 6;
}

const area = (r: Rect) => r.w * r.h;

function pickWeighted<T>(items: readonly T[], weight: (item: T) => number, random: Random): T {
  let total = 0;
  for (const item of items) total += weight(item);
  let r = random.int(total);
  for (const item of items) {
    r -= weight(item);
    if (r < 0) return item;
  }
  return items[items.length - 1];
}

/** Squarish pieces are preferred over long ones among rectangles of the same area. */
function aspectWeight(r: Rect): number {
  const short = Math.min(r.w, r.h);
  const long = Math.max(r.w, r.h);
  return long <= 2 * short ? 4 : long <= 4 * short ? 2 : 1;
}

/**
 * Covers the board by visiting cells in random order (not row by row, which crowds small pieces
 * into the last rows) and placing a rectangle of a randomly drawn area around each free cell.
 */
function growPieces(width: number, height: number, params: GeneratorParams, random: Random): Rect[] {
  const owner = new Int32Array(width * height).fill(-1);
  const pieces: Rect[] = [];
  const isFree = (x: number, y: number, w: number, h: number) => {
    if (x < 0 || y < 0 || x + w > width || y + h > height) return false;
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) if (owner[yy * width + xx] >= 0) return false;
    return true;
  };
  const freeNeighbours = (i: number) => {
    const x = i % width;
    const y = (i - x) / width;
    let n = 0;
    if (x > 0 && owner[i - 1] < 0) n++;
    if (x < width - 1 && owner[i + 1] < 0) n++;
    if (y > 0 && owner[i - width] < 0) n++;
    if (y < height - 1 && owner[i + width] < 0) n++;
    return n;
  };

  // Free cells boxed in by the last piece are filled next, before they can only become single cells.
  const urgent: number[] = [];
  const place = (cell: number) => {
    const cx = cell % width;
    const cy = (cell - cx) / width;
    const byArea: Rect[][] = [];
    for (let w = 1; w <= Math.min(params.maxArea, width); w++)
      for (let h = 1; h * w <= params.maxArea && h <= height; h++)
        for (let x = cx - w + 1; x <= cx; x++)
          for (let y = cy - h + 1; y <= cy; y++) if (isFree(x, y, w, h)) (byArea[w * h] ??= []).push({ x, y, w, h });
    const areas: number[] = [];
    for (let a = 1; a <= params.maxArea; a++) if (byArea[a]) areas.push(a);
    const r = pickWeighted(byArea[pickWeighted(areas, (a) => params.weights[a], random)], aspectWeight, random);

    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) owner[y * width + x] = pieces.length;
    pieces.push(r);
    const border: number[] = [];
    for (let x = r.x; x < r.x + r.w; x++) {
      if (r.y > 0) border.push((r.y - 1) * width + x);
      if (r.y + r.h < height) border.push((r.y + r.h) * width + x);
    }
    for (let y = r.y; y < r.y + r.h; y++) {
      if (r.x > 0) border.push(y * width + r.x - 1);
      if (r.x + r.w < width) border.push(y * width + r.x + r.w);
    }
    for (const b of border) if (owner[b] < 0 && freeNeighbours(b) <= 1) urgent.push(b);
  };

  const order = shuffle([...Array(width * height).keys()], random);
  let next = 0;
  for (;;) {
    let cell = -1;
    while (urgent.length > 0 && cell < 0) {
      const u = urgent.pop()!;
      if (owner[u] < 0) cell = u;
    }
    if (cell < 0) {
      while (next < order.length && owner[order[next]] >= 0) next++;
      if (next === order.length) return pieces;
      cell = order[next];
    }
    place(cell);
  }
}

/** Joins single-cell pieces to a neighbour, either whole or by taking the neighbour's row or column in line with it. */
function absorbSingles(width: number, height: number, input: Rect[], params: GeneratorParams, random: Random): Rect[] {
  let pieces = input;
  for (let pass = 0; pass < 2; pass++) {
    const owner = new Int32Array(width * height);
    pieces.forEach((p, i) => {
      for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) owner[y * width + x] = i;
    });
    const used = new Set<number>();
    const added: Rect[] = [];
    pieces.forEach((p, i) => {
      if (area(p) !== 1 || used.has(i)) return;
      const options: { neighbour: number; parts: Rect[] }[] = [];
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const nx = p.x + dx;
        const ny = p.y + dy;
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
        const j = owner[ny * width + nx];
        if (used.has(j)) continue;
        const q = pieces[j];
        const ux = Math.min(p.x, q.x);
        const uy = Math.min(p.y, q.y);
        const uw = Math.max(p.x + p.w, q.x + q.w) - ux;
        const uh = Math.max(p.y + p.h, q.y + q.h) - uy;
        if (uw * uh === area(q) + 1 && uw * uh <= params.maxArea) options.push({ neighbour: j, parts: [{ x: ux, y: uy, w: uw, h: uh }] });

        const parts: Rect[] = [];
        if (dx !== 0) {
          parts.push({ x: ux, y: p.y, w: q.w + 1, h: 1 });
          if (p.y > q.y) parts.push({ x: q.x, y: q.y, w: q.w, h: p.y - q.y });
          if (q.y + q.h > p.y + 1) parts.push({ x: q.x, y: p.y + 1, w: q.w, h: q.y + q.h - p.y - 1 });
        } else {
          parts.push({ x: p.x, y: uy, w: 1, h: q.h + 1 });
          if (p.x > q.x) parts.push({ x: q.x, y: q.y, w: p.x - q.x, h: q.h });
          if (q.x + q.w > p.x + 1) parts.push({ x: p.x + 1, y: q.y, w: q.x + q.w - p.x - 1, h: q.h });
        }
        if (area(parts[0]) <= params.maxArea && parts.every((r) => area(r) >= 2)) options.push({ neighbour: j, parts });
      }
      if (options.length === 0) return;
      const chosen = options[random.int(options.length)];
      used.add(i);
      used.add(chosen.neighbour);
      added.push(...chosen.parts);
    });
    pieces = pieces.filter((_, i) => !used.has(i)).concat(added);
  }
  return pieces;
}

/**
 * Improves a layout by random local moves (split a piece, grow one into its neighbour, merge two,
 * re-cut two) under an annealing schedule that minimises an integer energy, then removes any
 * remaining fault line.
 */
function polish(width: number, height: number, input: Rect[], params: GeneratorParams, random: Random): Rect[] {
  const pieces: (Rect | null)[] = [];
  const owner = new Int32Array(width * height);
  const freeIds: number[] = [];
  const counts = new Int32Array(params.maxArea + 1);
  const faultCost = faultLinesMatter(width, height) ? 400 : 40;

  const add = (r: Rect): number => {
    const id = freeIds.length > 0 ? freeIds.pop()! : pieces.length;
    pieces[id] = r;
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) owner[y * width + x] = id;
    counts[area(r)]++;
    return id;
  };
  const remove = (id: number) => {
    counts[area(pieces[id]!)]--;
    pieces[id] = null;
    freeIds.push(id);
  };
  input.forEach(add);

  const energy = (): number => {
    let e = 0;
    for (let a = 1; a <= params.maxArea; a++) e += 3 * Math.abs(10 * counts[a] - params.target10[a]);
    for (const p of pieces) {
      if (!p) continue;
      const short = Math.min(p.w, p.h);
      const long = Math.max(p.w, p.h);
      if (short === 1 && long >= 4) e += 25 * (long - 3);
      else if (short === 2 && long >= 6) e += 10 * (long - 5);
      if (long === 1) e += 20;
    }
    e += faultCost * faultLines(width, height, pieces).length;
    const seen = new Set<number>();
    const pair = (a: number, b: number) => {
      const key = a < b ? a * 65536 + b : b * 65536 + a;
      if (seen.has(key)) return;
      seen.add(key);
      const p = pieces[a]!;
      const q = pieces[b]!;
      if (p.w === q.w && p.h === q.h) e += 20;
      else if (area(p) === area(q)) e += 6;
      if ((p.x === q.x && p.w === q.w) || (p.y === q.y && p.h === q.h)) e += 6;
    };
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        const o = owner[y * width + x];
        if (x + 1 < width && owner[y * width + x + 1] !== o) pair(o, owner[y * width + x + 1]);
        if (y + 1 < height && owner[(y + 1) * width + x] !== o) pair(o, owner[(y + 1) * width + x]);
      }
    return e;
  };

  const neighbourOf = (p: Rect): number => {
    const side = random.int(4);
    let x: number;
    let y: number;
    if (side === 0) [x, y] = [p.x - 1, p.y + random.int(p.h)];
    else if (side === 1) [x, y] = [p.x + p.w, p.y + random.int(p.h)];
    else if (side === 2) [x, y] = [p.x + random.int(p.w), p.y - 1];
    else [x, y] = [p.x + random.int(p.w), p.y + p.h];
    if (x < 0 || y < 0 || x >= width || y >= height) return -1;
    return owner[y * width + x];
  };
  const union = (p: Rect, q: Rect): Rect | null => {
    if (p.y === q.y && p.h === q.h && (p.x + p.w === q.x || q.x + q.w === p.x))
      return { x: Math.min(p.x, q.x), y: p.y, w: p.w + q.w, h: p.h };
    if (p.x === q.x && p.w === q.w && (p.y + p.h === q.y || q.y + q.h === p.y))
      return { x: p.x, y: Math.min(p.y, q.y), w: p.w, h: p.h + q.h };
    return null;
  };
  const splitRandomly = (r: Rect): Rect[] | null => {
    if (r.w < 2 && r.h < 2) return null;
    if (r.w >= 2 && (r.h < 2 || random.int(2) === 0)) {
      const k = 1 + random.int(r.w - 1);
      return [{ x: r.x, y: r.y, w: k, h: r.h }, { x: r.x + k, y: r.y, w: r.w - k, h: r.h }];
    }
    const k = 1 + random.int(r.h - 1);
    return [{ x: r.x, y: r.y, w: r.w, h: k }, { x: r.x, y: r.y + k, w: r.w, h: r.h - k }];
  };
  // p takes a k-deep slice of its neighbour q along their shared side; the rest of q splits into up to three rectangles.
  const grow = (p: Rect, q: Rect, k: number): Rect[] | null => {
    const out: Rect[] = [];
    const keep = (r: Rect) => {
      if (r.w > 0 && r.h > 0) out.push(r);
    };
    if (q.x === p.x + p.w || q.x + q.w === p.x) {
      if (q.y > p.y || p.y + p.h > q.y + q.h || k > q.w) return null;
      const right = q.x === p.x + p.w;
      out.push({ x: right ? p.x : p.x - k, y: p.y, w: p.w + k, h: p.h });
      keep({ x: q.x, y: q.y, w: q.w, h: p.y - q.y });
      keep({ x: q.x, y: p.y + p.h, w: q.w, h: q.y + q.h - p.y - p.h });
      keep({ x: right ? q.x + k : q.x, y: p.y, w: q.w - k, h: p.h });
      return out;
    }
    if (q.y === p.y + p.h || q.y + q.h === p.y) {
      if (q.x > p.x || p.x + p.w > q.x + q.w || k > q.h) return null;
      const down = q.y === p.y + p.h;
      out.push({ x: p.x, y: down ? p.y : p.y - k, w: p.w, h: p.h + k });
      keep({ x: q.x, y: q.y, w: p.x - q.x, h: q.h });
      keep({ x: p.x + p.w, y: q.y, w: q.x + q.w - p.x - p.w, h: q.h });
      keep({ x: p.x, y: down ? q.y + k : q.y, w: p.w, h: q.h - k });
      return out;
    }
    return null;
  };

  let current = energy();
  const tryMove = (removed: number[], added: Rect[], temperature: number) => {
    if (added.some((r) => area(r) > params.maxArea)) return;
    const old = removed.map((id) => pieces[id]!);
    removed.forEach(remove);
    const ids = added.map(add);
    const next = energy();
    const delta = next - current;
    if (delta <= 0 || random.int(temperature + 1) > delta) {
      current = next;
      return;
    }
    ids.forEach(remove);
    old.forEach(add);
  };

  const steps = Math.max(400, 40 * input.length);
  const startTemperature = 40;
  for (let step = 0; step < steps; step++) {
    const temperature = Math.floor((startTemperature * (steps - step)) / steps);
    let id = random.int(pieces.length);
    for (let reroll = 0; !pieces[id] && reroll < 8; reroll++) id = random.int(pieces.length);
    const p = pieces[id];
    if (!p) continue;
    const move = random.int(100);
    if (move < 20) {
      const parts = splitRandomly(p);
      if (parts) tryMove([id], parts, temperature);
      continue;
    }
    const j = neighbourOf(p);
    if (j < 0) continue;
    const q = pieces[j]!;
    if (move < 55) {
      const parts = grow(p, q, 1 + random.int(Math.max(q.w, q.h)));
      if (parts) tryMove([id, j], parts, temperature);
      continue;
    }
    const u = union(p, q);
    if (!u) continue;
    if (move < 75) {
      tryMove([id, j], [u], temperature);
      continue;
    }
    const parts = splitRandomly(u)!;
    const unchanged = (sameRect(parts[0], p) && sameRect(parts[1], q)) || (sameRect(parts[0], q) && sameRect(parts[1], p));
    if (!unchanged) tryMove([id, j], parts, temperature);
  }

  // Annealing leaves the odd fault line; break each one with the best grow move across it.
  if (faultLinesMatter(width, height)) {
    for (let round = 0; round < 40; round++) {
      const line = faultLines(width, height, pieces)[0];
      if (!line) break;
      // Ids change as pieces are removed and re-added, so candidates are kept by cell.
      let best: { cellA: number; cellB: number; parts: Rect[]; energy: number } | null = null;
      const length = line.vertical ? height : width;
      for (let t = 0; t < length; t++) {
        const before = line.vertical ? t * width + line.at - 1 : (line.at - 1) * width + t;
        const after = line.vertical ? t * width + line.at : line.at * width + t;
        for (const [cellA, cellB] of [[before, after], [after, before]]) {
          const depth = line.vertical ? pieces[owner[cellB]]!.w : pieces[owner[cellB]]!.h;
          for (let k = 1; k <= depth; k++) {
            const pi = owner[cellA];
            const qi = owner[cellB];
            const p = pieces[pi]!;
            const q = pieces[qi]!;
            const parts = grow(p, q, k);
            if (!parts || parts.some((r) => area(r) > params.maxArea)) continue;
            remove(pi);
            remove(qi);
            const ids = parts.map(add);
            const e = energy();
            ids.forEach(remove);
            add(p);
            add(q);
            if (!best || e < best.energy) best = { cellA, cellB, parts, energy: e };
          }
        }
      }
      if (!best) break;
      remove(owner[best.cellA]);
      remove(owner[best.cellB]);
      best.parts.forEach(add);
    }
  }
  return pieces.filter((p): p is Rect => p !== null);
}
