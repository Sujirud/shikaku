import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import type { Page } from '@playwright/test';

export const appUrl = pathToFileURL(resolve('dist/index.html')).href;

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
