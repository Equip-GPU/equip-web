import { expect, test, type Page } from '@playwright/test';
import { watchConsole } from '../helpers';

/** Installs a paused fake clock before navigation so the intro timers only move when told to. */
async function freeze(page: Page): Promise<void> {
  const t = new Date('2026-11-30T09:00:00Z');
  await page.clock.install({ time: t });
  await page.clock.pauseAt(new Date(t.getTime() + 60_000));
}

test.describe('intro loader (FR-LND-02)', () => {
  // The clock is installed before navigation so the intro timers are deterministic under load.
  test('plays on load and always terminates without interaction (hard fallback)', async ({ page }) => {
    await freeze(page);
    await page.goto('/');
    await expect(page.locator('html')).toHaveClass(/\bintro\b/);
    await expect(page.locator('#loader')).toBeVisible();
    await page.clock.runFor(5_200 + 1_100 + 100);
    await expect(page.locator('html')).not.toHaveClass(/\bintro\b/);
    await expect(page.locator('#loader')).toHaveCount(0);
  });

  test('can be skipped with the keyboard', async ({ page }) => {
    await freeze(page);
    await page.goto('/');
    await expect(page.locator('#loader')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('html')).toHaveClass(/intro-out/);
    await page.clock.runFor(1_200);
    await expect(page.locator('#loader')).toHaveCount(0);
  });

  test('is skippable from the Skip intro button, which is reachable by keyboard', async ({ page }) => {
    await freeze(page);
    await page.goto('/');
    const skip = page.getByRole('button', { name: 'Skip intro' });
    await expect(skip).toBeVisible();
    await skip.focus();
    await expect(skip).toBeFocused();
    await page.keyboard.press('Enter');
    await page.clock.runFor(1_200);
    await expect(page.locator('#loader')).toHaveCount(0);
  });

  test('does not play with reduced motion, and content is readable underneath', async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto('/');
    await expect(page.locator('html')).not.toHaveClass(/\bintro\b/);
    await expect(page.locator('html')).not.toHaveClass(/\bmotion\b/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Hold AI equity\. Run private\s+AI\./);
    await ctx.close();
  });

  test('does not play on application routes', async ({ page }) => {
    await page.goto('/marketplace');
    await expect(page.locator('html')).not.toHaveClass(/\bintro\b/);
    await expect(page.locator('html')).toHaveClass(/is-app/);
  });
});

