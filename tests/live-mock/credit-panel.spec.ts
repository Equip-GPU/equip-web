/**
 * Credit checkout panel (NC-25) on a LIVE 4663 build with every external dependency mocked in the browser: the EQUIP
 * API and the RPC are answered by Playwright routes, and the wallet is an injected EIP-1193 stub that signs nothing
 * real (fixed dummy signature, fake transaction hashes). No network request leaves the machine, no key or fund exists.
 * Checks: the panel renders inside the approved checkout layout, the two-step disclosure is visible before the first
 * signature, the planned calls pass the browser validation and are sent in order, the dashboard shows positions, no
 * console errors, no horizontal overflow, axe without critical or serious violations. Screenshots are evidence for
 * DESIGN_SYSTEM.md §13 review (docs/evidence/phase-4/credit-ui/).
 *
 * Opt-in (E2E_LIVE_MOCK=1) against a web build made with NEXT_PUBLIC_DATA_MODE=live, NEXT_PUBLIC_CHAIN_ID=4663,
 * NEXT_PUBLIC_API_URL=https://api.equip-e2e.invalid and NEXT_PUBLIC_RPC_URL=https://rpc.equip-e2e.invalid (reserved .invalid names: unreachable on purpose).
 */
import { mkdirSync, readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type Route } from '@playwright/test';
import { encodeBorrowCalls, encodeRepayWithdrawCalls, parseMorphoMarkets, repayApproval, type RepayState } from '@equip-gpu/credit/calls';
import { watchConsole } from '../helpers';

const API = 'https://api.equip-e2e.invalid';
const RPC = 'https://rpc.equip-e2e.invalid';
const OUT = 'docs/evidence/phase-4/credit-ui';
const USER = '0x14dc79964da2c08b23698b3d3cc7ca32193d9955';
const SKU = '7f1d2c3b-1111-4222-8333-944455556666';
const reg = parseMorphoMarkets(JSON.parse(readFileSync('packages/credit/markets/4663.json', 'utf8')));
const USDG = reg.loanToken.toLowerCase();
const E18 = 10n ** 18n;
const now = () => new Date().toISOString();
const later = (s: number) => new Date(Date.now() + s * 1000).toISOString();

/** Shared mock chain state: USDG balance rises once the borrow transaction is "mined". */
const state = { usdg: 0n, sent: [] as Array<{ to: string; data: string }>, holdCredit: null as Promise<void> | null };

const word = (v: bigint) => `0x${v.toString(16).padStart(64, '0')}`;
const words = (...v: bigint[]) => `0x${v.map((x) => x.toString(16).padStart(64, '0')).join('')}`;
// Morpho reads for Repay and withdraw (NC-21): the user holds 120 USDG of debt and 1 token of collateral in market 0.
// Selectors: position(bytes32,address), market(bytes32), borrowRateView(MarketParams,Market).
const SEL = { position: '0x93c52062', market: '0x5c60e39a', rate: '0x8c00bf6b' };
const BLOCK_TS = 0x6000000n;
const REPAY_STATE: RepayState = { borrowShares: 120_000_000n * 10n ** 6n, collateral: 10n ** 18n, totalBorrowAssets: 10n ** 12n, totalBorrowShares: 10n ** 18n, lastUpdate: BLOCK_TS - 100n, borrowRatePerSecondWad: 1_000_000_000n };
const hexWord = (hex: string, i: number): bigint => BigInt(`0x${hex.slice(i * 64, i * 64 + 64)}`);
/**
 * Multicall3 aggregate3((address,bool,bytes)[]): wagmi batches reads through it. Decodes each call, answers it with
 * the plain eth_call mock and encodes (bool success, bytes returnData)[] back.
 */
function aggregate3(data: string): string {
  const body = data.slice(10);
  const arr = Number(hexWord(body, 0)) * 2; // array head (hex chars)
  const n = Number(BigInt(`0x${body.slice(arr, arr + 64)}`));
  const results: string[] = [];
  for (let i = 0; i < n; i++) {
    const t = arr + 64 + Number(BigInt(`0x${body.slice(arr + 64 + i * 64, arr + 128 + i * 64)}`)) * 2;
    const target = `0x${body.slice(t + 24, t + 64)}`;
    const bOff = t + Number(BigInt(`0x${body.slice(t + 128, t + 192)}`)) * 2;
    const len = Number(BigInt(`0x${body.slice(bOff, bOff + 64)}`));
    const callData = `0x${body.slice(bOff + 64, bOff + 64 + len * 2)}`;
    results.push((rpc('eth_call', [{ to: target, data: callData }]) as string).slice(2));
  }
  const pad = (h: string) => h.padEnd(Math.ceil(h.length / 64) * 64, '0');
  const w = (v: number | bigint) => BigInt(v).toString(16).padStart(64, '0');
  const tuples = results.map((r) => `${w(1)}${w(64)}${w(r.length / 2)}${pad(r)}`);
  let off = n * 32; const heads: string[] = [];
  for (const t of tuples) { heads.push(w(off)); off += t.length / 2; }
  return `0x${w(32)}${w(n)}${heads.join('')}${tuples.join('')}`;
}

