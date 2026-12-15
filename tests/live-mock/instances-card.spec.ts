/**
 * Live instances card and app-module copy on a LIVE 4663 build with every external dependency mocked in the browser
 * (same setup as credit-panel.spec.ts: Playwright routes for the EQUIP API and the RPC, an injected EIP-1193 stub that
 * signs nothing real). Checks the order card layout found on the first mainnet order (2026-12-09): status values stay
 * on one line, the access note gets its own row and never overlaps the status column, and no audit wording appears in
 * the app module. Also no console errors, no horizontal overflow at 1440 and 390 px, axe without critical or serious
 * violations. Screenshots: docs/evidence/phase-4/instances-ui/.
 *
 * Opt-in (E2E_LIVE_MOCK=1) against a web build made with NEXT_PUBLIC_DATA_MODE=live, NEXT_PUBLIC_CHAIN_ID=4663,
 * NEXT_PUBLIC_API_URL=https://api.equip-e2e.invalid and NEXT_PUBLIC_RPC_URL=https://rpc.equip-e2e.invalid.
 */
import { mkdirSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type Route } from '@playwright/test';
import { watchConsole } from '../helpers';

const API = 'https://api.equip-e2e.invalid';
const RPC = 'https://rpc.equip-e2e.invalid';
const OUT = 'docs/evidence/phase-4/instances-ui';
const USER = '0x14dc79964da2c08b23698b3d3cc7ca32193d9955';
const ORDER = 'ffe7adc6-1111-4222-8333-944455556666';
const SKU = '7f1d2c3b-1111-4222-8333-944455556666';
const now = () => new Date().toISOString();
const later = (s: number) => new Date(Date.now() + s * 1000).toISOString();

function rpc(method: string): unknown {
  switch (method) {
    case 'eth_chainId': return '0x1237';
    case 'net_version': return '4663';
    case 'eth_blockNumber': return '0x7d0';
    case 'eth_accounts': case 'eth_requestAccounts': return [USER];
    case 'wallet_switchEthereumChain': case 'wallet_addEthereumChain': return null;
    case 'wallet_requestPermissions': case 'wallet_getPermissions': return [{ parentCapability: 'eth_accounts' }];
    case 'personal_sign': return `0x${'11'.repeat(65)}`;
    case 'eth_call': return '0x';
    case 'eth_getBlockByNumber': return { number: '0x7d0', baseFeePerGas: '0x1', timestamp: '0x6000000', hash: `0x${'b'.repeat(64)}` };
    default: throw new Error(`unmocked RPC ${method}`);
  }
}

const CORS = { 'access-control-allow-origin': 'http://localhost:3200', 'access-control-allow-credentials': 'true', 'access-control-allow-headers': 'content-type, x-csrf-token, idempotency-key, accept', 'access-control-allow-methods': 'GET, POST, PUT, DELETE' };
const json = (route: Route, body: unknown, status = 200) => route.fulfill({ status, contentType: 'application/json', headers: CORS, body: JSON.stringify(body) });
const problem = (route: Route, status: number, code: string) => route.fulfill({ status, contentType: 'application/problem+json', headers: CORS, body: JSON.stringify({ type: 'about:blank', title: code, status, code }) });

const listing = () => ({
  skuId: SKU, onchainSkuId: `0x${'ab'.repeat(32)}`, provider: { slug: 'runpod', displayName: 'RunPod (Secure Cloud)', supplyModel: 'reseller', mode: 'live' },
  gpuModel: 'RTX 2000 Ada', vramGb: 16, vcpu: 16, ramGb: 15, storage: '20 GB container disk', software: 'Ubuntu 22.04 · Python 3.11 · PyTorch 2.4 · CUDA 12.4',
  network: 'RunPod Secure Cloud', regionCode: 'Secure Cloud', pricePerUnitHour: '300000', usdgDecimals: 6, maxUnitsPerOrder: 1,
  availability: { units: 0, total: 1, reserved: 1, observedAt: now(), source: 'provider_api', state: 'observed' }, dataSource: 'live',
});

