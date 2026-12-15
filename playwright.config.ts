/**
 * Browser test configuration (ARCHITECTURE.md §15). Runs against the production build of the web
 * app (`pnpm build` first).
 */
import { defineConfig, devices } from '@playwright/test';

const BASE = process.env.E2E_BASE_URL ?? 'http://localhost:3000';

export default defineConfig({
  testDir: 'tests',
  outputDir: 'test-results',
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  // Phase 4: the JSON report no longer overwrites the committed Phase 1 evidence on every run; set
  // PLAYWRIGHT_JSON_OUTPUT to write an evidence file deliberately (for example docs/evidence/phase-4/...).
  reporter: [['list'], ['json', { outputFile: process.env.PLAYWRIGHT_JSON_OUTPUT ?? 'test-results/playwright-results.json' }]],
  use: { baseURL: BASE, trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [
    { name: 'e2e-desktop', testDir: 'tests/e2e', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'e2e-mobile', testDir: 'tests/e2e', grep: /@mobile|@all/, use: { ...devices['Pixel 7'] } },
    { name: 'a11y', testDir: 'tests/a11y', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'seo', testDir: 'tests/seo', use: { ...devices['Desktop Chrome'] } },
    // Phase 3 testnet-local flow (real API + Anvil + injected test wallet). Opt-in with E2E_TESTNET=1
    // so the default suite keeps running against the mock build only.
    ...(process.env.E2E_TESTNET === '1'
      ? [{ name: 'e2e-testnet-local', testDir: 'tests/testnet', fullyParallel: false, use: { ...devices['Desktop Chrome'], baseURL: process.env.E2E_TESTNET_BASE_URL ?? 'http://localhost:3100' } }]
      : []),
    // Credit panel on a live 4663 build with the API, RPC and wallet mocked in the browser (NC-25). Opt-in with
    // E2E_LIVE_MOCK=1; needs a web build made for it (see tests/live-mock/credit-panel.spec.ts).
    ...(process.env.E2E_LIVE_MOCK === '1'
      ? [{ name: 'e2e-live-mock', testDir: 'tests/live-mock', fullyParallel: false, use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, baseURL: process.env.E2E_LIVE_MOCK_BASE_URL ?? 'http://localhost:3200' } }]
      : []),
  ],
  webServer: [
    { command: 'pnpm start', url: `${BASE}/robots.txt`, reuseExistingServer: true, timeout: 120_000 },
  ],
});
