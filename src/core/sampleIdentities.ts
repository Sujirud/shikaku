import type { Identity } from './identity';

/**
 * Identities spanning every puzzle kind, board shape and seed alphabet (spaces, separators,
 * Thai, an emoji outside the Basic Multilingual Plane). Tests pin the puzzles they produce and
 * compare them across JavaScript engines.
 */
export const sampleIdentities: Identity[] = [
  { kind: 'std', difficulty: 'easy', seed: 'a1b2c3' },
  { kind: 'std', difficulty: 'easy', seed: 'zz9x0q' },
  { kind: 'std', difficulty: 'medium', seed: 'k3j9x2' },
  { kind: 'std', difficulty: 'medium', seed: 'Hello world' },
  { kind: 'std', difficulty: 'hard', seed: 'k3j9x2' },
  { kind: 'std', difficulty: 'hard', seed: 'ก้อนหิน 🪨' },
  { kind: 'std', difficulty: 'expert', seed: 'k3j9x2' },
  { kind: 'std', difficulty: 'expert', seed: 'a|b&c=d' },
  { kind: 'custom', width: 1, height: 1, seed: 'one' },
  { kind: 'custom', width: 1, height: 20, seed: 'strip' },
  { kind: 'custom', width: 20, height: 1, seed: 'strip' },
  { kind: 'custom', width: 2, height: 36, seed: 'k3j9x2' },
  { kind: 'custom', width: 3, height: 30, seed: 'k3j9x2' },
  { kind: 'custom', width: 7, height: 5, seed: 'k3j9x2' },
  { kind: 'custom', width: 20, height: 15, seed: 'k3j9x2' },
  { kind: 'custom', width: 36, height: 36, seed: 'k3j9x2' },
  { kind: 'daily', date: '2026-11-30', difficulty: 'easy' },
  { kind: 'daily', date: '2026-11-30', difficulty: 'expert' },
  { kind: 'daily', date: '2027-02-28', difficulty: 'medium' },
  { kind: 'daily', date: '2028-02-29', difficulty: 'hard' },
];
