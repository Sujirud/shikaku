// Values kept between visits. Every one goes through storedValue, which survives broken, newer or
// missing data.
import { type DifficultyId, difficulties } from './core/difficulty';
import { MAX_SIDE } from './core/identity';
import { readGame, type SavedGame, storeGame } from './core/savedGame';
import { readLog, type SolveLog, storeLog } from './core/solveLog';
import { storedValue } from './core/storage';
import { languages } from './i18n/index.svelte';

export const themes = ['system', 'light', 'dark'] as const;
export const motions = ['system', 'full', 'reduced'] as const;

/** The player's choices in Settings. */
export type Settings = {
  /** 'system', or the code of one of the dictionaries. */
  language: string;
  theme: (typeof themes)[number];
  motion: (typeof motions)[number];
  /** Tap two corners to draw instead of dragging. */
  twoClick: boolean;
  /** Fade pieces that break a rule, and let placements sound and feel right or wrong. */
  highlightErrors: boolean;
  showTimer: boolean;
  sound: boolean;
  /** Vibration, where the browser has it. */
  haptics: boolean;
  /** Ask before leaving a puzzle in progress; "Don't ask again" in that question turns it off. */
  confirmLeave: boolean;
};

const defaultSettings: Settings = {
  language: 'system',
  theme: 'system',
  motion: 'system',
  twoClick: false,
  highlightErrors: true,
  showTimer: true,
  sound: true,
  haptics: false,
  confirmLeave: true,
};

/**
 * Settings from stored data. Each field that is missing or not one of its choices takes its
 * default on its own, so adding a setting needs no migration and one bad value keeps the others.
 */
export function parseSettings(data: unknown): Settings | null {
  if (typeof data !== 'object' || data === null) return null;
  const stored = data as Record<string, unknown>;
  const choose = <K extends keyof Settings>(key: K, choices: readonly Settings[K][]): Settings[K] =>
    choices.includes(stored[key] as Settings[K]) ? (stored[key] as Settings[K]) : defaultSettings[key];
  return {
    language: choose('language', ['system', ...languages.map((l) => l.code)]),
    theme: choose('theme', themes),
    motion: choose('motion', motions),
    twoClick: choose('twoClick', [true, false]),
    highlightErrors: choose('highlightErrors', [true, false]),
    showTimer: choose('showTimer', [true, false]),
    sound: choose('sound', [true, false]),
    haptics: choose('haptics', [true, false]),
    confirmLeave: choose('confirmLeave', [true, false]),
  };
}

export const settings = storedValue<Settings>({
  key: 'shikaku.settings',
  version: 1,
  migrations: [],
  parse: parseSettings,
  initial: () => ({ ...defaultSettings }),
});

type Flags = {
  /** The size last played as a custom board, offered again in the Custom popover. */
  customSize: { width: number; height: number } | null;
  /** The difficulty last played, for a random puzzle when there is no game to go back to. */
  difficulty: DifficultyId;
  /** True once How to play has been closed: from then on only the ? button opens it. */
  seenHowToPlay: boolean;
};

const isSide = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= MAX_SIDE;

export const flags = storedValue<Flags>({
  key: 'shikaku.flags',
  version: 1,
  migrations: [],
  // Like settings, each field falls back to its default on its own.
  parse(data) {
    if (typeof data !== 'object' || data === null) return null;
    const { customSize: size, difficulty, seenHowToPlay } = data as Record<string, unknown>;
    const sized = (v: unknown): v is { width: unknown; height: unknown } => typeof v === 'object' && v !== null;
    return {
      customSize: sized(size) && isSide(size.width) && isSide(size.height) ? { width: size.width, height: size.height } : null,
      difficulty: difficulties.some((d) => d.id === difficulty) ? (difficulty as DifficultyId) : 'easy',
      seenHowToPlay: seenHowToPlay === true,
    };
  },
  initial: () => ({ customSize: null, difficulty: 'easy', seenHowToPlay: false }),
});

// Read through `readGame`, which drops a game that is broken or from another generator.
const storedGame = storedValue<unknown>({
  key: 'shikaku.game',
  version: 1,
  migrations: [],
  parse: (data) => data,
  initial: () => null,
});

export const savedGame = {
  read: (): SavedGame | null => readGame(storedGame.read()),
  write: (game: SavedGame) => storedGame.write(storeGame(game)),
};

// Read through `readLog`, which leaves out broken solves one by one.
const storedSolves = storedValue<unknown>({
  key: 'shikaku.solves',
  version: 1,
  migrations: [],
  parse: (data) => data,
  initial: () => [],
});

export const solveLog = {
  read: (): SolveLog => readLog(storedSolves.read()),
  write: (log: SolveLog) => storedSolves.write(storeLog(log)),
};
