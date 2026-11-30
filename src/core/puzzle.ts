/** A number on the board: the cell it sits in and the area of the rectangle that must contain it. */
export type Clue = { x: number; y: number; n: number };

export type Puzzle = { width: number; height: number; clues: Clue[] };
