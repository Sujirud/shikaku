import { describe, expect, it } from 'vitest';
import { MAX_TICK_GAP, newClock, pause, tick } from './timer';

const ticks = (times: number[], clock = newClock()) => times.reduce(tick, clock);

describe('clock', () => {
  it('sums the time between ticks', () => {
    expect(ticks([1000, 1250, 1500, 2600]).elapsed).toBe(1600);
  });

  it(`skips a gap longer than ${MAX_TICK_GAP} ms, as when the device slept`, () => {
    expect(ticks([0, 500, 500 + MAX_TICK_GAP + 1, 3200]).elapsed).toBe(500 + 699);
    expect(ticks([0, MAX_TICK_GAP]).elapsed).toBe(MAX_TICK_GAP);
  });

  it('does not count the time it was paused', () => {
    const paused = pause(ticks([0, 1000]));
    expect(ticks([1500, 1700], paused).elapsed).toBe(1200);
  });
});
