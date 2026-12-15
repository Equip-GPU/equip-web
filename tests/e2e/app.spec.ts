import { expect, test } from '@playwright/test';
import { connectDemoWallet, navTo, watchConsole } from '../helpers';

test.use({ reducedMotion: 'reduce' });

test.describe('marketplace (FR-MKT-01, FR-MKT-02, FR-MKT-05, FR-MKT-06)', () => {
  test('filters, sorts and keeps state in the URL @all', async ({ page }) => {
    const issues = watchConsole(page);
    await page.goto('/marketplace');
    await expect(page.locator('#mk-count')).toHaveText('9 of 9 listings · demo data');
    await expect(page.locator('#mk-list .sku').first()).toHaveAttribute('data-sku', '4090-euc');
    await page.locator('#mk-types button[data-type="B200"]').click();
    await expect(page).toHaveURL(/gpu=B200/);
    await expect(page.locator('#mk-count')).toHaveText('2 of 9 listings · demo data');
    await page.locator('label.tog').click();
    await expect(page).toHaveURL(/avail=1/);
    await expect(page.locator('#mk-list .sku')).toHaveCount(1);
    await page.locator('#mk-sort').selectOption('price-desc');
    await expect(page).toHaveURL(/sort=price-desc/);
    await page.reload();
    await expect(page.locator('#mk-avail')).toBeChecked();
    await expect(page.locator('#mk-types button[data-type="B200"]')).toHaveAttribute('aria-pressed', 'true');
    expect(issues).toEqual([]);
  });

  test('shows the empty state and resets', async ({ page }) => {
    await page.goto('/marketplace?gpu=B200&region=EU-West');
    await expect(page.locator('#mk-empty')).toBeVisible();
    await expect(page.locator('#mk-empty h2')).toHaveText('No listings match these filters.');
    await page.locator('#mk-empty').getByRole('button', { name: 'Reset filters' }).click();
    await expect(page).toHaveURL(/\/marketplace$/);
    await expect(page.locator('#mk-list .sku')).toHaveCount(9);
  });

  test('sold-out listings show a disabled waitlist button; others link to checkout', async ({ page }) => {
    await page.goto('/marketplace');
    await expect(page.locator('[data-sku="b200-mec"] button')).toBeDisabled();
    await page.locator('[data-sku="h100-eun"] a').click();
    await expect(page).toHaveURL(/\/checkout\/h100-eun$/);
    await expect(page.locator('#view-title')).toHaveText('Configure & pay');
    await expect(page.locator('#view-title')).toBeFocused();
  });
});

test.describe('checkout (FR-CHK-01 to FR-CHK-06)', () => {
  test('payment method panels keep stock payment and credit distinct', async ({ page }) => {
    await page.goto('/checkout/h100-eun');
    await expect(page.locator('#co-total')).toHaveText('60.00 USDG');
    await expect(page.locator('#co-method')).toContainText('Your tokens are sold.');
    await page.locator('input[name="pm"][value="usdg"]').check();
    await expect(page.locator('#co-method')).toContainText('Direct payment.');
    await page.locator('input[name="pm"][value="credit"]').check();
    await expect(page.locator('#co-method')).toContainText('This is a loan.');
    await expect(page.locator('#co-sum')).toContainText('You borrow');
  });

  test('validates custom hours and blocks the order', async ({ page }) => {
    await page.goto('/checkout/h100-eun');
    await page.locator('#co-hours').fill('1.5');
    await expect(page.locator('#co-hours-err')).toHaveText('Use whole hours. Escrow releases per hour.');
    await expect(page.locator('#co-hours')).toHaveAttribute('aria-invalid', 'true');
    await page.locator('#co-hours').fill('721');
    await expect(page.locator('#co-hours-err')).toHaveText('Maximum rental in this prototype is 720 hours (30 days).');
    await page.getByRole('button', { name: '7 d' }).click();
    await expect(page.locator('#co-hours-err')).toHaveText('');
    await expect(page.locator('#co-total')).toHaveText('420.00 USDG');
  });

  test('limits GPU count to min(8, available)', async ({ page }) => {
    await page.goto('/checkout/b200-eun');
    const more = page.getByRole('button', { name: 'More GPUs' });
    await more.click();
    await expect(page.locator('#co-gpus')).toHaveText('2');
    await expect(more).toBeDisabled();
  });

  test('unknown listings return 404; sold-out listings return to the marketplace', async ({ page }) => {
    const r = await page.goto('/checkout/does-not-exist');
    expect(r?.status()).toBe(404);
    await page.goto('/checkout/b200-mec');
    await expect(page).toHaveURL(/\/marketplace$/);
  });

  test('blocks an order that exceeds the demo wallet', async ({ page }) => {
    await page.goto('/checkout/h100-eun');
    await connectDemoWallet(page, '.top');
    await page.locator('input[name="pm"][value="usdg"]').check();
    for (let i = 0; i < 7; i++) await page.getByRole('button', { name: 'More GPUs' }).click();
    await page.getByRole('button', { name: '7 d' }).click();
    await expect(page.locator('#co-why')).toHaveText('Not enough USDG in the demo wallet for this order.');
    await expect(page.getByRole('button', { name: /Simulate order/ })).toBeDisabled();
  });
});