async function mockApi(page: Page, running = false): Promise<void> {
  let signedIn = false;
  const session = () => ({ address: USER, chainId: 4663, expiresAt: later(3600), csrfToken: 'csrf-test', adminRole: null, attested: true });
  await page.route(`${RPC}/**`, async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { ...CORS, 'access-control-allow-origin': '*' } });
    const req = route.request().postDataJSON() as { id: number; method: string } | Array<{ id: number; method: string }>;
    const one = (r: { id: number; method: string }) => ({ jsonrpc: '2.0', id: r.id, result: rpc(r.method) });
    await json(route, Array.isArray(req) ? req.map(one) : one(req));
  });
  await page.route(`${API}/**`, async (route) => {
    const p = new URL(route.request().url()).pathname;
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    if (p === '/v1/auth/session') return signedIn ? json(route, session()) : problem(route, 401, 'UNAUTHENTICATED');
    if (p === '/v1/auth/nonce') return json(route, { nonce: 'abcdefgh12345678', issuedAt: now(), expiresAt: later(300), domain: 'localhost:3200', uri: 'http://localhost:3200', statement: 'Sign in to EQUIP.', chainId: 4663, version: '1' });
    if (p === '/v1/auth/verify') { signedIn = true; return json(route, session()); }
    if (p === '/v1/eligibility') return json(route, { allowed: true, countryCode: 'ID', reason: 'allowed' });
    if (p === '/v1/orders') {
      return json(route, { items: [{
        orderId: ORDER, chainId: 4663, onchainOrderId: '1', status: running ? 'Active' : 'Pending', aggregateStatus: running ? 'Active' : 'Provisioning', skuId: SKU, units: 1, hours: 3,
        amount: '900000', pricePerUnitHour: '300000', feeBps: 800, createdAt: now(), startedAt: running ? new Date(Date.now() - 41 * 60_000).toISOString() : null, endedAt: null,
        releasedTotal: '0', refundedTotal: '0', finality: 'soft', gpuModel: 'RTX 2000 Ada', regionCode: 'Secure Cloud',
      }], nextCursor: null });
    }
    if (p === '/v1/instances') {
      return json(route, { items: [{ orderId: ORDER, status: running ? 'Running' : 'Booting', region: null, runningAt: running ? now() : null, terminatedAt: null, lastHealthyAt: null, consecutiveFailures: 0, providerMode: 'live', gpuModel: 'RTX 2000 Ada', units: 1, hours: 3 }], nextCursor: null });
    }
    if (p === `/v1/instances/${ORDER}/access`) return running ? json(route, { host: '203.0.113.7', port: 33911, username: 'root', sshKeyFingerprint: 'SHA256:testfingerprint' }) : problem(route, 409, 'NOT_READY');
    if (p === `/v1/catalog/skus/${SKU}`) return json(route, listing());
    if (p === '/v1/catalog/skus') return json(route, { items: [listing()], nextCursor: null });
    if (p === '/v1/tokens') return json(route, { items: [] });
    if (p === '/v1/account/ssh-keys') return json(route, { items: [{ id: '0b8a4c1e-2222-4333-8444-955566667777', name: 'macbook', fingerprint: 'SHA256:testfingerprint', algorithm: 'ssh-ed25519', createdAt: now() }] });
    if (p === '/v1/credit/markets') return json(route, { status: 'unavailable', reason: 'credit off', preview: true });
    if (p === '/v1/orders/intents/9c1d2e3f-1111-4222-8333-944455556666') {
      return json(route, { intentId: '9c1d2e3f-1111-4222-8333-944455556666', reservationId: '8b1d2e3f-1111-4222-8333-944455556666', status: 'Provisioning', expiresAt: later(600), reservationStatus: 'consumed', permit: null, call: null, approvals: [] });
    }
    if (p === '/v1/catalog/reference-price') return json(route, { status: 'unavailable', gpu: 'H100', vramGb: 80, reason: 'mock' });
    return problem(route, 404, 'NOT_FOUND');
  });
}

