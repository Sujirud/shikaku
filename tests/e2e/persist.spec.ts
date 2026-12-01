import { expect, type Page, test } from '@playwright/test';
import { cellCentre } from '../../src/board/geometry';
import { puzzleFor } from '../../src/core/identity';
import type { Rect } from '../../src/core/puzzle';
import { appUrl, watch } from './app';

// Random seeds come from crypto.getRandomValues; all zeros makes the first puzzle `std|easy|aaaaaa`.
const { puzzle, solution } = puzzleFor({ kind: 'std', difficulty: 'easy', seed: 'aaaaaa' })!;

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    crypto.getRandomValues = <T extends ArrayBufferView | null>(array: T) => {
      if (array) new Uint8Array(array.buffer).fill(0);
      return array;
    };
  });
});

async function draw(page: Page, r: Rect) {
  const box = (await page.getByRole('application', { name: /Puzzle board/ }).boundingBox())!;
  const centre = (x: number, y: number) => {
    const c = cellCentre(x, y, box.width, puzzle.width);
    return [box.x + c.x, box.y + c.y] as const;
  };
  await page.mouse.move(...centre(r.x, r.y));
  await page.mouse.down();
  await page.mouse.move(...centre(r.x + r.w - 1, r.y + r.h - 1), { steps: 3 });
  await page.mouse.up();
}

const seconds = (text: string | null) => text!.split(':').reduce((total, part) => total * 60 + Number(part), 0);

test('a reload brings back the pieces and the time, and so does opening without a link', async ({ page }) => {
  const seen = watch(page);
  await page.goto(appUrl);
  for (const r of solution.slice(0, -1)) await draw(page, r);
  const timer = page.getByRole('timer');
  await expect(timer).not.toHaveText('0:00', { timeout: 5000 });
  const played = seconds(await timer.textContent());

  await page.reload();
  expect(seconds(await timer.textContent())).toBeGreaterThanOrEqual(played);
  await page.goto(appUrl);
  expect(new URL(page.url()).searchParams.get('s')).toBe('aaaaaa');
  // Every piece placed before the reloads is still there: the last one solves it.
  await draw(page, solution.at(-1)!);
  const result = page.getByRole('dialog', { name: 'Solved!' });
  await expect(result).toBeVisible();

  // A solved puzzle comes back solved, without its result covering the board.
  await page.reload();
  await expect(page.getByRole('button', { name: /^Solved in/ })).toBeVisible();
  await expect(result).toBeHidden();
  expect(seen.errors).toEqual([]);
});

test('a link to another puzzle asks before leaving one in progress, and staying keeps its address', async ({ page }) => {
  await page.goto(appUrl);
  await draw(page, solution[0]);
  const board = page.getByRole('application', { name: /Puzzle board/ });
  const question = page.getByRole('dialog', { name: 'Leave this puzzle?' });

  // The same puzzle continues without a question.
  await page.goto(`${appUrl}?d=easy&s=aaaaaa`);
  await expect(board).toBeVisible();
  await expect(question).toBeHidden();

  await page.goto(`${appUrl}?d=medium&s=other`);
  await expect(question).toBeVisible();
  await question.getByRole('button', { name: 'Cancel' }).click();
  await expect(board).toHaveAccessibleName('Puzzle board, 5 by 5');
  expect(new URL(page.url()).search).toBe('?d=easy&s=aaaaaa&v=1');

  await page.goto(`${appUrl}?d=medium&s=other`);
  await question.getByRole('button', { name: 'Leave' }).click();
  await expect(board).toHaveAccessibleName('Puzzle board, 8 by 8');
  expect(new URL(page.url()).search).toBe('?d=medium&s=other&v=1');
});
