import { expect, test } from '@playwright/test';
import { ROUTES, watchConsole } from '../helpers';

test.use({ reducedMotion: 'reduce' });

test.describe('routes', () => {
  for (const path of ROUTES) {
    test(`${path} renders without console errors or hydration warnings @all`, async ({ page }) => {
      const issues = watchConsole(page);
      const failed: string[] = [];
      page.on('requestfailed', (r) => failed.push(r.url()));
      page.on('response', (r) => { if (r.status() >= 400 && !r.url().includes('/checkout/does-not')) failed.push(`${r.status()} ${r.url()}`); });
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      await page.waitForLoadState('networkidle');
      await expect(page.locator('h1')).toHaveCount(1);
      expect(issues).toEqual([]);
      expect(failed).toEqual([]);
    });
  }

  test('custom 404 with status 404, noindex and links back', async ({ page }) => {
    const res = await page.goto('/no-such-page');
    expect(res?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('This page does not exist.');
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute('content', /noindex/);
    await expect(page.getByRole('link', { name: 'Back to site' })).toHaveAttribute('href', '/');
  });

  test('every internal link resolves (no broken links)', async ({ page, request }) => {
    const seen = new Set<string>();
    for (const p of ['/', '/docs', '/marketplace', '/terms']) {
      await page.goto(p);
      const hrefs = await page.locator('a[href^="/"]').evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).getAttribute('href') ?? ''));
      hrefs.forEach((h) => seen.add(h.split('#')[0] || '/'));
    }
    const broken: string[] = [];
    for (const h of seen) {
      const r = await request.get(h);
      if (r.status() !== 200) broken.push(`${r.status()} ${h}`);
    }
    expect(seen.size).toBeGreaterThan(15);
    expect(broken).toEqual([]);
  });
});
