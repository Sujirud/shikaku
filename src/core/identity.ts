import { type DifficultyId, difficulties } from './difficulty';
import { type Generated, GENERATOR_VERSION, generatePuzzle } from './generator';

/** What names a puzzle. The generator turns an identity into the same puzzle every time. */
export type Identity =
  | { kind: 'std'; difficulty: DifficultyId; seed: string }
  | { kind: 'custom'; width: number; height: number; seed: string }
  | { kind: 'daily'; date: string; difficulty: DifficultyId };

/** Largest width or height of a custom board. */
export const MAX_SIDE = 36;
const MAX_SEED_LENGTH = 32;

const SEED_ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789';

/** A fresh seed for a random puzzle: six lowercase letters and digits, short enough to read out. */
export function randomSeed(): string {
  const bytes = new Uint8Array(1);
  let seed = '';
  while (seed.length < 6) {
    crypto.getRandomValues(bytes);
    // 252 is the largest multiple of 36 that fits a byte; larger bytes would favour the first letters.
    if (bytes[0] < 252) seed += SEED_ALPHABET[bytes[0] % 36];
  }
  return seed;
}

/** The same kind of puzzle with another seed; a daily puzzle becomes a random one of its difficulty. */
export function withSeed(id: Identity, seed: string): Identity {
  return id.kind === 'custom' ? { ...id, seed } : { kind: 'std', difficulty: id.difficulty, seed };
}

/** Canonical text form, e.g. `std|medium|k3j9x2`: what the generator is seeded with, and how two puzzles are told apart. */
export function identityKey(id: Identity): string {
  switch (id.kind) {
    case 'std':
      return `std|${id.difficulty}|${id.seed}`;
    case 'custom':
      return `custom|${id.width}x${id.height}|${id.seed}`;
    case 'daily':
      return `daily|${id.date}|${id.difficulty}`;
  }
}

export function boardSize(id: Identity): { width: number; height: number } {
  if (id.kind === 'custom') return { width: id.width, height: id.height };
  const { size } = difficulties.find((d) => d.id === id.difficulty)!;
  return { width: size, height: size };
}

export function puzzleFor(id: Identity): Generated | null {
  const { width, height } = boardSize(id);
  return generatePuzzle(width, height, identityKey(id));
}

/** Query string, without the leading `?`, of a link to the puzzle made by this generator version. */
export function toQuery(id: Identity): string {
  const params =
    id.kind === 'std'
      ? [['d', id.difficulty], ['s', id.seed]]
      : id.kind === 'custom'
        ? [['w', String(id.width)], ['h', String(id.height)], ['s', id.seed]]
        : [['daily', id.date], ['d', id.difficulty]];
  return new URLSearchParams([...params, ['v', String(GENERATOR_VERSION)]]).toString();
}

/** A puzzle named by a link, and the generator version the link was made with. */
export type PuzzleLink = { identity: Identity; version: number };

/** Reads a link's query string. Null when it names no puzzle or any of its puzzle parameters is invalid. */
export function parseQuery(search: string): PuzzleLink | null {
  const query = new URLSearchParams(search);
  const v = query.get('v');
  if (v !== null && !/^[1-9][0-9]*$/.test(v)) return null;
  const identity = parseIdentity(query);
  // Hand-written links tend to leave out `v`; they mean the current generator.
  return identity && { identity, version: v === null ? GENERATOR_VERSION : Number(v) };
}

// `daily` and `w`/`h` mark their kinds; `d` and `s` alone mean a standard puzzle.
function parseIdentity(query: URLSearchParams): Identity | null {
  const difficulty = parseDifficulty(query.get('d'));
  if (query.has('daily')) {
    const date = query.get('daily')!;
    return difficulty && isCalendarDate(date) ? { kind: 'daily', date, difficulty } : null;
  }
  const seed = normalizeSeed(query.get('s') ?? '');
  if (query.has('w') || query.has('h')) {
    const width = parseSide(query.get('w'));
    const height = parseSide(query.get('h'));
    return width && height && seed ? { kind: 'custom', width, height, seed } : null;
  }
  return difficulty && seed ? { kind: 'std', difficulty, seed } : null;
}

/**
 * A seed as players may type it: trimmed, 1–32 characters, case-sensitive, any printable text.
 * Lone surrogates are refused because URLs cannot carry them, so a link would name another seed.
 */
export function normalizeSeed(input: string): string | null {
  const seed = input.trim();
  const length = [...seed].length;
  return length >= 1 && length <= MAX_SEED_LENGTH && !/[\p{Cc}\p{Cs}]/u.test(seed) ? seed : null;
}

function parseDifficulty(value: string | null): DifficultyId | null {
  return difficulties.find((d) => d.id === value)?.id ?? null;
}

function parseSide(value: string | null): number | null {
  if (value === null || !/^[0-9]{1,2}$/.test(value)) return null;
  const side = Number(value);
  return side >= 1 && side <= MAX_SIDE ? side : null;
}

/** `YYYY-MM-DD` naming a day that exists in the Gregorian calendar. */
function isCalendarDate(value: string): boolean {
  const match = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(value);
  if (!match) return false;
  const [year, month, day] = match.slice(1).map(Number);
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
  return days !== undefined && day >= 1 && day <= days;
}
