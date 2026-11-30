// How large the pieces of a generated puzzle are, as a function of the board's cell count N.
//
// Each row of SIZE_CLASSES covers the cell counts that share the same largest area,
// round(2.6 * mean) but at least 4, where mean = 1.2 * ln(N) - 0.3. The weights follow
// a^2 * e^(-3a / mean), taken where 2.6 * mean equals the row's largest area, and are scaled so
// the most common area is 1000. Single cells get a fifth of the formula's weight on boards larger
// than 4 cells, where they look like filler. The table holds integers because Math.log and
// Math.exp may round differently in different JavaScript engines, and every engine must build the
// same puzzles.

/** [smallest cell count of the class, weight of area 1, 2, … up to the class's largest area] */
const SIZE_CLASSES: readonly (readonly [number, readonly number[]])[] = [
  [1, [1000, 569, 182, 46]],
  [5, [351, 1000, 320, 81]],
  [6, [238, 1000, 473, 177, 58]],
  [8, [183, 1000, 613, 297, 127, 50]],
  [11, [152, 1000, 738, 431, 221, 104, 47]],
  [15, [133, 1000, 849, 569, 335, 182, 94, 46]],
  [20, [119, 1000, 946, 707, 464, 281, 161, 88, 47]],
  [27, [106, 970, 1000, 815, 584, 385, 240, 144, 84, 47]],
  [38, [92, 903, 1000, 875, 673, 477, 319, 205, 128, 78, 46]],
  [52, [82, 851, 1000, 928, 757, 569, 404, 276, 182, 117, 74, 46]],
  [71, [74, 810, 1000, 976, 837, 661, 494, 354, 246, 167, 111, 72, 47]],
  [98, [66, 762, 982, 1000, 895, 738, 576, 431, 312, 221, 153, 104, 70, 47]],
  [134, [59, 707, 946, 1000, 929, 795, 644, 500, 376, 276, 199, 140, 98, 68, 46]],
  [185, [54, 663, 916, 1000, 960, 849, 709, 569, 442, 335, 249, 182, 131, 94, 66, 46]],
  [255, [50, 626, 890, 1000, 988, 899, 773, 638, 511, 398, 305, 229, 170, 125, 90, 65, 46]],
  [351, [45, 587, 856, 987, 1000, 934, 824, 698, 572, 458, 359, 277, 211, 159, 118, 87, 64, 46]],
  [483, [41, 548, 818, 965, 1000, 955, 862, 747, 627, 514, 412, 325, 253, 195, 148, 112, 84, 62, 46]],
  [666, [38, 516, 785, 945, 1000, 975, 898, 795, 681, 569, 466, 376, 299, 234, 182, 140, 107, 81, 61, 46]],
  [917, [35, 488, 757, 928, 1000, 993, 932, 840, 733, 624, 521, 428, 346, 277, 219, 172, 134, 104, 80, 61, 46]],
  [1263, [33, 459, 724, 903, 990, 1000, 955, 875, 777, 673, 571, 477, 392, 319, 257, 205, 162, 128, 100, 78, 60, 46]],
];

export type GeneratorParams = {
  /** Largest piece area. */
  maxArea: number;
  /** Relative frequency of each area, indexed by area; 0 for areas that do not fit the board. */
  weights: number[];
  /** Expected number of pieces of each area on the board, times 10. */
  target10: number[];
};

export function generatorParams(width: number, height: number): GeneratorParams {
  const cells = width * height;
  let base = SIZE_CLASSES[0][1];
  for (const [minCells, row] of SIZE_CLASSES) if (cells >= minCells) base = row;

  const weights = [0];
  for (let area = 1; area <= base.length; area++) weights.push(base[area - 1] * shapeFactor(area, width, height));
  while (weights[weights.length - 1] === 0) weights.pop();

  let weightedAreas = 0;
  weights.forEach((w, area) => (weightedAreas += w * area));
  const target10 = weights.map((w) => Math.floor((20 * cells * w + weightedAreas) / (2 * weightedAreas)));
  return { maxArea: weights.length - 1, weights, target10 };
}

/**
 * Per-mille factor for an area, from its squarest shape that fits the board. Areas that only fit
 * as long thin strips (primes, twice a prime) are made rarer, or boards look stripy.
 */
function shapeFactor(area: number, width: number, height: number): number {
  const short = Math.min(width, height);
  const long = Math.max(width, height);
  let side = 0;
  for (let s = 1; s * s <= area; s++) if (area % s === 0 && s <= short && area / s <= long) side = s;
  if (side === 0) return 0;
  const square = side * side;
  if (area <= 2 * square) return 1000;
  if (area <= 3 * square) return 700;
  if (area <= 4 * square) return 450;
  return Math.max(60, Math.floor((1000 * square) / area));
}
