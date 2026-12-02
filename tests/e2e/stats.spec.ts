import { appUrl, drawSolution, expect, test, watch } from './app';

const puzzle = { kind: 'std', difficulty: 'easy', seed: 'aaaaaa' } as const;
const SLOW = 600; // seconds

test('a first solve counts in the stats, a faster one is a new best, and only Reset clears them', async ({ page }) => {
  // An Easy puzzle solved slowly before, so the next one is a new best.
  await page.addInitScript((time) => {
    if (localStorage.getItem('shikaku.solves') === null) {
      localStorage.setItem('shikaku.solves', JSON.stringify({ v: 1, data: [{ query: 'd=easy&s=slow&v=1', time, date: '2026-12-01' }] }));
    }
  }, SLOW * 1000);
  const seen = watch(page);
  await page.goto(`${appUrl}?d=easy&s=aaaaaa`);
  await drawSolution(page, puzzle);

  const result = page.getByRole('dialog', { name: 'Solved!' });
  await expect(result.getByText('New best')).toBeVisible();
  await page.keyboard.press('Escape');
  const pill = page.getByRole('button', { name: /^Solved in/ });
  const time = /Solved in ([0-9:]+)/.exec((await pill.getAttribute('aria-label'))!)![1];
  const [minutes, seconds] = time.split(':').map(Number);
  const average = Math.round((SLOW + minutes * 60 + seconds) / 2);
  const averageText = `${Math.floor(average / 60)}:${String(average % 60).padStart(2, '0')}`;

  const stats = page.getByRole('dialog', { name: 'Stats' });
  const easy = stats.getByRole('row', { name: /^Easy/ }).getByRole('cell');
  await page.getByRole('button', { name: 'Stats' }).click();
  await expect(stats.getByRole('tab', { name: 'Free play', selected: true })).toBeVisible();
  await expect(easy).toHaveText(['2', time, averageText]);
  await page.keyboard.press('Escape');

  // The same puzzle again is not recorded.
  await page.getByRole('button', { name: 'Replay', exact: true }).click();
  await drawSolution(page, puzzle);
  await expect(result.getByText('Already solved — not recorded')).toBeVisible();
  await expect(result.getByText('New best')).toBeHidden();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Stats' }).click();
  await expect(easy.first()).toHaveText('2');

  const question = page.getByRole('dialog', { name: 'Reset stats?' });
  await stats.getByRole('button', { name: 'Reset stats' }).click();
  await question.getByRole('button', { name: 'Cancel' }).click();
  await expect(question).toBeHidden();
  await expect(easy.first()).toHaveText('2');
  await stats.getByRole('button', { name: 'Reset stats' }).click();
  await question.getByRole('button', { name: 'Reset' }).click();
  await expect(easy).toHaveText(['0', '–', '–']);

  // Gone for good, while the finished game stays.
  await page.reload();
  await expect(pill).toBeVisible();
  await page.getByRole('button', { name: 'Stats' }).click();
  await expect(easy).toHaveText(['0', '–', '–']);
  expect(seen.errors).toEqual([]);
});
