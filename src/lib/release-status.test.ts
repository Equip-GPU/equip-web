import { describe, expect, it, vi } from 'vitest';
import { flags, releaseCopy } from './release-status';

describe('release-status configuration (FR-LND-04)', () => {
  it('uses the approved prototype copy by default', () => {
    expect(releaseCopy.buildStatus).toBe('Design prototype on demo data');
    expect(releaseCopy.auditTag).toBe('Not yet audited');
    expect(releaseCopy.tokenTag).toBe('Not launched');
    expect(releaseCopy.demoData).toBe(true);
  });

  it('keeps the marketplace out of the index while data is demo', () => {
    expect(flags.marketplaceIndexable).toBe(false);
    expect(flags.maintenance).toBe(false);
  });
});

describe('limited mainnet configuration (OQ-69)', () => {
  const load = async (env: Record<string, string>) => {
    vi.resetModules();
    for (const [k, v] of Object.entries(env)) vi.stubEnv(k, v);
    try {
      const rs = await import('./release-status');
      const chains = await import('@/live/chains');
      const net = await import('@/live/net-copy');
      return { rs, chains, net };
    } finally {
      vi.unstubAllEnvs();
    }
  };
  const MAINNET = { NEXT_PUBLIC_DATA_MODE: 'live', NEXT_PUBLIC_RELEASE_STATUS: 'limited-mainnet', NEXT_PUBLIC_CHAIN_ID: '4663', NEXT_PUBLIC_API_URL: 'https://api.equipgpu.com' };

  it('resolves mainnet copy, Robinhood Chain 4663 and no demo or mock wording', async () => {
    const { rs, chains, net } = await load(MAINNET);
    expect(rs.releaseCopy.environment).toBe('mainnet');
    expect(rs.releaseCopy.demoData).toBe(false);
    expect(rs.releaseCopy.tokenTag).toBe('Not launched');
    // No external audit (developer decision 2026-12-06, CF-32): copy states it plainly and never implies one is planned.
    expect(rs.releaseCopy.auditTag).toBe('Not independently audited');
    expect(rs.releaseCopy.auditBody).toMatch(/No independent audit has been done/);
    expect(rs.releaseCopy.auditBody).not.toMatch(/planned/i);
    expect(chains.activeChain().id).toBe(4663);
    expect(net.isMainnet).toBe(true);
    const text = [...Object.values(rs.releaseCopy), ...Object.values(net.netCopy).flat(), net.netCopy.checkoutFine('Robinhood Chain')].filter((v) => typeof v === 'string').join('\n');
    expect(text).not.toMatch(/mock|simulated|testnet|test ETH|demo/i);
    expect(text).not.toContain('—');
    // Live on mainnet (2026-12-09): no "limited release" wording left in the app or footer copy.
    expect(text).not.toMatch(/limited/i);
    // The app module carries no audit wording on mainnet (developer decision 2026-12-09).
    const app = [...Object.values(net.netCopy).flat(), net.netCopy.checkoutFine('Robinhood Chain')].filter((v) => typeof v === 'string').join('\n');
    expect(app).not.toMatch(/audit/i);
  });

  it('refuses a launched token or an audit claim without approved copy', async () => {
    await expect(load({ ...MAINNET, NEXT_PUBLIC_TOKEN_STATUS: 'launched:0x0000000000000000000000000000000000000001' })).rejects.toThrow(/No approved status copy/);
    await expect(load({ ...MAINNET, NEXT_PUBLIC_RELEASE_STATUS: 'mainnet' })).rejects.toThrow(/No approved status copy/);
  });

  it('never enables mainnet transactions from testnet mode', async () => {
    const { chains } = await load({ NEXT_PUBLIC_DATA_MODE: 'testnet', NEXT_PUBLIC_RELEASE_STATUS: 'testnet', NEXT_PUBLIC_CHAIN_ID: '4663' });
    expect(() => chains.activeChain()).toThrow(/not enabled/);
  });
});
