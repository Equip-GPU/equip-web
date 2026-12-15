/**
 * Accessibility (NFR-A11Y-01, Phase 1.9): axe-core with WCAG 2.0/2.1/2.2 A and AA rules on every
 * route (gate and connected states for wallet views), plus keyboard checks. Target: zero critical
 * or serious violations. All violations (any impact) are written to the evidence folder.
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { ROUTES, connectDemoWallet } from '../helpers';

test.use({ reducedMotion: 'reduce' });

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
const results: Record<string, Array<{ id: string; impact: string | null | undefined; nodes: number; help: string }>> = {};

async function audit(page: Page, key: string): Promise<void> {
  const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  results[key] = r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, help: v.help }));
  const blocking = r.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
  expect(blocking.map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
}

test.afterAll(() => {
  // Phase 4: written to EVIDENCE_DIR (default test-results/evidence), never over committed Phase 1 evidence by accident.
  const dir = `${process.env.EVIDENCE_DIR ?? 'test-results/evidence'}/a11y`;
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}/axe-${test.info().workerIndex}.json`, JSON.stringify(results, null, 2));
});

for (const path of ROUTES) {
  test(`axe: ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    await audit(page, path);
  });
}

for (const path of ['/dashboard', '/instances', '/history', '/checkout/h100-eun']) {
  test(`axe: ${path} (demo wallet connected)`, async ({ page }) => {
    await page.goto(path);
    await connectDemoWallet(page, '.top');
    await audit(page, `${path} (connected)`);
  });
}

test('axe: open dialogs (wallet connect, instance detail, stop)', async ({ page }) => {
  await page.goto('/instances');
  await page.locator('.top [data-wallet-btn]').click();
  await audit(page, 'wallet dialog');
  await page.locator('#w-juris').check();
  await page.locator('#w-connect').click();
  await page.locator('[data-inst="EQP-D-0003"]').getByRole('button', { name: 'Details' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await audit(page, 'instance detail dialog');
  await page.getByRole('dialog').getByRole('button', { name: 'Stop instance' }).click();
  await audit(page, 'stop dialog');
});

test('axe: 404 page', async ({ page }) => {
  await page.goto('/not-a-page');
  await audit(page, '404');
});

test.describe('keyboard', () => {
  test('skip link is the first tab stop and lands in main content', async ({ page }) => {
    await page.goto('/marketplace');
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to content' });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
  });

  test('landing: every interactive control is reachable and shows a visible focus ring', async ({ page }) => {
    await page.goto('/');
    let missing = 0;
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press('Tab');
      const outline = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        if (!el || el === document.body) return 'none';
        // Numeric inputs draw their focus indicator on the `.inp` wrapper (:focus-within), as in the prototype.
        const target = el.closest('.inp') ?? el;
        const s = getComputedStyle(target);
        return s.outlineStyle === 'none' && s.boxShadow === 'none' ? 'none' : 'ok';
      });
      if (outline === 'none') missing++;
    }
    expect(missing).toBe(0);
  });

  test('marketplace filters are operable with the keyboard', async ({ page }) => {
    await page.goto('/marketplace');
    await page.locator('#mk-types button').first().focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#mk-types button').first()).toHaveAttribute('aria-pressed', 'true');
    await page.locator('#mk-avail').focus();
    await page.keyboard.press('Space');
    await expect(page.locator('#mk-avail')).toBeChecked();
  });

  test('checkout payment method radios support arrow keys', async ({ page }) => {
    await page.goto('/checkout/h100-eun');
    await page.locator('input[name="pm"][value="stocks"]').focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('input[name="pm"][value="usdg"]')).toBeChecked();
  });
});