function rpc(method: string, params: unknown[]): unknown {
  switch (method) {
    case 'eth_chainId': return '0x1237';
    case 'net_version': return '4663';
    case 'eth_blockNumber': return '0x7d0';
    case 'eth_accounts': case 'eth_requestAccounts': return [USER];
    case 'wallet_switchEthereumChain': case 'wallet_addEthereumChain': return null;
    case 'wallet_requestPermissions': case 'wallet_getPermissions': return [{ parentCapability: 'eth_accounts' }];
    case 'personal_sign': return `0x${'11'.repeat(65)}`;
    case 'eth_call': {
      const { to, data } = params[0] as { to: string; data: string };
      if (data.startsWith('0x82ad56cb')) return aggregate3(data); // Multicall3 aggregate3
      if (data.startsWith('0x70a08231')) return word(to.toLowerCase() === USDG ? state.usdg : 0n); // balanceOf
      if (data.startsWith('0xdd62ed3e')) return word(0n); // allowance
      if (data.startsWith(SEL.position)) return words(0n, REPAY_STATE.borrowShares, REPAY_STATE.collateral);
      if (data.startsWith(SEL.market)) return words(2n * 10n ** 12n, 2n * 10n ** 18n, REPAY_STATE.totalBorrowAssets, REPAY_STATE.totalBorrowShares, REPAY_STATE.lastUpdate, 0n);
      if (data.startsWith(SEL.rate)) return word(REPAY_STATE.borrowRatePerSecondWad);
      return '0x';
    }
    case 'eth_sendTransaction': {
      const tx = params[0] as { to: string; data: string };
      state.sent.push({ to: tx.to, data: tx.data });
      if (tx.data.startsWith('0x50d8cd4b')) state.usdg += 10_000_000n; // Morpho borrow selector: 10 USDG arrives
      return `0x${(state.sent.length).toString(16).padStart(64, 'a')}`;
    }
    case 'eth_getTransactionReceipt': {
      const hash = params[0] as string;
      return {
        transactionHash: hash, transactionIndex: '0x0', blockHash: `0x${'b'.repeat(64)}`, blockNumber: '0x7d0', from: USER, to: USER,
        cumulativeGasUsed: '0x5208', gasUsed: '0x5208', effectiveGasPrice: '0x1', logs: [], logsBloom: `0x${'0'.repeat(512)}`, status: '0x1', type: '0x2', contractAddress: null,
      };
    }
    case 'eth_getTransactionByHash': return null;
    case 'eth_estimateGas': return '0x30000';
    case 'eth_gasPrice': case 'eth_maxPriorityFeePerGas': return '0x1';
    case 'eth_getBlockByNumber': return { number: '0x7d0', baseFeePerGas: '0x1', timestamp: '0x6000000', hash: `0x${'b'.repeat(64)}` };
    default: throw new Error(`unmocked RPC ${method}`);
  }
}

// Cross-origin with credentials, as in production (the API allows the web origin explicitly).
const CORS = { 'access-control-allow-origin': 'http://localhost:3200', 'access-control-allow-credentials': 'true', 'access-control-allow-headers': 'content-type, x-csrf-token, idempotency-key, accept', 'access-control-allow-methods': 'GET, POST, PUT, DELETE' };
const json = (route: Route, body: unknown, status = 200) => route.fulfill({ status, contentType: 'application/json', headers: CORS, body: JSON.stringify(body) });
const problem = (route: Route, status: number, code: string) => route.fulfill({ status, contentType: 'application/problem+json', headers: CORS, body: JSON.stringify({ type: 'about:blank', title: code, status, code }) });

