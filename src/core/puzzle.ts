/** A number on the board: the cell it sits in and the area of the rectangle that must contain it. */
export type Clue = { x: number; y: number; n: number };

/** A rectangle of cells: its top-left cell and its size in cells. */
export type Rect = { x: number; y: number; w: number; h: number };

export type Puzzle = { width: number; height: number; clues: Clue[] };

export const sameRect = (a: Rect, b: Rect) => a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h;

export const contains = (r: Rect, x: number, y: number) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;

export const overlaps = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
