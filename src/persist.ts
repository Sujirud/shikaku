// Values kept between visits. Every one goes through storedValue, which survives broken, newer or
// missing data.
import { MAX_SIDE } from './core/identity';
import { storedValue } from './core/storage';

/** The player's choices in Settings. A field missing from stored data takes its default. */
export type Settings = {
  /** Tap two corners to draw instead of dragging. */
  twoClick: boolean;
};

const defaultSettings: Settings = { twoClick: false };

export const settings = storedValue<Settings>({
  key: 'shikaku.settings',
  version: 1,
  migrations: [],
  parse(data) {
    if (typeof data !== 'object' || data === null) return null;
    const { twoClick } = data as Partial<Settings>;
    return { twoClick: typeof twoClick === 'boolean' ? twoClick : defaultSettings.twoClick };
  },
  initial: () => ({ ...defaultSettings }),
});

type Flags = {
  /** The size last played as a custom board, offered again in the Custom popover. */
  customSize: { width: number; height: number } | null;
};

const isSide = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= MAX_SIDE;

export const flags = storedValue<Flags>({
  key: 'shikaku.flags',
  version: 1,
  migrations: [],
  parse(data) {
    const size = (data as Partial<Flags> | null)?.customSize;
    if (size === null || size === undefined) return { customSize: null };
    return isSide(size.width) && isSide(size.height) ? { customSize: { width: size.width, height: size.height } } : null;
  },
  initial: () => ({ customSize: null }),
});
