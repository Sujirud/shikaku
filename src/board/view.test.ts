import { describe, expect, it } from 'vitest';
import { cellCentre, FIT_MARGIN, fitCellSize } from './geometry';
import { edgePan, FITTED, type Frame, layout, nextZoomStep, panBy, pinchView, revealCell, type View, zoomAt, zoomLimits, zoomSteps } from './view';

// A 10×10 board in an 800×600 area: limited by the height, so it fits 16px from the top and bottom
// with cells of about 48px.
const frame: Frame = { width: 800, height: 600, cols: 10, rows: 10 };
const fitted = fitCellSize(10, 10, 800, 600);

/** The board point at (px, py) in the area, as a share of the board's size. */
function pointAt(view: View, f: Frame, px: number, py: number) {
  const l = layout(view, f);
  return { x: (px - l.x) / l.width, y: (py - l.y) / l.height };
}

describe('zoom', () => {
  it('goes from 50% to where cells are 96px wide, and always at least to 100%', () => {
    expect(zoomLimits(frame)).toEqual({ min: 0.5, max: 96 / fitted });
    expect(zoomSteps(frame)).toEqual([0.5, 0.75, 1, 1.5, 2]);
    // Five cells across a large window are wider than 96px when fitted.
    expect(zoomLimits({ width: 1600, height: 1200, cols: 5, rows: 5 }).max).toBe(1);
    expect(zoomSteps({ width: 1600, height: 1200, cols: 5, rows: 5 })).toEqual([0.5, 0.75, 1]);
    expect(zoomSteps({ width: 400, height: 400, cols: 36, rows: 36 })).toEqual([0.5, 0.75, 1, 1.5, 2, 3, 4, 6, 8]);
  });

  it('steps to the next menu choice up or down, from a step or from between two', () => {
    const steps = [0.5, 0.75, 1, 1.5, 2];
    expect(nextZoomStep(steps, 1, 1)).toBe(1.5);
    expect(nextZoomStep(steps, 1.37, 1)).toBe(1.5);
    expect(nextZoomStep(steps, 1.37, -1)).toBe(1);
    expect(nextZoomStep(steps, 1.502, -1)).toBe(1);
    expect(nextZoomStep(steps, 2.02, 1)).toBeNull();
    expect(nextZoomStep(steps, 2.02, -1)).toBe(2);
    expect(nextZoomStep(steps, 0.5, -1)).toBeNull();
  });

  it('opens with the whole board fitted and centred', () => {
    const l = layout(FITTED, frame);
    expect(l.cell).toBeCloseTo(fitted);
    expect(l.y).toBeCloseTo(FIT_MARGIN);
    expect(l.y + l.height).toBeCloseTo(600 - FIT_MARGIN);
    expect(l.x + l.width / 2).toBeCloseTo(400);
  });

  it('keeps the board point under the pointer in place, and stays within the limits', () => {
    const view = zoomAt(FITTED, frame, 1.5, 200, 150);
    expect(layout(view, frame).zoom).toBe(1.5);
    expect(pointAt(view, frame, 200, 150).x).toBeCloseTo(pointAt(FITTED, frame, 200, 150).x);
    expect(pointAt(view, frame, 200, 150).y).toBeCloseTo(pointAt(FITTED, frame, 200, 150).y);
    expect(layout(zoomAt(view, frame, 20, 200, 150), frame).cell).toBeCloseTo(96);
    expect(layout(zoomAt(view, frame, 0.1, 200, 150), frame).zoom).toBe(0.5);
  });

  it('keeps the zoom and the board point in the middle when the area changes size', () => {
    const view = panBy(zoomAt(FITTED, frame, 1.4, 100, 100), frame, -30, 20);
    const resized: Frame = { ...frame, width: 500, height: 900 };
    expect(layout(view, resized).zoom).toBe(1.4);
    expect(pointAt(view, resized, 250, 450).x).toBeCloseTo(pointAt(view, frame, 400, 300).x);
    expect(pointAt(view, resized, 250, 450).y).toBeCloseTo(pointAt(view, frame, 400, 300).y);
  });
});

describe('moving the board', () => {
  // 15% of the 800×600 area.
  const [mx, my] = [120, 90];

  function expectAt(view: View, x: number, y: number) {
    const l = layout(view, frame);
    expect(l.x).toBeCloseTo(x);
    expect(l.y).toBeCloseTo(y);
  }

  it('lets a board smaller than the area go 15% of the area past an edge, and no further', () => {
    const small = zoomAt(FITTED, frame, 0.5, 400, 300);
    const { width, height } = layout(small, frame);
    expectAt(panBy(small, frame, -2000, -2000), -mx, -my);
    expectAt(panBy(small, frame, 2000, 2000), 800 - width + mx, 600 - height + my);
  });

  it('lets a board larger than the area show at most 15% of the area beyond its edges', () => {
    const large = zoomAt(FITTED, frame, 1.8, 400, 300);
    const { width, height } = layout(large, frame);
    expect(width).toBeGreaterThan(800);
    expectAt(panBy(large, frame, 5000, 5000), mx, my);
    expectAt(panBy(large, frame, -5000, -5000), 800 - width - mx, 600 - height - my);
  });

  it('starts from where the board is shown, so moving back from past a limit is immediate', () => {
    const atLimit = panBy(FITTED, frame, 5000, 0);
    expect(layout(panBy(atLimit, frame, -10, 0), frame).x).toBeCloseTo(layout(atLimit, frame).x - 10);
  });
});