const market = (i: number, capacity: bigint) => {
  const m = reg.markets[i]!;
  return {
    marketId: m.id, symbol: m.symbol, collateralToken: m.collateralToken.toLowerCase(), collateralDecimals: m.collateralDecimals, lltvWad: m.lltv.toString(),
    oraclePrice: (500n * 10n ** 24n).toString(), walletCollateral: (2n * E18).toString(), collateral: i === 0 ? E18.toString() : '0', debtUsd6: i === 0 ? '120000000' : '0',
    capacityUsd6: capacity.toString(), liquidityUsd6: '50000000000', borrowAprBps: 512, healthFactorWad: i === 0 ? (32n * 10n ** 17n).toString() : null,
  };
};

async function mockApi(page: Page): Promise<void> {
  let signedIn = false;
  const session = () => ({ address: USER, chainId: 4663, expiresAt: later(3600), csrfToken: 'csrf-test', adminRole: null, attested: true });
  await page.route(`${RPC}/**`, async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { ...CORS, 'access-control-allow-origin': '*' } });
    const req = route.request().postDataJSON() as { id: number; method: string; params: unknown[] } | Array<{ id: number; method: string; params: unknown[] }>;
    const one = (r: { id: number; method: string; params: unknown[] }) => { try { return { jsonrpc: '2.0', id: r.id, result: rpc(r.method, r.params ?? []) }; } catch (e) { return { jsonrpc: '2.0', id: r.id, error: { code: -32601, message: (e as Error).message } }; } };
    await json(route, Array.isArray(req) ? req.map(one) : one(req));
  });
  await page.route(`${API}/**`, async (route) => {
    const url = new URL(route.request().url());
    const p = url.pathname;
    const method = route.request().method();
    if (method === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    if (p === '/v1/auth/session') return signedIn ? json(route, session()) : problem(route, 401, 'UNAUTHENTICATED');
    if (p === '/v1/auth/nonce') return json(route, { nonce: 'abcdefgh12345678', issuedAt: now(), expiresAt: later(300), domain: 'localhost:3200', uri: 'http://localhost:3200', statement: 'Sign in to EQUIP.', chainId: 4663, version: '1' });
    if (p === '/v1/auth/verify') { signedIn = true; return json(route, session()); }
    if (p === '/v1/eligibility') return json(route, { allowed: true, countryCode: 'ID', reason: 'allowed' });
    if (p === `/v1/catalog/skus/${SKU}`) {
      return json(route, {
        skuId: SKU, onchainSkuId: `0x${'ab'.repeat(32)}`, provider: { slug: 'runpod', displayName: 'RunPod', supplyModel: 'reseller', mode: 'live' },
        gpuModel: 'RTX 2000 Ada', vramGb: 16, vcpu: 6, ramGb: 31, storage: '20 GB', network: 'Secure Cloud', regionCode: 'Secure Cloud',
        pricePerUnitHour: '300000', usdgDecimals: 6, maxUnitsPerOrder: 1,
        availability: { units: 1, total: 1, reserved: 0, observedAt: now(), source: 'provider_api', state: 'observed' }, dataSource: 'live',
      });
    }
    if (p === '/v1/tokens') return json(route, { items: [{ chainId: 4663, address: USDG, symbol: 'USDG', name: 'Global Dollar', decimals: 6, kind: 'stablecoin', paymentEnabled: true, collateralEnabled: false, status: 'enabled', verified: true, dataSource: 'live' }] });
    if (p === '/v1/account/ssh-keys') return json(route, { items: [{ id: '0b8a4c1e-2222-4333-8444-955566667777', name: 'my-laptop', fingerprint: 'SHA256:testfingerprint', algorithm: 'ssh-ed25519', createdAt: now() }] });
    if (p === '/v1/credit/markets') {
      if (state.holdCredit) await state.holdCredit;
      return json(route, { status: 'available', protocol: 'morpho', chainId: 4663, morpho: reg.morpho.toLowerCase(), loanToken: USDG, checkoutEnabled: true, targetLtvBps: 7000, observedAt: now(), markets: [market(0, 418_000_000n), market(1, 437_500_000n), market(3, 437_500_000n)] });
    }
    if (p === '/v1/credit/borrow-plan' && method === 'POST') {
      const b = route.request().postDataJSON() as { marketId: string; addCollateral: string; borrowUsdg: string };
      const m = reg.markets.find((x) => x.id === b.marketId)!;
      const calls = encodeBorrowCalls({ registry: reg, market: m, user: USER as `0x${string}`, addCollateral: BigInt(b.addCollateral), borrowUsdg: BigInt(b.borrowUsdg) });
      return json(route, { marketId: m.id, atomic: false, calls: calls.map((c) => ({ to: c.to.toLowerCase(), data: c.data, value: '0', label: c.label })), healthFactorAfterWad: (21n * 10n ** 17n).toString(), debtAfterUsd6: '130000000', collateralAfter: (2n * E18).toString() });
    }
    if (p === '/v1/credit/position') {
      return json(route, { status: 'available', protocol: 'morpho', observedAt: now(), positions: [
        { marketId: reg.markets[0]!.id, collateralAssets: E18.toString(), debtUsd6: '120000000', collateralValueUsd6: '500000000', healthFactorWad: (32n * 10n ** 17n).toString(), lltvWad: reg.markets[0]!.lltv.toString() },
        { marketId: reg.markets[1]!.id, collateralAssets: E18.toString(), debtUsd6: '280000000', collateralValueUsd6: '500000000', healthFactorWad: (111n * 10n ** 16n).toString(), lltvWad: reg.markets[1]!.lltv.toString() },
      ] });
    }
    if (p === '/v1/gpi/me') {
      const ref = { status: 'available', gpu: 'H100', vramGb: 80, pricePerHour: '2500000', skuId: SKU, observedAt: now(), dataSource: 'live' };
      return json(route, { wallet: { status: 'available', microHours: '4000000', valueUsd6: '10000000', observedAt: now(), stale: false }, credit: { status: 'available', microHours: '167200000', valueUsd6: '418000000', observedAt: now(), stale: false }, reference: ref, kind: 'estimate' });
    }
    if (p === '/v1/catalog/reference-price') return json(route, { status: 'unavailable', gpu: 'H100', vramGb: 80, reason: 'mock' });
    return problem(route, 404, 'NOT_FOUND');
  });
}