test.describe('simulated order lifecycle (UF-08 to UF-20, demo)', () => {
  test('order, provisioning, dashboard, stop with refund to credit, history @all', async ({ page }) => {
    const issues = watchConsole(page);
    await page.goto('/checkout/a100-euw');
    await expect(page.getByRole('button', { name: /Connect demo wallet/ })).toBeVisible();
    await connectDemoWallet(page, '.top');
    await expect(page.locator('.top [data-wallet-btn]')).toHaveText('0xD3M0…4663');
    await page.locator('input[name="pm"][value="credit"]').check();
    await page.getByRole('button', { name: /Simulate order/ }).click();
    const done = page.getByRole('dialog', { name: 'Simulated order created.' });
    await expect(done).toBeVisible({ timeout: 10_000 });
    await expect(done).toContainText('EQP-D-0004');
    await expect(done.locator('.chip')).toHaveText('Provisioning');
    await done.getByRole('link', { name: 'View instance' }).click();
    await expect(page).toHaveURL(/\/instances$/);
    const row = page.locator('[data-inst="EQP-D-0004"]');
    await expect(row).toContainText('Active', { timeout: 10_000 });
    await expect(page.locator('#nav-inst')).toHaveText('3');

    await navTo(page, 'dashboard');
    await expect(page.locator('#dh-2')).toBeVisible();
    await expect(page.locator('.dgpi')).toContainText('Your credit GPI');
    await expect(page.locator('section[aria-labelledby="dh-3"]')).toContainText('EQP-D-0004');

    await navTo(page, 'instances');
    await page.locator('[data-inst="EQP-D-0004"]').getByRole('button', { name: 'Stop' }).click();
    const stop = page.getByRole('dialog', { name: /Stop this A100/ });
    await expect(stop).toContainText('Send the refund to');
    await stop.getByLabel(/Repay credit/).check();
    await stop.getByRole('button', { name: 'Stop and refund' }).click();
    await expect(page.locator('.toast').last()).toContainText('Simulated refund');
    await expect(page.locator('[data-inst="EQP-D-0004"]')).toContainText('Stopped · refunded');

    await navTo(page, 'history');
    await page.locator('#hist-seg button[data-t="refund"]').click();
    await expect(page.locator('.tbl tbody tr')).toHaveCount(1);
    await expect(page.locator('.tbl tbody')).toContainText('applied to credit');
    await expect(page.locator('.tbl tbody')).not.toContainText(/0x[0-9a-f]{64}/i);
    expect(issues).toEqual([]);
  });

  test('instance detail dialog is addressable and credentials are clearly not real', async ({ page }) => {
    await page.goto('/instances?order=EQP-D-0003');
    await connectDemoWallet(page, '.top');
    const d = page.getByRole('dialog', { name: /1× H100 80 GB/ });
    await expect(d).toBeVisible();
    await expect(d.locator('.cred')).toContainText('.demo.invalid');
    await expect(d.locator('.cred')).toContainText('Not available in this prototype.');
    await page.keyboard.press('Escape');
    await expect(page).toHaveURL(/\/instances$/);
  });

  test('history sorts by date and amount with aria-sort', async ({ page }) => {
    await page.goto('/history');
    await expect(page.locator('#hist-wrap')).toContainText('Connect the demo wallet to see your transaction history.');
    await connectDemoWallet(page, '.top');
    const date = page.locator('th').filter({ hasText: 'Date' });
    const amount = page.locator('th').filter({ hasText: 'Amount' });
    await expect(date).toHaveAttribute('aria-sort', 'descending');
    await amount.getByRole('button').click();
    await expect(amount).toHaveAttribute('aria-sort', 'descending');
    await expect(date).toHaveAttribute('aria-sort', 'none');
    await amount.getByRole('button').click();
    await expect(amount).toHaveAttribute('aria-sort', 'ascending');
  });

  test('wallet disconnect returns gated views to their gate', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page.locator('#dash-gate')).toBeVisible();
    await connectDemoWallet(page, '.top');
    await expect(page.locator('.dgpi')).toBeVisible();
    await page.locator('.top [data-wallet-btn]').click();
    await page.getByRole('button', { name: 'Disconnect' }).click();
    await expect(page.locator('#dash-gate')).toBeVisible();
  });
});

test.describe('app shell', () => {
  test('sidebar drawer on small screens, Escape closes it @mobile', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'mobile only');
    await page.goto('/marketplace');
    const burger = page.getByRole('button', { name: 'Open navigation' });
    await burger.click();
    await expect(page.locator('#side')).toHaveClass(/is-open/);
    await page.keyboard.press('Escape');
    await expect(page.locator('#side')).not.toHaveClass(/is-open/);
    await expect(burger).toBeFocused();
  });

  test('demo state survives client-side navigation from the landing page', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Escape');
    await connectDemoWallet(page, '.nav');
    await page.getByRole('link', { name: /Launch app/ }).first().click();
    await expect(page).toHaveURL(/\/marketplace$/);
    await expect(page.locator('.top [data-wallet-btn]')).toHaveText('0xD3M0…4663');
  });
});