async function injectWallet(page: Page): Promise<void> {
  await page.exposeFunction('__equipMockWalletRpc', async (method: string) => rpc(method));
  await page.addInitScript(() => {
    const provider = {
      request: async ({ method, params }: { method: string; params?: unknown[] }) =>
        (window as unknown as { __equipMockWalletRpc: (m: string, p: unknown[]) => Promise<unknown> }).__equipMockWalletRpc(method, params ?? []),
      on: () => undefined, removeListener: () => undefined,
    };
    const info = { uuid: 'b3c1f2d4-0000-4000-8000-000000004663', name: 'EQUIP Mock Wallet', icon: 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22/%3E', rdns: 'com.equipgpu.mockwallet' };
    const announce = (): void => { window.dispatchEvent(new CustomEvent('eip6963:announceProvider', { detail: Object.freeze({ info, provider }) })); };
    window.addEventListener('eip6963:requestProvider', announce);
    announce();
  });
}

async function signIn(page: Page): Promise<void> {
  await page.locator('[data-wallet-btn][data-live]').first().click();
  const option = page.getByRole('button', { name: /EQUIP Mock Wallet/ });
  const signin = page.locator('#w-signin');
  await expect(option.or(signin)).toBeVisible({ timeout: 20_000 });
  if (await option.isVisible()) await option.click();
  await signin.click();
  await expect(page.locator('[data-wallet-btn][data-live][data-session="active"]').first()).toBeVisible({ timeout: 20_000 });
  if (await page.locator('#modal').isVisible()) await page.keyboard.press('Escape');
  await expect(page.locator('#modal')).toBeHidden();
}

/** Bounding boxes of two elements must not intersect. */
async function noOverlap(page: Page, a: string, b: string): Promise<void> {
  const [ra, rb] = await Promise.all([page.locator(a).first().boundingBox(), page.locator(b).first().boundingBox()]);
  expect(ra && rb).toBeTruthy();
  const hit = ra!.x < rb!.x + rb!.width && rb!.x < ra!.x + ra!.width && ra!.y < rb!.y + rb!.height && rb!.y < ra!.y + ra!.height;
  expect(hit, `${a} overlaps ${b}`).toBe(false);
}

test.describe('live instances card (mocked live 4663)', () => {
  test.use({ reducedMotion: 'reduce' });

  for (const vp of [{ w: 1440, h: 900 }, { w: 390, h: 844 }]) {
    test(`order card layout and no audit wording at ${vp.w} px`, async ({ page }) => {
      const errors = watchConsole(page);
      await page.setViewportSize({ width: vp.w, height: vp.h });
      await mockApi(page);
      await injectWallet(page);
      await page.goto('/instances');
      await signIn(page);
      const card = page.locator('article.inst--live').first();
      await expect(card).toBeVisible({ timeout: 20_000 });
      await expect(card.getByText('Access details appear once the instance is running.')).toBeVisible();

      // "0.00 USDG · 0.00 USDG" stays on one line.
      const dd = card.locator('.rows > div').nth(2).locator('dd');
      const lineHeight = await dd.evaluate((el) => parseFloat(getComputedStyle(el).lineHeight));
      expect((await dd.boundingBox())!.height).toBeLessThan(lineHeight * 1.6);
      await noOverlap(page, 'article.inst--live .inst__access', 'article.inst--live .rows');

      // No audit wording anywhere in the app module page.
      await expect(page.locator('body')).not.toContainText(/audit/i);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(over).toBeLessThanOrEqual(0);
      const r = await new AxeBuilder({ page }).include('#v-instances').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      expect(r.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious').map((v) => v.id)).toEqual([]);
      mkdirSync(OUT, { recursive: true });
      await page.screenshot({ path: `${OUT}/instances-${vp.w}.png`, fullPage: false });
      expect(errors.filter((i) => !/Failed to load resource/.test(i))).toEqual([]);
    });
  }

  test('running instance shows the SSH command with a working copy button', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: 'http://localhost:3200' });
    const errors = watchConsole(page);
    await mockApi(page, true);
    await injectWallet(page);
    await page.goto('/instances');
    await signIn(page);
    const cmd = page.locator('article.inst--live .cred__cmd');
    await expect(cmd).toContainText('ssh -p 33911 root@203.0.113.7', { timeout: 20_000 });
    await expect(page.locator('article.inst--live [data-runtime]')).toContainText('41 min of 3 h');
    await cmd.getByRole('button', { name: 'Copy SSH command' }).click();
    await expect(cmd.getByRole('button', { name: 'Copy SSH command' })).toHaveText('Copied');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('ssh -p 33911 root@203.0.113.7');
    mkdirSync(OUT, { recursive: true });
    await page.locator('article.inst--live').first().screenshot({ path: `${OUT}/instances-running-1440.png` });
    expect(errors.filter((i) => !/Failed to load resource/.test(i))).toEqual([]);
  });

  test('checkout after payment shows one clear result and no balance warning', async ({ page }) => {
    const errors = watchConsole(page);
    await page.addInitScript(([sku]) => {
      sessionStorage.setItem('equip-mainnet-pending-order', JSON.stringify({ intentId: '9c1d2e3f-1111-4222-8333-944455556666', hash: `0x2942384c${'0'.repeat(48)}d65c5`.slice(0, 66), skuId: sku }));
    }, [SKU]);
    await mockApi(page);
    await injectWallet(page);
    await page.goto(`/checkout/${SKU}`);
    await signIn(page);
    const done = page.locator('#co-done');
    await expect(done).toContainText('Payment complete.', { timeout: 20_000 });
    await expect(page.locator('#co-sum')).not.toContainText('too low');
    await expect(page.locator('#co-sum')).not.toContainText('Capacity reserved');
    await expect(page.locator('#co-sum [data-tx-phase]')).toHaveCount(0);
    mkdirSync(OUT, { recursive: true });
    await page.locator('#co-sum').screenshot({ path: `${OUT}/checkout-paid-1440.png` });
    expect(errors.filter((i) => !/Failed to load resource/.test(i))).toEqual([]);
  });

  test('live listing shows VRAM, disk, software and Fully rented; checkout explains what you get', async ({ page }) => {
    const errors = watchConsole(page);
    await mockApi(page);
    await injectWallet(page);
    await page.goto('/marketplace');
    const row = page.locator(`article.sku[data-sku="${SKU}"]`);
    await expect(row).toContainText('16 GB VRAM', { timeout: 20_000 });
    await expect(row).toContainText('16 vCPU · 15 GB RAM · 20 GB disk');
    await expect(row).toContainText('Ubuntu 22.04 · Python 3.11 · PyTorch 2.4 · CUDA 12.4');
    await expect(row).toContainText('0 of 1');
    await expect(row).toContainText('Fully rented');
    mkdirSync(OUT, { recursive: true });
    await row.screenshot({ path: `${OUT}/listing-live-1440.png` });
    // /marketplace is server-rendered per request; in this harness the Next.js server cannot reach the browser-only API
    // mocks, so its HTML differs from the client render (React #418). Production has no such error (checked
    // 2026-12-09); console errors are asserted from the checkout step on.
    errors.length = 0;
    await page.goto(`/checkout/${SKU}`);
    const what = page.locator('#co-what');
    await expect(what).toContainText('What you get.', { timeout: 20_000 });
    await expect(what).toContainText('16 GB VRAM');
    await expect(what).toContainText('erased when the order ends');
    await what.screenshot({ path: `${OUT}/checkout-what-you-get-1440.png` });
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(over).toBeLessThanOrEqual(0);
    expect(errors.filter((i) => !/Failed to load resource/.test(i))).toEqual([]);
  });

  test('a stopped order shows no SSH access', async ({ page }) => {
    await mockApi(page);
    await page.route((u) => u.pathname === '/v1/orders', (route) => json(route, { items: [{
      orderId: ORDER, chainId: 4663, onchainOrderId: '1', status: 'Stopped', aggregateStatus: 'Stopped', skuId: SKU, units: 1, hours: 2,
      amount: '600000', pricePerUnitHour: '300000', feeBps: 800, createdAt: now(), startedAt: now(), endedAt: now(),
      releasedTotal: '0', refundedTotal: '300000', finality: 'soft', gpuModel: 'RTX 2000 Ada', regionCode: 'Secure Cloud',
    }], nextCursor: null }));
    await page.route((u) => u.pathname === '/v1/instances', (route) => json(route, { items: [{ orderId: ORDER, status: 'Terminated', region: null, runningAt: now(), terminatedAt: now(), lastHealthyAt: null, consecutiveFailures: 0, providerMode: 'live', gpuModel: 'RTX 2000 Ada', units: 1, hours: 2 }], nextCursor: null }));
    await injectWallet(page);
    await page.goto('/instances');
    await signIn(page);
    await expect(page.locator('article.inst--live')).toContainText('Terminated', { timeout: 20_000 });
    await expect(page.locator('article.inst--live .inst__access')).toHaveCount(0);
  });

  // Every card keeps the same columns whatever actions it shows (Stop and Dispute, Cancel, Dispute, none).
  for (const vp of [{ w: 1440, h: 900 }, { w: 1024, h: 900 }, { w: 390, h: 844 }]) {
    test(`cards with and without actions stay aligned at ${vp.w} px`, async ({ page }) => {
      await page.setViewportSize({ width: vp.w, height: vp.h });
      await mockApi(page);
      const id = (n: number) => `ffe7adc6-1111-4222-8333-94445555666${n}`;
      const order = (n: number, status: string, hours: number, refunded: string, started: boolean) => ({
        orderId: id(n), chainId: 4663, onchainOrderId: String(n), status, aggregateStatus: status === 'Pending' ? 'Provisioning' : status, skuId: SKU, units: 1, hours,
        amount: String(300000 * hours), pricePerUnitHour: '300000', feeBps: 800, createdAt: now(), startedAt: started ? new Date(Date.now() - 41 * 60_000).toISOString() : null,
        endedAt: status === 'Active' || status === 'Pending' ? null : now(), releasedTotal: '0', refundedTotal: refunded, finality: 'soft', gpuModel: 'RTX 2000 Ada', regionCode: 'Secure Cloud',
      });
      const orders = [order(5, 'Active', 3, '0', true), order(4, 'Cancelled', 1, '300000', false), order(3, 'Stopped', 2, '300000', true), order(2, 'Cancelled', 3, '900000', false), order(1, 'Pending', 2, '0', false)];
      const inst = (n: number, status: string) => ({ orderId: id(n), status, region: null, runningAt: now(), terminatedAt: null, lastHealthyAt: null, consecutiveFailures: 0, providerMode: 'live', gpuModel: 'RTX 2000 Ada', units: 1, hours: 2 });
      await page.route((u) => u.pathname === '/v1/orders', (route) => json(route, { items: orders, nextCursor: null }));
      await page.route((u) => u.pathname === '/v1/instances', (route) => json(route, { items: [inst(5, 'Running'), inst(4, 'Terminated'), inst(3, 'Terminated'), inst(2, 'Terminated'), inst(1, 'Booting')], nextCursor: null }));
      await injectWallet(page);
      await page.goto('/instances');
      await signIn(page);
      const cards = page.locator('article.inst--live');
      await expect(cards).toHaveCount(5, { timeout: 20_000 });
      await expect(cards.nth(2).getByRole('button', { name: 'Dispute' })).toBeVisible();

      const rows = await cards.locator('> .rows').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { x: Math.round(r.x), w: Math.round(r.width) }; }));
      expect(new Set(rows.map((r) => r.x)).size, `rows start at ${JSON.stringify(rows)}`).toBe(1);
      expect(new Set(rows.map((r) => r.w)).size, `rows widths ${JSON.stringify(rows)}`).toBe(1);
      // The price and the escrowed amount stay on one line under the title.
      const meta = await cards.locator('.inst__id small').evaluateAll((els) => els.map((e) => e.getClientRects().length));
      expect(meta.every((n) => n === 1), `title meta wraps: ${meta.join(',')}`).toBe(true);
      for (let k = 0; k < 5; k++) {
        const acts = cards.nth(k).locator('> .lacts');
        if (await acts.isVisible()) {
          const [a, r] = await Promise.all([acts.boundingBox(), cards.nth(k).locator('> .rows').boundingBox()]);
          expect(a!.y, `card ${k}: actions sit under the rows`).toBeGreaterThanOrEqual(r!.y + r!.height - 1);
          expect(Math.round(a!.x + a!.width), `card ${k}: actions end with the rows`).toBe(Math.round(r!.x + r!.width));
        }
      }
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(over).toBeLessThanOrEqual(0);
      await page.locator('#v-instances').screenshot({ path: `${OUT}/instances-actions-${vp.w}.png` });
    });
  }

  test('provider stock out with no EQUIP order shows Out of stock', async ({ page }) => {
    await mockApi(page);
    const out = { ...listing(), availability: { ...listing().availability, reserved: 0 } };
    await page.route((u) => u.pathname === '/v1/catalog/skus', (route) => json(route, { items: [out], nextCursor: null }));
    await page.goto('/marketplace');
    const row = page.locator(`article.sku[data-sku="${SKU}"]`);
    await expect(row).toContainText('0 of 1', { timeout: 20_000 });
    await expect(row).toContainText('Out of stock');
    await expect(row).not.toContainText('Fully rented');
  });

  test('marketplace rows line up across prices and button labels', async ({ page }) => {
    await mockApi(page);
    const row = (id: string, gpu: string, vram: number, price: string, units: number) => ({ ...listing(), skuId: id, gpuModel: gpu, vramGb: vram, pricePerUnitHour: price,
      availability: { ...listing().availability, units, reserved: 0 } });
    await page.route((u) => u.pathname === '/v1/catalog/skus', (route) => json(route, { items: [
      row(SKU, 'RTX 2000 Ada', 16, '300000', 0),
      row('7f1d2c3b-2222-4222-8333-944455556666', 'RTX PRO 4000', 24, '710000', 1),
      row('7f1d2c3b-3333-4222-8333-944455556666', 'A40', 48, '740000', 1),
      row('7f1d2c3b-4444-4222-8333-944455556666', 'RTX PRO 4500', 32, '900000', 1),
    ], nextCursor: null }));
    await page.goto('/marketplace');
    const rows = page.locator('article.sku');
    await expect(rows).toHaveCount(4, { timeout: 20_000 });
    const xs = async (sel: string) => rows.locator(sel).evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().left)));
    for (const sel of ['.sku__specs', '.sku__price', '.sku__act']) expect(new Set(await xs(sel)).size, sel).toBe(1);
    mkdirSync(OUT, { recursive: true });
    await page.locator('.skulist, #market-list, main').first().screenshot({ path: `${OUT}/marketplace-rows-1440.png` });

    // Filters: search by name, minimum memory, a price track fitted to the listed prices ($0.30 to $0.90).
    const count = page.locator('#mk-count');
    await page.locator('#mk-q').fill('a40');
    await expect(rows).toHaveCount(1);
    await expect(page).toHaveURL(/q=a40/);
    await page.locator('#mk-q').fill('rtx pro');
    await expect(rows).toHaveCount(2);
    await page.locator('#mk-q').fill('h100');
    await expect(page.locator('#mk-empty')).toContainText('Nothing matches "h100"');
    await page.locator('#mk-empty').getByRole('button', { name: 'Reset filters' }).click();
    await expect(rows).toHaveCount(4);
    await expect(page.locator('#mk-region')).toHaveCount(0); // one cloud only: no select that cannot change anything
    await page.locator('#mk-vram button[data-vram="32"]').click();
    await expect(rows).toHaveCount(2);
    await page.locator('#mk-vram button', { hasText: 'Any' }).click();
    const price = page.locator('#mk-price');
    await expect(price).toHaveAttribute('min', '0.3');
    await expect(price).toHaveAttribute('max', '0.9');
    await price.focus();
    for (let i = 0; i < 20; i++) await page.keyboard.press('ArrowLeft'); // $0.90 -> $0.70
    await expect(page.locator('#mk-price-out')).toHaveText('≤ $0.70');
    await expect(count).toContainText('1 of 4');
    await page.keyboard.press('End');
    await expect(page.locator('#mk-price-out')).toHaveText('Any');
    await expect(count).toContainText('4 of 4');
    for (const w of [1440, 1024, 390]) {
      await page.setViewportSize({ width: w, height: 900 });
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(over, `overflow at ${w}`).toBeLessThanOrEqual(0);
      await page.locator('#mk-filters').screenshot({ path: `${OUT}/marketplace-filters-${w}.png` });
    }
  });
});
