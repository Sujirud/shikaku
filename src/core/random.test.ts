import { describe, expect, it } from 'vitest';
import { seededRandom, shuffle } from './random';

describe('seededRandom', () => {
  // Shared puzzle links depend on this exact sequence; a change here changes every puzzle.
  it('produces the pinned sequence for a seed', () => {
    const r = seededRandom('v1|std|easy|a1b2c3');
    expect([r.next(), r.next(), r.next(), r.int(1000)]).toEqual([4166080402, 1508285851, 3126805103, 351]);
  });

  it('gives different sequences for different seeds', () => {
    expect(seededRandom('a').next()).not.toBe(seededRandom('b').next());
  });
});

describe('shuffle', () => {
  it('keeps every item exactly once', () => {
    const items = [...Array(50).keys()];
    expect([...shuffle(items.slice(), seededRandom('s'))].sort((a, b) => a - b)).toEqual(items);
  });
});
