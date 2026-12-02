import { describe, expect, it } from 'vitest';
import { GENERATOR_VERSION } from './generator';
import { type Identity, identityKey, normalizeSeed, parseQuery, toQuery, withDifficulty, withSeed } from './identity';
import { sampleIdentities } from './sampleIdentities';

describe('puzzle links', () => {
  it('use the documented query for each kind', () => {
    const v = `v=${GENERATOR_VERSION}`;
    expect(toQuery({ kind: 'std', difficulty: 'medium', seed: 'k3j9x2' })).toBe(`d=medium&s=k3j9x2&${v}`);
    expect(toQuery({ kind: 'custom', width: 20, height: 15, seed: 'k3j9x2' })).toBe(`w=20&h=15&s=k3j9x2&${v}`);
    expect(toQuery({ kind: 'daily', date: '2026-11-30', difficulty: 'hard' })).toBe(`daily=2026-11-30&d=hard&${v}`);
  });

  it('read back every identity they write, whatever the seed contains', () => {
    for (const identity of sampleIdentities) {
      expect(parseQuery(`?${toQuery(identity)}`)).toEqual({ identity, version: GENERATOR_VERSION });
    }
  });

  it('keep the version they were made with, and mean the current one without it', () => {
    expect(parseQuery('?d=easy&s=abc&v=7')?.version).toBe(7);
    expect(parseQuery('?d=easy&s=abc')?.version).toBe(GENERATOR_VERSION);
  });

  it('ignore parameters that belong to no puzzle', () => {
    expect(parseQuery('?d=hard&s=x1&utm_source=chat')?.identity).toEqual({ kind: 'std', difficulty: 'hard', seed: 'x1' });
    expect(parseQuery('')).toBeNull();
    expect(parseQuery('?utm_source=chat')).toBeNull();
  });

  it.each([
    ['unknown difficulty', '?d=insane&s=abc'],
    ['missing seed', '?d=easy'],
    ['missing difficulty', '?s=abc'],
    ['blank seed', '?d=easy&s=%20%20'],
    ['seed over 32 characters', `?d=easy&s=${'x'.repeat(33)}`],
    ['control character in seed', '?d=easy&s=a%07b'],
    ['version zero', '?d=easy&s=abc&v=0'],
    ['version not a number', '?d=easy&s=abc&v=one'],
    ['width zero', '?w=0&h=5&s=abc'],
    ['width over 36', '?w=37&h=5&s=abc'],
    ['width with a sign', '?w=+5&h=5&s=abc'],
    ['height missing', '?w=5&s=abc'],
    ['custom without seed', '?w=5&h=5'],
    ['day that does not exist', '?daily=2026-02-29&d=easy'],
    ['century that is not a leap year', '?daily=2100-02-29&d=easy'],
    ['month 13', '?daily=2026-13-01&d=easy'],
    ['date in another format', '?daily=30-11-2026&d=easy'],
    ['daily without difficulty', '?daily=2026-11-30'],
  ])('are ignored with %s', (_, query) => {
    expect(parseQuery(query)).toBeNull();
  });

  it('read a daily or custom puzzle even when a seed or difficulty comes along', () => {
    const daily: Identity = { kind: 'daily', date: '2028-02-29', difficulty: 'easy' };
    expect(parseQuery('?daily=2028-02-29&d=easy&s=abc')?.identity).toEqual(daily);
    expect(parseQuery('?w=9&h=4&s=abc&d=hard')?.identity).toEqual({ kind: 'custom', width: 9, height: 4, seed: 'abc' });
  });
});

describe('seeds', () => {
  it('are trimmed and case-sensitive', () => {
    expect(normalizeSeed('  Abc ')).toBe('Abc');
    const lower = identityKey({ kind: 'std', difficulty: 'easy', seed: 'abc' });
    const upper = identityKey({ kind: 'std', difficulty: 'easy', seed: 'ABC' });
    expect(lower).not.toBe(upper);
  });

  it('count characters, not UTF-16 units, toward the 32 limit', () => {
    expect(normalizeSeed('🪨'.repeat(32))).toBe('🪨'.repeat(32));
    expect(normalizeSeed('🪨'.repeat(33))).toBeNull();
  });

  it('refuse text a link cannot carry', () => {
    expect(normalizeSeed('a\uD800b')).toBeNull();
  });
});

describe('withSeed', () => {
  it('keeps the kind and size, and turns a daily puzzle into a random one of its difficulty', () => {
    expect(withSeed({ kind: 'std', difficulty: 'hard', seed: 'a' }, 'b')).toEqual({ kind: 'std', difficulty: 'hard', seed: 'b' });
    expect(withSeed({ kind: 'custom', width: 20, height: 15, seed: 'a' }, 'b')).toEqual({ kind: 'custom', width: 20, height: 15, seed: 'b' });
    expect(withSeed({ kind: 'daily', date: '2026-11-30', difficulty: 'expert' }, 'b')).toEqual({ kind: 'std', difficulty: 'expert', seed: 'b' });
  });
});

describe('withDifficulty', () => {
  it("keeps a daily puzzle's day, and otherwise makes a random puzzle of that difficulty", () => {
    expect(withDifficulty({ kind: 'daily', date: '2026-11-30', difficulty: 'easy' }, 'hard', 'b')).toEqual({ kind: 'daily', date: '2026-11-30', difficulty: 'hard' });
    expect(withDifficulty({ kind: 'std', difficulty: 'easy', seed: 'a' }, 'hard', 'b')).toEqual({ kind: 'std', difficulty: 'hard', seed: 'b' });
    expect(withDifficulty({ kind: 'custom', width: 20, height: 15, seed: 'a' }, 'hard', 'b')).toEqual({ kind: 'std', difficulty: 'hard', seed: 'b' });
  });
});
