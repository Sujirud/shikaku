import { test, expect } from '@playwright/test';
import { build, type Rolldown } from 'vite';
import * as core from '../../src/core/identity';
import { sampleIdentities } from '../../src/core/sampleIdentities';

type Core = typeof core;

// The generator ships inside the page, so each browser engine must build exactly the puzzles Node
// builds. The same Vite pipeline that builds the app bundles the generator into a plain script
// that the test runs in every engine.
let bundle = '';
test.beforeAll(async () => {
  const output = (await build({
    configFile: false,
    logLevel: 'silent',
    build: { write: false, target: 'es2022', lib: { entry: 'src/core/identity.ts', name: 'shikakuCore', formats: ['iife'] } },
  })) as Rolldown.RolldownOutput[];
  bundle = output[0].output[0].code;
});

test('every engine builds the same puzzles as Node', async ({ page }) => {
  await page.addScriptTag({ content: bundle });
  const inBrowser = await page.evaluate(
    (ids) => ids.map((id) => (globalThis as unknown as { shikakuCore: Core }).shikakuCore.puzzleFor(id)),
    sampleIdentities,
  );
  expect(inBrowser).toEqual(sampleIdentities.map((id) => core.puzzleFor(id)));
});
