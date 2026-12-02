import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { test as base, type Page } from '@playwright/test';
import { cellCentre } from '../../src/board/geometry';
import { type Identity, puzzleFor } from '../../src/core/identity';

export { expect } from '@playwright/test';

export const appUrl = pathToFileURL(resolve('dist/index.html')).href;

/**
 * Pages belong to a returning player, who has closed How to play before, so it does not cover the
 * board; `firstVisit` starts from a browser that has never opened the game. `stored` puts more
 * values in storage, as `{ key: data }`, for each key that holds nothing yet.
 */
export const test = base.extend<{ firstVisit: boolean; stored: Record<string, unknown> }>({
  firstVisit: [false, { option: true }],
  stored: [{}, { option: true }],
  page: async ({ page, firstVisit, stored }, use) => {
    const items = firstVisit ? stored : { 'shikaku.flags': { seenHowToPlay: true }, ...stored };
    // Seeded once the document is parsed, just before the game's module script runs: in Chromium
    // over file://, a document that touches storage at its very start sometimes writes where a
    // reload does not look, and the reloaded game starts from nothing.
    await page.addInitScript((items) => {
      document.addEventListener('readystatechange', () => {
        if (document.readyState !== 'interactive' || location.protocol !== 'file:') return;
        for (const [key, data] of Object.entries(items))
          if (localStorage.getItem(key) === null) localStorage.setItem(key, JSON.stringify({ v: 1, data }));
      });
    }, items);
    await use(page);
  },
});

// Collects page errors and any request that leaves the file itself.
export function watch(page: Page) {
  const errors: string[] = [];
  const requests: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('request', (r) => { if (!/^(file|data|blob):/.test(r.url())) requests.push(r.url()); });
  return { errors, requests };
}

/** Every random seed in the page comes out as `aaaaaa`, so the first puzzle is `std|easy|aaaaaa`. */
export async function zeroSeeds(page: Page) {
  await page.addInitScript(() => {
    crypto.getRandomValues = <T extends ArrayBufferView | null>(array: T) => {
      if (array) new Uint8Array(array.buffer).fill(0);
      return array;
    };
  });
}

/** Draws the solution of the puzzle on the board with the mouse, piece by piece. */
export async function drawSolution(page: Page, identity: Identity) {
  const { puzzle, solution } = puzzleFor(identity)!;
  const box = (await page.getByRole('application', { name: /Puzzle board/ }).boundingBox())!;
  const centre = (x: number, y: number) => {
    const c = cellCentre(x, y, box.width, puzzle.width);
    return [box.x + c.x, box.y + c.y] as const;
  };
  for (const r of solution) {
    await page.mouse.move(...centre(r.x, r.y));
    await page.mouse.down();
    await page.mouse.move(...centre(r.x + r.w - 1, r.y + r.h - 1), { steps: 3 });
    await page.mouse.up();
  }
}
