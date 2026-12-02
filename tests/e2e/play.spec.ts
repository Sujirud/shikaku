import { cellCentre } from '../../src/board/geometry';
import { puzzleFor } from '../../src/core/identity';
import { appUrl, drawSolution, expect, test, watch, zeroSeeds } from './app';

const { puzzle, solution } = puzzleFor({ kind: 'std', difficulty: 'easy', seed: 'aaaaaa' })!;

test('solves an Easy puzzle with the mouse', async ({ page }) => {
  await zeroSeeds(page);
  await page.addInitScript(() => {
    addEventListener('pointerdown', (e) => ((window as unknown as { lastPointer: number }).lastPointer = e.pointerId), true);
  });
  const seen = watch(page);
  await page.goto(appUrl);

  const box = (await page.getByRole('application', { name: /Puzzle board/ }).boundingBox())!;
  const centre = (x: number, y: number) => {
    const c = cellCentre(x, y, box.width, puzzle.width);
    return [box.x + c.x, box.y + c.y] as const;
  };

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

test('the time counts up to the solving move, and stays so when the game comes back', async ({ page }) => {
  // The release that solves the puzzle holds the page for 1.5 s, so the clock's last regular tick is
  // well over a second before the solving move.
  await page.addInitScript((pieces) => {
    let releases = 0;
    addEventListener(
      'pointerup',
      () => {
        if (++releases !== pieces) return;
        const end = performance.now() + 1500;
        while (performance.now() < end);
      },
      true,
    );
  }, solution.length);
  await page.goto(`${appUrl}?d=easy&s=aaaaaa`);
  await drawSolution(page, { kind: 'std', difficulty: 'easy', seed: 'aaaaaa' });

  const time = (await page.getByRole('dialog', { name: 'Solved!' }).getByRole('definition').first().textContent())!.trim();
  expect(time).not.toBe('0:00');
  await page.reload();
  await expect(page.getByRole('button', { name: `Solved in ${time}. Show the result` })).toBeVisible();
});

test('solves an Easy puzzle with the keyboard alone', async ({ page }) => {
  const seen = watch(page);
  await page.goto(`${appUrl}?d=easy&s=aaaaaa`);
  const board = page.getByRole('application', { name: /Puzzle board/ });
  await board.waitFor();
  for (let i = 0; i < 30 && !(await board.evaluate((b) => b === document.activeElement)); i++) await page.keyboard.press('Tab');
  await expect(board).toBeFocused();
  const status = page.getByRole('status').filter({ hasText: /^Row / });

  let at = { x: 0, y: 0 };
  async function go(x: number, y: number) {
    for (; at.x < x; at.x++) await page.keyboard.press('ArrowRight');
    for (; at.x > x; at.x--) await page.keyboard.press('ArrowLeft');
    for (; at.y < y; at.y++) await page.keyboard.press('ArrowDown');
    for (; at.y > y; at.y--) await page.keyboard.press('ArrowUp');
  }

  for (const [i, r] of solution.entries()) {
    await go(r.x, r.y);
    await page.keyboard.press(i % 2 ? 'Enter' : 'Space');
    await go(r.x + r.w - 1, r.y + r.h - 1);
    await page.keyboard.press(i % 2 ? 'Space' : 'Enter');
    // The last piece solves the puzzle, and the result takes the focus from the board.
    if (i === solution.length - 1) break;
    const covered = `covered by a ${r.w} by ${r.h} piece`;
    await expect(status).toContainText(covered);
    if (i === 0) {
      await page.keyboard.press('ControlOrMeta+z');
      await expect(status).not.toContainText(covered);
      await page.keyboard.press('ControlOrMeta+Shift+z');
      await expect(status).toContainText(covered);
    }
  }

  const result = page.getByRole('dialog', { name: 'Solved!' });
  await expect(result).toBeVisible();
  await expect(result.getByRole('button', { name: 'New Puzzle' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(result).toBeHidden();
  await expect(board).toBeFocused();
  expect(seen.errors).toEqual([]);
});
