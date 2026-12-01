import { expect, test } from '@playwright/test';
import { GAP, PADDING } from '../../src/board/geometry';
import { puzzleFor } from '../../src/core/identity';
import { appUrl, watch } from './app';

// Random seeds come from crypto.getRandomValues; all zeros makes the first puzzle `std|easy|aaaaaa`.
const { puzzle, solution } = puzzleFor({ kind: 'std', difficulty: 'easy', seed: 'aaaaaa' })!;

test('solves an Easy puzzle with the mouse', async ({ page }) => {
  await page.addInitScript(() => {
    crypto.getRandomValues = <T extends ArrayBufferView | null>(array: T) => {
      if (array) new Uint8Array(array.buffer).fill(0);
      return array;
    };
    addEventListener('pointerdown', (e) => ((window as unknown as { lastPointer: number }).lastPointer = e.pointerId), true);
  });
  const seen = watch(page);
  await page.goto(appUrl);

  const box = (await page.getByRole('group', { name: /Puzzle board/ }).boundingBox())!;
  const span = puzzle.width * (1 + GAP) - GAP + 2 * PADDING;
  const cell = box.width / span;
  const centre = (x: number, y: number) =>
    [box.x + (PADDING + x * (1 + GAP) + 0.5) * cell, box.y + (PADDING + y * (1 + GAP) + 0.5) * cell] as const;

  let chromeTrackpadOrder = true;
  for (const r of solution) {
    await page.mouse.move(...centre(r.x, r.y));
    await page.mouse.down();
    await page.mouse.move(...centre(r.x + r.w - 1, r.y + r.h - 1), { steps: 3 });
    if (chromeTrackpadOrder && r.w * r.h > 1) {
      // Chrome on macOS can drop pointer capture before the release of a trackpad click.
      await page.getByRole('main').evaluate((main) => main.releasePointerCapture((window as unknown as { lastPointer: number }).lastPointer));
      chromeTrackpadOrder = false;
    }
    await page.mouse.up();
  }

  const result = page.getByRole('dialog', { name: 'Solved!' });
  await expect(result).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(result).toBeHidden();
  await page.getByRole('button', { name: /^Solved in/ }).click();
  await expect(result).toBeVisible();
  expect(seen.errors).toEqual([]);
});
