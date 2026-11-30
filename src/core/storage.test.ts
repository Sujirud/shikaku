import { describe, expect, it } from 'vitest';
import { storedValue, type StoredValueSpec } from './storage';

type Settings = { sound: boolean; volume: number };

// Version 3 settings; version 1 stored only `sound`, version 2 added `volume` as a percentage.
const spec: StoredValueSpec<Settings> = {
  key: 'test.settings',
  version: 3,
  migrations: [
    (d) => ({ ...(d as object), volume: 80 }),
    (d) => ({ ...(d as object), volume: (d as { volume: number }).volume / 100 }),
  ],
  parse: (d) => {
    const s = d as Partial<Settings>;
    return typeof s?.sound === 'boolean' && typeof s.volume === 'number' ? { sound: s.sound, volume: s.volume } : null;
  },
  initial: () => ({ sound: true, volume: 1 }),
};

function memoryBackend(entries: Record<string, string> = {}) {
  const items = new Map(Object.entries(entries));
  return {
    items,
    getItem: (k: string) => items.get(k) ?? null,
    setItem: (k: string, v: string) => void items.set(k, v),
  };
}

const failing = () => {
  throw new Error('storage blocked');
};

describe('storedValue', () => {
  it('starts from the initial value and keeps what is written, with its schema version', () => {
    const backend = memoryBackend();
    expect(storedValue(spec, () => backend).read()).toEqual({ sound: true, volume: 1 });
    storedValue(spec, () => backend).write({ sound: false, volume: 0.5 });
    expect(JSON.parse(backend.items.get('test.settings')!)).toEqual({ v: 3, data: { sound: false, volume: 0.5 } });
    expect(storedValue(spec, () => backend).read()).toEqual({ sound: false, volume: 0.5 });
  });

  it('upgrades data written by older versions', () => {
    const backend = memoryBackend({ 'test.settings': '{"v":1,"data":{"sound":false}}' });
    expect(storedValue(spec, () => backend).read()).toEqual({ sound: false, volume: 0.8 });
  });

  it.each([
    ['broken JSON', '{"v":3,"data":{"sound":'],
    ['data of the wrong shape', '{"v":3,"data":{"sound":"yes"}}'],
    ['no version', '{"data":{"sound":false,"volume":1}}'],
    ['a version that is not a whole number', '{"v":"3","data":{"sound":false,"volume":1}}'],
    ['old data a migration cannot read', '{"v":2,"data":null}'],
  ])('replaces %s on the next write', (_, text) => {
    const backend = memoryBackend({ 'test.settings': text });
    const value = storedValue(spec, () => backend);
    expect(value.read()).toEqual(spec.initial());
    value.write({ sound: false, volume: 0 });
    expect(JSON.parse(backend.items.get('test.settings')!).data).toEqual({ sound: false, volume: 0 });
  });

  it('leaves data from a newer version untouched and works in memory', () => {
    const newer = '{"v":4,"data":{"sound":false,"volume":1,"theme":"dark"}}';
    const backend = memoryBackend({ 'test.settings': newer });
    const value = storedValue(spec, () => backend);
    expect(value.read()).toEqual(spec.initial());
    value.write({ sound: false, volume: 0.2 });
    expect(value.read()).toEqual({ sound: false, volume: 0.2 });
    expect(backend.items.get('test.settings')).toBe(newer);
  });

  it('works in memory when storage cannot be reached or refuses writes', () => {
    const blocked = storedValue(spec, failing);
    expect(blocked.read()).toEqual(spec.initial());
    blocked.write({ sound: false, volume: 0.3 });
    expect(blocked.read()).toEqual({ sound: false, volume: 0.3 });

    const full = storedValue(spec, () => ({ ...memoryBackend(), setItem: failing }));
    full.write({ sound: false, volume: 0.4 });
    expect(full.read()).toEqual({ sound: false, volume: 0.4 });
  });
});
