/** The public contract list must equal the contract registries shipped in @equip-gpu/chain. */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MAINNET_CONTRACTS, TESTNET_CONTRACTS } from './contracts';

interface Registry {
  chainId: number;
  timelock: string;
  treasury: string;
  contracts: Record<string, { address: string }>;
  tokens: { usdg: { address: string } };
}

const chainDir = resolve(dirname(createRequire(import.meta.url).resolve('@equip-gpu/chain')), '..');
const registry = (chainId: number) => JSON.parse(readFileSync(resolve(chainDir, `deployments/${chainId}.json`), 'utf8')) as Registry;
const lc = (v: unknown) => String(v).toLowerCase();
const byName = (rows: typeof MAINNET_CONTRACTS.rows, name: string) => lc(rows.find((r) => r.name === name)?.address);

describe('public contract addresses', () => {
  it('mainnet rows match the 4663 registry', () => {
    const m = registry(4663);
    const r = MAINNET_CONTRACTS.rows;
    expect(MAINNET_CONTRACTS.chainId).toBe(m.chainId);
    for (const n of ['GpuEscrow', 'PayRouter', 'ProviderRegistry']) expect(byName(r, n)).toBe(lc(m.contracts[n]!.address));
    expect(byName(r, 'TimelockController')).toBe(lc(m.timelock));
    expect(byName(r, 'Operations Safe')).toBe(lc(m.treasury));
    expect(byName(r, 'USDG')).toBe(lc(m.tokens.usdg.address));
  });
  it('testnet rows match the 46630 registry', () => {
    const t = registry(46630);
    const r = TESTNET_CONTRACTS.rows;
    expect(TESTNET_CONTRACTS.chainId).toBe(t.chainId);
    for (const n of ['GpuEscrow', 'PayRouter', 'ProviderRegistry']) expect(byName(r, n)).toBe(lc(t.contracts[n]!.address));
    expect(byName(r, 'TimelockController')).toBe(lc(t.timelock));
    expect(byName(r, 'mUSDG')).toBe(lc(t.tokens.usdg.address));
  });
});
