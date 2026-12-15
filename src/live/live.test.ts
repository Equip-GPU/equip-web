import { afterEach, describe, expect, it, vi } from 'vitest';
import { instanceBucket, shortRef, skuFromDto, toApiMethod, toDomainMethod } from './mappers';

const listing = {
  skuId: '7f1d2c3b-1111-4222-8333-944455556666',
  onchainSkuId: `0x${'ab'.repeat(32)}` as `0x${string}`,
  provider: { slug: 'demo-provider-a', displayName: 'Demo provider A', supplyModel: 'reseller' as const, mode: 'mock' as const },
  gpuModel: 'H100', vramGb: 80, vcpu: 24, ramGb: 192, storage: '1 TB NVMe', network: '10 Gbps', regionCode: 'EU-North',
  pricePerUnitHour: '2500000', usdgDecimals: 6 as const, maxUnitsPerOrder: 8,
  availability: { units: 4, total: 8, reserved: 1, observedAt: null, source: 'mock', state: 'observed' as const },
  dataSource: 'simulated' as const,
};

describe('live DTO mapping', () => {
  it('maps a simulated listing to a demo-labeled domain SKU with bigint price', () => {
    const s = skuFromDto(listing);
    expect(s.id).toBe(listing.skuId);
    expect(s.pricePerHour).toBe(2_500_000n);
    expect(s.source).toBe('demo');
    expect(s.available).toBe(4);
  });

  it('never labels mock-provider supply as live and hides unknown availability', () => {
    expect(skuFromDto({ ...listing, dataSource: 'live' }).source).toBe('demo');
    expect(skuFromDto({ ...listing, availability: { ...listing.availability, state: 'unknown' } }).available).toBe(0);
  });

  it('maps payment methods between domain and API', () => {
    expect(toApiMethod('stocks')).toBe('stock');
    expect(toDomainMethod('stock')).toBe('stocks');
    expect(toApiMethod('usdg')).toBe('usdg');
  });

  it('buckets instance states and shortens references', () => {
    expect(instanceBucket('Running')).toBe('active');
    expect(instanceBucket('Booting')).toBe('provisioning');
    expect(instanceBucket('Terminated')).toBe('stopped');
    expect(instanceBucket('CreateFailed')).toBe('failed');
    expect(shortRef('abcdef12-0000')).toBe('EQP-ABCDEF12');
  });
});

describe('SSH public key pre-check', () => {
  it('accepts ed25519 public keys and rejects private keys and other formats', async () => {
    const { sshKeyProblem } = await import('./views/checkout');
    expect(sshKeyProblem('ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIGb0Yy5zh0Gx0w2zGHRtk6Y0yF8l8m8pVQ0uU9cQk3rA me@host')).toBeNull();
    expect(sshKeyProblem('-----BEGIN OPENSSH PRIVATE KEY-----')).toMatch(/private key/);
    expect(sshKeyProblem('ssh-rsa AAAAB3Nza me@host')).toMatch(/ed25519/);
    expect(sshKeyProblem('')).toMatch(/Paste/);
  });
});

