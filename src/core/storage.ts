// The one place that touches localStorage. Each key holds `{ "v": <schema version>, "data": … }`.
//
// Storage can fail in every way, and the game must still run: access may throw (blocked storage,
// some private modes), writes may throw (quota), the JSON may be broken or hand-edited, and a copy
// of the game saved from an older release may meet data written by a newer one. That last case
// matters on file://, where Chromium shares one store between every local file. So:
// - unreadable or invalid data counts as absent, and the next write replaces it;
// - data from a newer schema is left untouched: this copy keeps its own changes in memory only;
// - when storage is unavailable, everything still works for the current visit.

type Backend = Pick<Storage, 'getItem' | 'setItem'>;

export type StoredValueSpec<T> = {
  key: string;
  version: number;
  /** Upgrades older data one version at a time: `migrations[0]` turns version 1 data into version 2 data. */
  migrations: ((data: unknown) => unknown)[];
  /** The value in data of the current version, or null when the data is not usable. */
  parse: (data: unknown) => T | null;
  /** The value when nothing usable is stored. */
  initial: () => T;
};

type StoredValue<T> = { read(): T; write(value: T): void };

export function storedValue<T>(spec: StoredValueSpec<T>, backend: () => Backend = () => localStorage): StoredValue<T> {
  let loaded = false;
  let value: T;
  let writable = true;

  const load = () => {
    loaded = true;
    value = spec.initial();
    let text: string | null;
    try {
      text = backend().getItem(spec.key);
    } catch {
      return;
    }
    if (text === null) return;
    try {
      const stored: unknown = JSON.parse(text);
      if (typeof stored !== 'object' || stored === null || !('v' in stored) || !('data' in stored)) return;
      const { v } = stored;
      let { data } = stored;
      if (typeof v !== 'number' || !Number.isInteger(v) || v < 1) return;
      if (v > spec.version) {
        writable = false;
        return;
      }
      for (let from = v; from < spec.version; from++) data = spec.migrations[from - 1](data);
      value = spec.parse(data) ?? value;
    } catch {
      // Broken JSON, or a migration that met data it does not understand: start over.
    }
  };

  return {
    read() {
      if (!loaded) load();
      return value;
    },
    write(next) {
      if (!loaded) load();
      value = next;
      if (!writable) return;
      try {
        backend().setItem(spec.key, JSON.stringify({ v: spec.version, data: next }));
      } catch {
        // Kept in memory for this visit.
      }
    },
  };
}
