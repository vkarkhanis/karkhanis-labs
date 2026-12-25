import type { Page } from '@playwright/test';
import { button, expect, expectNoAccessibilityFaults, slider, test } from './fixtures';

const LESSON = '/algorithms/merge-sort';
const marks = (page: Page) => page.getByRole('textbox', { name: 'Marks on the papers' });
const finished = (page: Page) => page.getByRole('region', { name: 'Finished pile' });

const START = /^Each paper starts as its own small pile/;
const COMPARE = 'Compare the first paper in each pile. A has 72 and B has 45.';

test('steps forwards and backwards, starts again, and stops at both ends', async ({ page }) => {
  await page.goto(LESSON);
  await button(page, 'Back').click();
  await expect(page.getByText(START)).toBeVisible();
  await button(page, 'Next').click();
  await expect(page.getByText(COMPARE)).toBeVisible();
  await expect(page.getByText('So far: 1 comparison and 0 moves')).toBeVisible();
  await button(page, 'Next').click();
  await button(page, 'Back').click();
  await expect(page.getByText(COMPARE)).toBeVisible();
  await button(page, 'Start again').click();
  await expect(page.getByText(START)).toBeVisible();

  await slider(page).press('End');
  await expect(finished(page)).toBeVisible();
  await button(page, 'Next').click();
  await expect(finished(page)).toBeVisible();
});

test('plays to the end by itself, then plays again', async ({ page }) => {
  await page.clock.install();
  await page.goto(LESSON);
  await page.getByRole('combobox', { name: 'Speed' }).selectOption('Fast');
  await button(page, 'Play').click();
  await expect(button(page, 'Pause')).toBeVisible();
  const last = Number(await slider(page).getAttribute('max'));
  for (let step = 1; step <= last; step++) {
    await page.clock.runFor(600);
    await expect(slider(page)).toHaveValue(String(step));
  }
  await expect(finished(page)).toBeVisible();
  await button(page, 'Play again').click();
  await expect(slider(page)).toHaveValue('0');
  await expect(button(page, 'Pause')).toBeVisible();
});

test('pauses, and choosing a step also pauses', async ({ page }) => {
  await page.clock.install();
  await page.goto(LESSON);
  await button(page, 'Play').click();
  await page.clock.runFor(1500);
  await button(page, 'Pause').click();
  await page.clock.runFor(10_000);
  await expect(slider(page)).toHaveValue('1');

  await button(page, 'Play').click();
  await slider(page).press('ArrowRight');
  await expect(button(page, 'Play')).toBeVisible();
  await page.clock.runFor(10_000);
  await expect(slider(page)).toHaveValue('2');
});

test("sorts the visitor's own marks", async ({ page }) => {
  await page.goto(LESSON);
  await slider(page).press('End');
  await marks(page).fill('9 3 100');
  await button(page, 'Use these marks').click();
  await expect(slider(page)).toHaveValue('0');
  await slider(page).press('End');
  await expect(finished(page).getByRole('listitem')).toHaveText(
    /Paper B, 3 marks.*Paper A, 9 marks.*Paper C, 100 marks/,
  );
});

test('explains marks it cannot use, and recovers', async ({ page }) => {
  await page.goto(LESSON);
  for (const wrong of ['', '50', '1 2 3 4 5 6 7 8 9', '50, 101', '50, ten']) {
    await marks(page).fill(wrong);
    await button(page, 'Use these marks').click();
    await expect(page.getByRole('alert')).toContainText('These marks cannot be used.');
    await expect(marks(page)).toHaveAttribute('aria-invalid', 'true');
  }
  await marks(page).fill('8, 4');
  await expect(page.getByRole('alert')).toBeEmpty();
  await button(page, 'Use these marks').click();
  await button(page, 'Next').click();
  await expect(page.getByText(/A has 8 and B has 4/)).toBeVisible();
});

test('works with only a keyboard', async ({ page }) => {
  await page.goto(LESSON);
  const tabTo = async (target: ReturnType<typeof button>) => {
    await page.keyboard.press('Tab');
    await expect(target).toBeFocused();
  };
  await marks(page).focus();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.type('8, 4');
  await page.keyboard.press('Enter');
  await tabTo(button(page, 'Use these marks'));
  await tabTo(button(page, 'Start again'));
  await tabTo(button(page, 'Back'));
  await tabTo(button(page, 'Play'));
  await page.keyboard.press('Space');
  await expect(button(page, 'Pause')).toBeFocused();
  await page.keyboard.press('Space');
  await tabTo(button(page, 'Next'));
  await tabTo(slider(page));
  await page.keyboard.press('End');
  await expect(finished(page)).toBeVisible();
  await tabTo(page.getByRole('combobox', { name: 'Speed' }));
});

test('turns movement off for visitors who ask for less', async ({ page }) => {
  const animation = () =>
    page.locator('.paper.placed').evaluate((paper) => getComputedStyle(paper).animationName);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto(LESSON);
  await slider(page).fill('2');
  expect(await animation()).toBe('arrive');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await animation()).toBe('none');
});

test('fits eight papers on a small phone, without moving the buttons', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto(LESSON);
  await marks(page).fill('100 99 98 97 96 95 94 100');
  await button(page, 'Use these marks').click();
  const top = () =>
    button(page, 'Next').evaluate((next) => next.getBoundingClientRect().top + window.scrollY);
  const firstTop = await top();
  const last = Number(await slider(page).getAttribute('max'));
  for (let step = 0; step <= last; step++) {
    await expect(slider(page)).toHaveValue(String(step));
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    const cutOff = await page.locator('.paper strong, .paper strong + span').evaluateAll(
      (parts) =>
        parts.filter((part) => {
          const paper = part.parentElement!.getBoundingClientRect();
          const box = part.getBoundingClientRect();
          return box.left < paper.left || box.right > paper.right;
        }).length,
    );
    expect(cutOff, `step ${step}`).toBe(0);
    expect(await top(), `step ${step}`).toBeCloseTo(firstTop, 0);
    if (step < last) await button(page, 'Next').click();
  }
});

test('has no accessibility faults', async ({ page }) => {
  await page.goto(LESSON);
  await expectNoAccessibilityFaults(page);
  for (const step of ['1', '2']) {
    await slider(page).fill(step);
    await expectNoAccessibilityFaults(page, `step ${step}`);
  }
  await slider(page).press('End');
  await expectNoAccessibilityFaults(page, 'last step');
  await marks(page).fill('no');
  await button(page, 'Use these marks').click();
  await expectNoAccessibilityFaults(page, 'with an error');
});
