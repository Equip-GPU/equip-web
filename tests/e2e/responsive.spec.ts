/**
 * Responsive checks (Phase 1.9) at the representative widths. No horizontal overflow on any key
 * route, navigation switches at the prototype breakpoints, tables fall back to card rows.
 */
import { expect, test } from '@playwright/test';
import { connectDemoWallet } from '../helpers';

const WIDTHS = [360, 390, 768, 1024, 1280, 1440, 1920];
const PATHS = ['/', '/marketplace', '/checkout/h100-eun', '/dashboard', '/instances', '/history', '/docs', '/terms', '/restricted'];

test.use({ reducedMotion: 'reduce' });

for (const w of WIDTHS) {
  test(`no horizontal overflow at ${w}px`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: 900 });
    const overflow: string[] = [];
    for (const p of PATHS) {
      await page.goto(p);
      const sw = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (sw > 0) overflow.push(`${p}: +${sw}px`);
    }
    expect(overflow).toEqual([]);
  });
}

test('landing navigation switches from burger to links at 1240px', async ({ page }) => {
  await page.setViewportSize({ width: 1239, height: 900 });
  await page.goto('/');
  await expect(page.locator('.nav__burger')).toBeVisible();
  await expect(page.locator('.nav__links')).toBeHidden();
  await page.setViewportSize({ width: 1240, height: 900 });
  await expect(page.locator('.nav__burger')).toBeHidden();
  await expect(page.locator('.nav__links')).toBeVisible();
});

test('app sidebar is persistent from 1024px and a drawer below', async ({ page }) => {
  await page.setViewportSize({ width: 1023, height: 800 });
  await page.goto('/marketplace');
  await expect(page.locator('.top__burger')).toBeVisible();
  await page.setViewportSize({ width: 1024, height: 800 });
  await expect(page.locator('.top__burger')).toBeHidden();
  await expect(page.locator('#side')).toBeVisible();
});

test('history table becomes labelled card rows below 760px', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/history');
  await connectDemoWallet(page, '.top');
  const cell = page.locator('.tbl tbody td[data-l="Amount"]').first();
  const before = await cell.evaluate((el) => getComputedStyle(el, '::before').content);
  expect(before).toContain('Amount');
});

test('dialogs become bottom sheets below 640px', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/marketplace');
  await page.locator('.top [data-wallet-btn]').click();
  const box = await page.locator('#modal-box').boundingBox();
  expect(box).not.toBeNull();
  expect(Math.round((box?.y ?? 0) + (box?.height ?? 0))).toBeGreaterThanOrEqual(843);
});
