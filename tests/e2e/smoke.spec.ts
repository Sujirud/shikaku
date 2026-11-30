import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { test, expect } from '@playwright/test';
import { appUrl, watch } from './app';

test('opens from file:// with no errors and no network requests', async ({ page }) => {
  const seen = watch(page);
  await page.goto(appUrl);
  await expect(page.getByRole('heading', { name: 'Shikaku' })).toBeVisible();
  expect(seen.errors).toEqual([]);
  expect(seen.requests).toEqual([]);
});

// "Save Page As → complete" stores the rendered markup together with the script.
test('a page saved after rendering still shows the game once', async ({ page }, testInfo) => {
  await page.goto(appUrl);
  await expect(page.getByRole('heading', { name: 'Shikaku' })).toBeVisible();
  const saved = testInfo.outputPath('saved.html');
  writeFileSync(saved, await page.content());

  await page.goto(pathToFileURL(saved).href);
  await expect(page.getByRole('heading', { name: 'Shikaku' })).toHaveCount(1);
  await expect(page.getByRole('contentinfo')).toHaveCount(1);
});
