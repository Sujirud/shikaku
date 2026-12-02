import { appUrl, expect, test, watch } from './app';

test.use({ firstVisit: true });

test('a first visit starts with How to play, and the clock waits until it is closed', async ({ page }) => {
  const seen = watch(page);
  await page.goto(appUrl);
  const help = page.getByRole('dialog', { name: 'How to play' });
  const timer = page.getByRole('timer');
  await expect(help).toBeVisible();
  await page.waitForTimeout(1500);
  await expect(timer).toHaveText('0:00');
  await help.getByRole('button', { name: 'Done' }).click();
  await expect(help).toBeHidden();
  await expect(timer).not.toHaveText('0:00', { timeout: 3000 });

  // Later visits go straight to the board; the ? button opens it any time, and Esc or the close
  // button in its corner closes it.
  await page.reload();
  await expect(page.getByRole('application', { name: /Puzzle board/ })).toBeVisible();
  await expect(help).toBeHidden();
  await page.getByRole('button', { name: 'How to play' }).click();
  await expect(help).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(help).toBeHidden();
  await page.getByRole('button', { name: 'How to play' }).click();
  await help.getByRole('button', { name: 'Close' }).click();
  await expect(help).toBeHidden();
  expect(seen.errors).toEqual([]);
});
