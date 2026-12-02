import { appUrl, expect, test, watch } from './app';

test('opens the puzzle a link names and keeps the address bar on the puzzle being played', async ({ page }) => {
  const seen = watch(page);
  await page.goto(`${appUrl}?w=7&h=5&s=abc&v=1`);
  const board = page.getByRole('application', { name: /Puzzle board/ });
  await expect(board).toHaveAccessibleName('Puzzle board, 7 by 5');

  await page.getByRole('button', { name: 'New Puzzle', exact: true }).click();
  // The address changes in a task after the click; reading it earlier gets the old one.
  await expect(page).not.toHaveURL(/[?&]s=abc(&|$)/);
  const query = new URL(page.url()).searchParams;
  expect([query.get('w'), query.get('h'), query.get('v')]).toEqual(['7', '5', '1']);
  expect(query.get('s')).not.toBe('abc');

  // The address now names the new puzzle, so reloading shows that one again.
  const address = page.url();
  await page.reload();
  expect(page.url()).toBe(address);
  await expect(board).toHaveAccessibleName('Puzzle board, 7 by 5');
  expect(seen.errors).toEqual([]);
});

test('shares a web link to the puzzle even from a copy opened from disk', async ({ page }) => {
  await page.addInitScript(() => {
    // Records the text, then copies for real: Chromium refuses the Clipboard API on file://, so
    // there the copy only succeeds through the game's fallback.
    const copied: string[] = ((window as unknown as { copied: string[] }).copied = []);
    const writeText = navigator.clipboard.writeText.bind(navigator.clipboard);
    navigator.clipboard.writeText = (text: string) => (copied.push(text), writeText(text));
  });
  await page.goto(`${appUrl}?d=medium&s=k3j9x2`);
  await page.getByRole('button', { name: 'Share', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Link copied' })).toHaveCount(1);
  const [copied] = await page.evaluate(() => (window as unknown as { copied: string[] }).copied);
  expect(copied).toMatch(/^https:\/\/[^?]+\?d=medium&s=k3j9x2&v=1$/);
});

test('tells the player when a link comes from another version of the generator', async ({ page }) => {
  await page.goto(`${appUrl}?d=easy&s=abc&v=999`);
  await expect(page.getByRole('status').filter({ hasText: 'another version' })).toHaveCount(1);
  await expect(page.getByRole('application', { name: /Puzzle board/ })).toHaveAccessibleName('Puzzle board, 5 by 5');
});

test("opens today's daily puzzle for a link to a day still to come, and ignores one from before the first", async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 2, 12));
  const board = page.getByRole('application', { name: /Puzzle board/ });
  await page.goto(`${appUrl}?daily=2027-01-15&d=medium&v=1`);
  await expect(page).toHaveURL(/\?daily=2026-12-02&d=medium&v=1$/);
  await expect(board).toHaveAccessibleName('Puzzle board, 8 by 8');

  // Nothing to open: the game in progress, today's daily, comes back.
  await page.goto(`${appUrl}?daily=2026-11-29&d=hard&v=1`);
  await expect(board).toHaveAccessibleName('Puzzle board, 8 by 8');
  await expect(page).toHaveURL(/\?daily=2026-12-02&d=medium&v=1$/);
});