describe('contract call preparation (testnet build)', () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); });

  async function load() {
    vi.stubEnv('NEXT_PUBLIC_DATA_MODE', 'testnet');
    vi.stubEnv('NEXT_PUBLIC_CHAIN_ID', '31337');
    vi.stubEnv('NEXT_PUBLIC_RPC_URL', 'http://127.0.0.1:8545');
    vi.resetModules();
    return import('./tx');
  }

  it('coerces decimal strings to bigint using ABI types, including the permit tuple', async () => {
    const { prepareCall } = await load();
    const permit = {
      buyer: '0x14dc79964da2c08b23698b3d3cc7ca32193d9955', skuId: `0x${'11'.repeat(32)}`, units: 1, durationSeconds: 3600, maxPrice: '2500000',
      reservationId: `0x${'22'.repeat(32)}`, nonce: '7', accessKeyCommitment: `0x${'33'.repeat(32)}`, paymentPath: 0,
      tokenIn: '0x0000000000000000000000000000000000000000', expiry: '1800000600',
    };
    const p = prepareCall({ chainId: 31337, to: '0x9a9f2ccfde556a7e9ff0848998aa4a0cfd8863ae', functionName: 'createOrder', args: [`0x${'11'.repeat(32)}`, 1, 1, '2500000', permit, '0x1234'], value: '0' });
    expect(p.functionName).toBe('createOrder');
    expect(p.args[3]).toBe(2_500_000n);
    expect((p.args[4] as { nonce: bigint }).nonce).toBe(7n);
    expect((p.args[4] as { expiry: bigint }).expiry).toBe(1_800_000_600n);
  });

  it('fails closed on wrong chain, native value or non-allowlisted functions', async () => {
    const { prepareCall } = await load();
    const base = { to: '0x9a9f2ccfde556a7e9ff0848998aa4a0cfd8863ae', args: ['1'], value: '0' };
    expect(() => prepareCall({ ...base, chainId: 46630, functionName: 'stop' })).toThrow(/chain/);
    expect(() => prepareCall({ ...base, chainId: 31337, functionName: 'stop', value: '1' })).toThrow(/native value/);
    expect(() => prepareCall({ ...base, chainId: 31337, functionName: 'rescueExcess' })).toThrow(/not an allowed/);
    expect(prepareCall({ ...base, chainId: 31337, functionName: 'stop' }).args).toEqual([1n]);
  });
});

describe('credit borrow calls (NC-25, mainnet build)', () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); });
  const USER = '0x14dC79964da2C08b23698B3D3cc7Ca32193d9955' as const;

  async function load(chainId: string, mode: string) {
    vi.stubEnv('NEXT_PUBLIC_DATA_MODE', mode);
    vi.stubEnv('NEXT_PUBLIC_CHAIN_ID', chainId);
    vi.stubEnv('NEXT_PUBLIC_RPC_URL', 'http://127.0.0.1:8545');
    vi.resetModules();
    return { credit: await import('./credit'), calls: await import('@equip-gpu/credit/calls') };
  }

  it('accepts only the local encoding of the pinned market and refuses a changed receiver', async () => {
    const { credit, calls } = await load('4663', 'live');
    const reg = credit.pinnedRegistry(4663)!;
    expect(reg.markets).toHaveLength(8);
    const m = reg.markets[0]!;
    const plan = calls.encodeBorrowCalls({ registry: reg, market: m, user: USER, addCollateral: 10n ** 18n, borrowUsdg: 5_000_000n }).map((c) => ({ to: c.to.toLowerCase(), data: c.data, value: '0' }));
    expect(credit.checkedBorrowCalls({ marketId: m.id, user: USER, addCollateral: 10n ** 18n, borrowUsdg: 5_000_000n, calls: plan })).toHaveLength(3);
    const other = calls.encodeBorrowCalls({ registry: reg, market: m, user: '0x2222222222222222222222222222222222222222', addCollateral: 10n ** 18n, borrowUsdg: 5_000_000n }).map((c) => ({ to: c.to, data: c.data, value: '0' }));
    expect(() => credit.checkedBorrowCalls({ marketId: m.id, user: USER, addCollateral: 10n ** 18n, borrowUsdg: 5_000_000n, calls: other })).toThrow(/does not match/);
    expect(credit.apiMatchesPinned(reg, { chainId: 4663, morpho: reg.morpho.toLowerCase(), loanToken: reg.loanToken.toLowerCase() })).toBe(true);
    expect(credit.apiMatchesPinned(reg, { chainId: 4663, morpho: '0x2222222222222222222222222222222222222222', loanToken: reg.loanToken })).toBe(false);
  });

  it('has no pinned list on testnet, so credit stays off there', async () => {
    const { credit } = await load('46630', 'testnet');
    expect(credit.pinnedRegistry(46630)).toBeNull();
    expect(() => credit.checkedBorrowCalls({ marketId: `0x${'11'.repeat(32)}`, user: USER, addCollateral: 0n, borrowUsdg: 1n, calls: [] })).toThrow(/not available/);
  });
});
