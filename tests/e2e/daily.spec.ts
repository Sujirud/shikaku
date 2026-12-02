import { appUrl, drawSolution, expect, test, watch } from './app';

test.use({ locale: 'en-GB' });

test("today's daily puzzle opens from the calendar, counts toward its streak, and shows as solved", async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 2, 18));
  // Yesterday's Easy daily, solved on its day.
  await page.addInitScript(() => {
    if (localStorage.getItem('shikaku.solves') === null)
      localStorage.setItem('shikaku.solves', JSON.stringify({ v: 1, data: [{ query: 'daily=2026-12-01&d=easy&v=1', time: 90_000, date: '2026-12-01' }] }));
  });
  const seen = watch(page);
  await page.goto(`${appUrl}?d=hard&s=abc`);

  const daily = page.getByRole('dialog', { name: 'Daily puzzles' });
  await page.getByRole('button', { name: 'Daily' }).click();
  await expect(daily.getByRole('gridcell', { selected: true })).toHaveAccessibleName('Wednesday, 2 December 2026, 0 of 4 solved');
  await daily.getByRole('button', { name: 'Easy, 5×5, play, current streak 1' }).click();
  await expect(page).toHaveURL(/\?daily=2026-12-02&d=easy&v=1$/);
  await expect(page.getByRole('button', { name: 'Daily: 2 Dec' })).toBeVisible();

  await drawSolution(page, { kind: 'daily', date: '2026-12-02', difficulty: 'easy' });
  const result = page.getByRole('dialog', { name: 'Solved!' });
  await expect(result.getByRole('definition').filter({ hasText: 'Daily · Easy · 2 Dec' })).toBeVisible();
  await expect(result.getByText('Streak').locator('+ dd')).toHaveText('2');
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: 'Daily: 2 Dec' }).click();
  await expect(daily.getByRole('gridcell', { selected: true })).toHaveAccessibleName('Wednesday, 2 December 2026, 1 of 4 solved');
  await expect(daily.getByRole('button', { name: /^Easy, 5×5, solved in [0-9:]+, current streak 2$/ })).toBeVisible();
  expect(seen.errors).toEqual([]);
});
