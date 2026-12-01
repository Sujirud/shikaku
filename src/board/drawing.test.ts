import { describe, expect, it } from 'vitest';
import { type Aim, type Cell, keyboardAim, outcome, type PointerInput, step, twoClickTap } from './drawing';
import type { Piece } from '../core/game';

const cell = (x: number, y: number): Cell => ({ x, y });
const down = (x: number, y: number, extra: Partial<Extract<PointerInput, { type: 'down' }>> = {}): PointerInput => ({
  type: 'down', pointerId: 1, cell: cell(x, y), edits: true, button: 0, isPrimary: true, ...extra,
});
const move = (x: number, y: number, pointerId = 1, pressed = true): PointerInput => ({ type: 'move', pointerId, cell: cell(x, y), pressed });
const up = (x: number, y: number, pointerId = 1): PointerInput => ({ type: 'up', pointerId, cell: cell(x, y) });

/** Feeds events in order and collects what each release and secondary click did. */
function run(inputs: PointerInput[], pieces: Piece[] = []) {
  let aim: Aim | null = null;
  const done: string[] = [];
  for (const input of inputs) {
    const next = step(aim, input);
    if (next.erase) done.push(`erase ${next.erase.x},${next.erase.y}`);
    if (next.released) {
      const action = outcome(next.released, 3, pieces);
      done.push(action.type === 'remove' ? `remove ${action.x},${action.y}` : `place ${Object.values(action.piece).join(',')}`);
    }
    aim = next.aim;
  }
  return { aim, done };
}

const piece: Piece = { x: 2, y: 2, w: 2, h: 1, color: 0 };

describe('drawing on the board', () => {
  it('places a 1×1 piece for a tap on an empty cell, even if the pointer wobbles inside it', () => {
    expect(run([down(1, 1), move(1, 1), up(1, 1)]).done).toEqual(['place 1,1,1,1,3']);
  });

  it('removes the piece under a tap', () => {
    expect(run([down(3, 2), up(3, 2)], [piece]).done).toEqual(['remove 3,2']);
  });

  it('places the rectangle between the start and the release for a drag', () => {
    expect(run([down(3, 1), move(2, 2), move(1, 3), up(1, 4)], [piece]).done).toEqual(['place 1,1,3,4,3']);
  });

  it('places a 1×1 piece, over any piece there, for a drag that comes back to its start', () => {
    expect(run([down(2, 2), move(3, 2), move(2, 2), up(2, 2)], [piece]).done).toEqual(['place 2,2,1,1,3']);
  });

  it('removes the piece under a secondary click and draws nothing', () => {
    expect(run([down(3, 2, { button: 2 }), up(3, 2)], [piece])).toEqual({ aim: null, done: ['erase 3,2'] });
  });

  it('ignores presses that cannot change the board and other buttons', () => {
    expect(run([down(0, 0, { edits: false }), up(0, 0)]).done).toEqual([]);
    expect(run([down(0, 0, { button: 1 }), up(0, 0)]).done).toEqual([]);
  });

  it('drops the drawing on Esc, when the browser cancels the pointer, or when a second pointer comes down', () => {
    expect(run([down(0, 0), move(2, 2), { type: 'escape' }, up(2, 2)]).done).toEqual([]);
    expect(run([down(0, 0), move(2, 2), { type: 'cancel', pointerId: 1 }, up(2, 2)]).done).toEqual([]);
    expect(run([down(0, 0), move(2, 2), down(4, 4, { pointerId: 2, isPrimary: false }), up(2, 2)]).done).toEqual([]);
  });

  it('follows only the pointer that started the drawing', () => {
    expect(run([down(0, 0), move(4, 4, 2), up(4, 4, 2), up(1, 0)]).done).toEqual(['place 0,0,2,1,3']);
  });

  // Chrome on macOS, releasing a trackpad click, drops pointer capture, then reports the button
  // coming up as a move, and only then sends the pointerup.
  it('places the piece when the browser drops pointer capture and reports the release as a move first', () => {
    const chromeTrackpad = [down(0, 0), move(2, 1), { type: 'captureLost', pointerId: 1 }, move(3, 1, 1, false), up(3, 1)] as PointerInput[];
    expect(run(chromeTrackpad)).toEqual({ aim: null, done: ['place 0,0,4,2,3'] });
  });

  // The release can happen where the page never hears it, outside an embedded browser view for
  // example. The press must still take effect, and must not swallow the next one.
  it('finishes a press whose release never arrived where it was last seen, once the pointer moves on with no button held', () => {
    expect(run([down(0, 0), move(2, 1), move(4, 4, 1, false), move(4, 3, 1, false)])).toEqual({ aim: null, done: ['place 0,0,3,2,3'] });
  });

  it('finishes a press whose release was missed when the same pointer presses again, then draws the new press', () => {
    expect(run([down(0, 0), move(1, 0), down(3, 3), up(3, 3)]).done).toEqual(['place 0,0,2,1,3', 'place 3,3,1,1,3']);
  });
});

describe('drawing with the keyboard', () => {
  it('places the rectangle from the start to the cursor', () => {
    expect(outcome(keyboardAim(cell(1, 1), cell(3, 2)), 3, [piece])).toEqual({ type: 'place', piece: { x: 1, y: 1, w: 3, h: 2, color: 3 } });
  });

  it('taps when it ends on the start cell: a 1×1 piece on an empty cell, removal on a piece', () => {
    expect(outcome(keyboardAim(cell(0, 0), cell(0, 0)), 3, [piece])).toEqual({ type: 'place', piece: { x: 0, y: 0, w: 1, h: 1, color: 3 } });
    expect(outcome(keyboardAim(cell(3, 2), cell(3, 2)), 3, [piece])).toEqual({ type: 'remove', x: 3, y: 2 });
  });
});

describe('two-click select', () => {
  it('chooses the first corner with the first tap, even on a piece', () => {
    expect(twoClickTap(null, cell(3, 2), 3, [piece])).toEqual({ corner: cell(3, 2), action: null });
  });

  it('places the rectangle between the corners with a tap on another cell, over any piece there', () => {
    expect(twoClickTap(cell(4, 3), cell(1, 1), 3, [piece])).toEqual({ corner: null, action: { type: 'place', piece: { x: 1, y: 1, w: 4, h: 3, color: 3 } } });
  });

  it('taps when the second tap is on the corner: 1×1 on an empty cell, removal on a piece', () => {
    expect(twoClickTap(cell(0, 0), cell(0, 0), 3, [piece])).toEqual({ corner: null, action: { type: 'place', piece: { x: 0, y: 0, w: 1, h: 1, color: 3 } } });
    expect(twoClickTap(cell(2, 2), cell(2, 2), 3, [piece])).toEqual({ corner: null, action: { type: 'remove', x: 2, y: 2 } });
  });
});