describe('pinching with two fingers', () => {
  it('zooms by the change in the fingers\' distance and keeps the board point under their midpoint with them', () => {
    const start = zoomAt(FITTED, frame, 1.2, 400, 300);
    const from = { x: 300, y: 250, distance: 100 };
    const to = { x: 340, y: 220, distance: 150 };
    const view = pinchView(start, frame, from, to);
    expect(layout(view, frame).zoom).toBeCloseTo(1.8);
    const before = pointAt(start, frame, from.x, from.y);
    const after = pointAt(view, frame, to.x, to.y);
    expect(after.x).toBeCloseTo(before.x);
    expect(after.y).toBeCloseTo(before.y);
  });

  it('moves the board without zooming when the fingers keep their distance', () => {
    const view = pinchView(FITTED, frame, { x: 400, y: 300, distance: 80 }, { x: 430, y: 280, distance: 80 });
    expect(layout(view, frame).zoom).toBe(1);
    expect(layout(view, frame).x).toBeCloseTo(layout(FITTED, frame).x + 30);
    expect(layout(view, frame).y).toBeCloseTo(layout(FITTED, frame).y - 20);
  });

  it('stays within the zoom limits however far the fingers spread', () => {
    expect(layout(pinchView(FITTED, frame, { x: 400, y: 300, distance: 10 }, { x: 400, y: 300, distance: 500 }), frame).cell).toBeCloseTo(96);
    expect(layout(pinchView(FITTED, frame, { x: 400, y: 300, distance: 500 }, { x: 400, y: 300, distance: 10 }), frame).zoom).toBe(0.5);
  });
});

describe('keeping a cell in view', () => {
  const zoomed = zoomAt(FITTED, frame, 2, 400, 300);

  /** The cell's edges in the area. */
  function cellBox(view: View, col: number, row: number) {
    const l = layout(view, frame);
    const c = cellCentre(col, row, l.width, frame.cols);
    return { left: l.x + c.x - l.cell / 2, right: l.x + c.x + l.cell / 2, top: l.y + c.y - l.cell / 2, bottom: l.y + c.y + l.cell / 2 };
  }

  it('leaves the view as it is for a cell already in view', () => {
    expect(revealCell(zoomed, frame, 5, 5)).toBe(zoomed);
  });

  it('moves the board just enough to show a cell beyond an edge, with a margin', () => {
    expect(cellBox(zoomed, 0, 9).left).toBeLessThan(0);
    const box = cellBox(revealCell(zoomed, frame, 0, 9), 0, 9);
    expect(box.left).toBeCloseTo(FIT_MARGIN);
    expect(box.bottom).toBeCloseTo(600 - FIT_MARGIN);
  });
});

describe('moving the board while aiming near an edge', () => {
  // Zoomed in around the middle, so the board runs past every edge.
  const zoomed = zoomAt(FITTED, frame, 1.5, 400, 300);
  const shown = layout(zoomed, frame);

  it('leaves a board that is in view where it is', () => {
    for (const [px, py] of [[0, 300], [799, 300], [400, 0], [400, 599], [-50, -50]]) expect(edgePan(FITTED, frame, px, py, 16)).toBe(FITTED);
  });

  it('brings in the part of the board beyond the edge the pointer is near, faster nearer the edge', () => {
    const near = layout(edgePan(zoomed, frame, 2, 300, 16), frame);
    const far = layout(edgePan(zoomed, frame, 24, 300, 16), frame);
    expect(near.y).toBeCloseTo(shown.y);
    expect(near.x).toBeGreaterThan(far.x);
    expect(far.x).toBeGreaterThan(shown.x);
    expect(layout(edgePan(zoomed, frame, 400, 590, 16), frame).y).toBeLessThan(shown.y);
    expect(edgePan(zoomed, frame, 400, 300, 16)).toBe(zoomed);
  });

  it('stops once that side of the board is as far in as on a fitted board', () => {
    let view = zoomed;
    for (let i = 0; i < 200; i++) view = edgePan(view, frame, -10, 300, 16);
    expect(layout(view, frame).x).toBeCloseTo(FIT_MARGIN);
    expect(edgePan(view, frame, -10, 300, 16)).toBe(view);
  });
});
