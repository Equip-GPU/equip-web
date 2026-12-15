/** Shared helpers for browser tests. */
import { expect, type Page } from '@playwright/test';

/** Collects console errors, page errors and React hydration warnings. */
export function watchConsole(page: Page): string[] {
  const issues: string[] = [];
  page.on('console', (m) => {
    const t = m.text();
    if (m.type() === 'error' || /hydrat/i.test(t)) issues.push(`${m.type()}: ${t}`);
  });
  page.on('pageerror', (e) => issues.push(`pageerror: ${e.message}`));
  return issues;
}

/** Connects the simulated wallet through the demo dialog (jurisdiction statement first). */
export async function connectDemoWallet(page: Page, scope = 'body'): Promise<void> {
  await page.locator(`${scope} [data-wallet-btn]`).first().click();
  const dialog = page.getByRole('dialog', { name: 'Connect a simulated wallet' });
  await expect(dialog).toBeVisible();
  await expect(page.locator('#w-connect')).toBeDisabled();
  await page.locator('#w-juris').check();
  await page.locator('#w-connect').click();
  await expect(dialog).toBeHidden();
}

/** Opens an app view from the sidebar, through the drawer on small screens. */
export async function navTo(page: Page, key: 'marketplace' | 'instances' | 'dashboard' | 'history' | 'docs'): Promise<void> {
  const burger = page.locator('.top__burger');
  if (await burger.isVisible()) await burger.click();
  await page.locator(`[data-nav="${key}"]`).click();
  await expect(page.locator(`[data-nav="${key}"]`)).toHaveAttribute('aria-current', 'page');
}

export const ROUTES = [
  '/', '/marketplace', '/checkout/h100-eun', '/dashboard', '/instances', '/history',
  '/docs', '/docs/overview', '/docs/payments', '/docs/gpi', '/docs/escrow', '/docs/fees', '/docs/risks',
  '/docs/jurisdictions', '/docs/roadmap', '/docs/glossary', '/terms', '/privacy', '/risk-disclosure', '/restricted',
] as const;