async function injectWallet(page: Page): Promise<void> {
  await page.exposeFunction('__equipMockWalletRpc', async (method: string, params: unknown[]) => rpc(method, params));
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
  // The wallet dialog stays open on the signed-in details step; close it like a user would.
  if (await page.locator('#modal').isVisible()) await page.keyboard.press('Escape');
  await expect(page.locator('#modal')).toBeHidden();
}

async function noOverflow(page: Page): Promise<void> {
  const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(over).toBeLessThanOrEqual(0);
}

async function axe(page: Page, include: string): Promise<void> {
  const r = await new AxeBuilder({ page }).include(include).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(r.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious').map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
}

test.describe('credit checkout panel (NC-25, mocked live 4663)', () => {
  test.use({ reducedMotion: 'reduce' });
  test.beforeAll(() => mkdirSync(OUT, { recursive: true }));
  test.beforeEach(() => { state.usdg = 0n; state.sent = []; state.holdCredit = null; });

  test('two-step borrow then pay, validated calls, dashboard positions', async ({ page }) => {
    const issues = watchConsole(page);
    await injectWallet(page);
    await mockApi(page);
    await page.goto(`/checkout/${SKU}`);
    await signIn(page);

    await page.locator('label.pm__o[data-m="credit"]').click();
    const panel = page.locator('#co-credit');
    await expect(panel).toBeVisible();
    // Disclosure and both steps are on screen before any signature.
    await expect(panel.getByText('Two separate steps.')).toBeVisible();
    await expect(page.locator('#co-credit-steps li')).toHaveCount(2);
    await expect(page.locator('#co-quote')).toBeDisabled();
    await noOverflow(page);
    await axe(page, '#v-checkout');
    await page.screenshot({ path: `${OUT}/checkout-credit-desktop.png`, fullPage: true });

    await page.locator('#co-credit-coll').fill('1');
    await page.locator('#co-credit-amt').fill('10');
    await page.locator('#co-borrow').click();
    await expect(page.getByText('USDG borrowed into your wallet.')).toBeVisible({ timeout: 20_000 });
    await expect(page.locator('#co-credit-steps li').first()).toHaveClass(/is-done/);
    await expect(page.locator('#co-credit-hf')).toContainText('2.10');
    // Approve collateral, supplyCollateral, borrow: in this order, to the pinned contracts only.
    expect(state.sent.map((t) => t.to.toLowerCase())).toEqual([reg.markets[0]!.collateralToken.toLowerCase(), reg.morpho.toLowerCase(), reg.morpho.toLowerCase()]);
    await expect(page.locator('#co-quote')).toBeEnabled();
    await page.screenshot({ path: `${OUT}/checkout-credit-borrowed-desktop.png`, fullPage: true });

    await page.setViewportSize({ width: 390, height: 844 });
    await noOverflow(page);
    await page.screenshot({ path: `${OUT}/checkout-credit-mobile.png`, fullPage: true });
    await page.setViewportSize({ width: 1440, height: 900 });

    await page.locator('[data-nav="dashboard"]').first().click();
    await expect(page.locator('#dh-cr')).toBeVisible();
    await expect(page.getByText('Low health factor.')).toBeVisible();
    await noOverflow(page);
    await axe(page, '#v-dashboard');
    await page.locator('#v-dashboard').screenshot({ path: `${OUT}/dashboard-credit-desktop.png` });

    expect(issues.filter((i) => !/Failed to load resource/.test(i))).toEqual([]);
  });
  test('repay and withdraw closes a position from the dashboard (NC-21)', async ({ page }) => {
    const issues = watchConsole(page);
    state.usdg = 200_000_000n;
    await injectWallet(page);
    await mockApi(page);
    await page.goto('/dashboard');
    await signIn(page);
    await expect(page.locator('#dh-cr')).toBeVisible();
    await page.locator(`[data-repay="${reg.markets[0]!.id}"]`).click();
    const panel = page.locator('#cr-repay');
    await expect(panel).toContainText('Debt to repay now');
    await expect(panel).toContainText('Approval requested');
    await expect(page.locator('#cr-repay-steps li')).toHaveCount(3);
    await noOverflow(page);
    await axe(page, '#v-dashboard');
    await page.locator('#v-dashboard').screenshot({ path: `${OUT}/dashboard-repay-desktop.png` });

    await page.locator('#cr-repay-go').click();
    await expect(panel.getByText('Position closed.')).toBeVisible({ timeout: 20_000 });
    // Exact USDG approval, repay by shares, withdraw all collateral: pinned contracts only, user as onBehalf and receiver.
    const expected = encodeRepayWithdrawCalls({ registry: reg, market: reg.markets[0]!, user: USER as `0x${string}`, state: REPAY_STATE, approval: repayApproval(REPAY_STATE, BLOCK_TS), allowance: 0n });
    expect(state.sent.map((t) => t.to.toLowerCase())).toEqual([USDG, reg.morpho.toLowerCase(), reg.morpho.toLowerCase()]);
    expect(state.sent.map((t) => t.data.toLowerCase())).toEqual(expected.map((c) => c.data.toLowerCase()));

    await page.setViewportSize({ width: 390, height: 844 });
    await noOverflow(page);
    await page.locator('#v-dashboard').screenshot({ path: `${OUT}/dashboard-repay-mobile.png` });
    expect(issues.filter((i) => !/Failed to load resource/.test(i))).toEqual([]);
  });

  test('repay is blocked when the wallet holds less USDG than the debt', async ({ page }) => {
    state.usdg = 5_000_000n;
    await injectWallet(page);
    await mockApi(page);
    await page.goto('/dashboard');
    await signIn(page);
    await page.locator(`[data-repay="${reg.markets[0]!.id}"]`).click();
    await expect(page.locator('#cr-repay')).toContainText('Not enough USDG in this wallet.');
    await expect(page.locator('#cr-repay-go')).toBeDisabled();
    expect(state.sent).toEqual([]);
  });

  test('credit option shows a checking state until availability is known', async ({ page }) => {
    let release!: () => void;
    state.holdCredit = new Promise<void>((r) => { release = r; });
    await injectWallet(page);
    await mockApi(page);
    await page.goto(`/checkout/${SKU}`);
    const opt = page.locator('label.pm__o[data-m="credit"]');
    // Signed out: never "Preview only" on mainnet.
    await expect(opt).toContainText(/Sign in to use/i);
    await signIn(page);
    // Signed in, credit request still pending: checking, not unavailable.
    await expect(opt).toHaveAttribute('aria-busy', 'true');
    await expect(opt).toContainText(/Checking/i);
    await expect(opt.locator('input')).toBeDisabled();
    await expect(opt).not.toContainText(/Preview only|Not available/i);
    release();
    await expect(opt).toContainText(/Loan with interest/i);
    await expect(opt).not.toHaveAttribute('aria-busy', 'true');
    await expect(opt.locator('input')).toBeEnabled();
  });
});