test.describe('landing page', () => {
  test.use({ reducedMotion: 'reduce' });

  test('renders all 14 sections in order with one h1 @all', async ({ page }) => {
    const issues = watchConsole(page);
    await page.goto('/');
    const ids = await page.locator('#landing section[id], #landing footer[id]').evaluateAll((els) => els.map((e) => e.id));
    expect(ids).toEqual(['top', 'private', 'workloads', 'value', 'gpi', 'payments', 'compute', 'architecture', 'credit', 'security', 'token', 'faq', 'start', 'footer']);
    await expect(page.locator('h1')).toHaveCount(1);
    expect(issues).toEqual([]);
  });

  test('legacy hash routes redirect to real routes (ADR-13)', async ({ page }) => {
    await page.goto('/#/marketplace');
    await expect(page).toHaveURL(/\/marketplace$/);
    await page.goto('/#/checkout/a100-euw');
    await expect(page).toHaveURL(/\/checkout\/a100-euw$/);
    await page.goto('/#/docs');
    await expect(page).toHaveURL(/\/docs$/);
  });

  test('GPI calculator: defaults, edits, reference GPU and invalid price', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#gpi-wallet')).toHaveText('412');
    await expect(page.locator('#gpi-creditout')).toHaveText('180');
    await expect(page.locator('#gpi-scale')).toHaveText('1 cell = 5 H100-hours');
    await page.locator('#gpi-portfolio').fill('2500');
    await expect(page.locator('#gpi-wallet')).toHaveText('1,000');
    await page.locator('#gpi-ref').selectOption('A100');
    await expect(page.locator('#gpi-price')).toHaveValue('1.35');
    await expect(page.locator('[data-gpi-unit]').first()).toHaveText('A100-hours');
    await page.locator('#gpi-price').fill('0');
    await expect(page.locator('#gpi-price-err')).toHaveText('Enter an hourly price greater than zero.');
    await expect(page.locator('#gpi-wallet')).toHaveText('n/a');
    await expect(page.locator('#gpi-creditout')).toHaveText('n/a');
  });

  test('GPI copy result writes plain text with no link', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/');
    await page.getByRole('button', { name: 'Copy result' }).click();
    await expect(page.locator('.toast')).toContainText('GPI result copied');
    const text = await page.evaluate(() => navigator.clipboard.readText());
    expect(text).toContain('Wallet GPI: 412 H100-hours of purchasing power');
    expect(text).not.toMatch(/https?:\/\//);
  });

  test('payment panels: token switch, rail stepper and vault', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#swap-out')).toContainText('0.4095 ANT → 250.00 USDG');
    await page.locator('#swap-seg button[data-token="NVDA"]').click();
    await expect(page.locator('#swap-ticker')).toHaveText('NVDA');
    await page.getByRole('button', { name: 'More hours' }).click();
    await expect(page.locator('#rail-total')).toHaveText('32.50 USDG');
    await page.locator('#vault-rng').fill('70');
    await expect(page.locator('#vault-state')).toHaveText('At risk');
  });

  test('architecture tabs follow the tablist keyboard pattern', async ({ page }) => {
    await page.goto('/');
    const first = page.getByRole('tab', { name: 'Stock tokens' });
    await first.focus();
    await page.keyboard.press('ArrowRight');
    const usdg = page.getByRole('tab', { name: 'USDG' });
    await expect(usdg).toBeFocused();
    await expect(usdg).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#how-steps-h')).toHaveText('Step by step: USDG');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await expect(page.getByRole('tab', { name: 'Credit' })).toHaveAttribute('aria-selected', 'true');
  });

  test('credit console stress test updates the health factor', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#cr-hf')).toHaveText('3.13');
    await page.locator('#cr-debt').fill('0');
    await expect(page.locator('#cr-hf')).toHaveText('∞');
    await page.locator('#cr-debt').fill('5000');
    await expect(page.locator('#cr-risk-chip')).toHaveText('Liquidatable');
  });

  test('escrow simulator and FAQ accordion', async ({ page }) => {
    await page.goto('/');
    await page.locator('#esc-rng').fill('24');
    await expect(page.locator('#esc-rem')).toContainText('0.00 USDG');
    await expect(page.locator('#esc-rem')).toContainText('order complete, nothing to refund');
    const q = page.getByRole('button', { name: 'Is there a $EQUIP token I can buy?' });
    await q.click();
    await expect(q).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#faq-p12')).toContainText('No. $EQUIP has not launched.');
  });
});

test.describe('motion controls', () => {
  test('pause motion toggles html.paused (WCAG 2.2.2)', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Escape');
    // Phase 4 flake fix: the loader overlay covers the page for ~1.1 s after Escape and the toggle only
    // works after hydration. IntroGate (a client component) removes #loader once the intro has ended,
    // so its removal proves both conditions; no fixed sleep.
    await expect(page.locator('html')).toHaveClass(/\bintro-end\b/);
    await expect(page.locator('#loader')).toHaveCount(0);
    await page.getByRole('button', { name: 'Pause motion' }).click();
    await expect(page.locator('html')).toHaveClass(/\bpaused\b/);
    await page.getByRole('button', { name: 'Play motion' }).click();
    await expect(page.locator('html')).not.toHaveClass(/\bpaused\b/);
  });

  test('scroll assembles the Compute Core (--ex falls as the page scrolls)', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Escape');
    await expect(page.locator('#loader')).toHaveCount(0, { timeout: 4_000 });
    const ex = (): Promise<number> => page.locator('#core-stage').evaluate((el) => parseFloat(getComputedStyle(el).getPropertyValue('--ex')) || 1);
    expect(await ex()).toBeGreaterThan(0.95);
    await page.mouse.wheel(0, 900);
    await expect.poll(ex).toBeLessThan(0.5);
  });
});

test.describe('mobile navigation @mobile', () => {
  test('burger opens the full-screen menu; Escape closes it and returns focus', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'mobile only');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const burger = page.getByRole('button', { name: 'Open menu' });
    await burger.click();
    await expect(page.locator('#mnav')).toHaveClass(/is-open/);
    await expect(page.locator('html')).toHaveClass(/\block\b/);
    await page.keyboard.press('Escape');
    await expect(page.locator('#mnav')).not.toHaveClass(/is-open/);
    await expect(page.getByRole('button', { name: 'Open menu' })).toBeFocused();
  });
});
