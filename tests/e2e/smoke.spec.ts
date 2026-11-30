import { test, expect } from '@playwright/test';
import { appUrl, watch } from './app';

test('opens from file:// with no errors and no network requests', async ({ page }) => {
  const seen = watch(page);
  await page.goto(appUrl);
  await expect(page.getByRole('heading', { name: 'Shikaku' })).toBeVisible();
  expect(seen.errors).toEqual([]);
  expect(seen.requests).toEqual([]);
});
