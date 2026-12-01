// Values kept between visits. Every one goes through storedValue, which survives broken, newer or
// missing data.
import { MAX_SIDE } from './core/identity';
import { storedValue } from './core/storage';

export type Flags = {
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
