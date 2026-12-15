/**
 * Public contract addresses for `/docs/contracts`. Copied from the deployment manifests
 * (`contracts/deployments/4663.json`, `packages/chain/deployments/46630.json`); `contracts.test.ts` fails if they drift.
 * No $EQUIP address exists and none is listed (TOK-08).
 */
export interface ContractRow { name: string; role: string; address: `0x${string}` }
export interface Network { id: 'mainnet' | 'testnet'; label: string; chainId: number; explorer: string; rows: readonly ContractRow[] }

export const MAINNET_CONTRACTS: Network = {
  id: 'mainnet',
  label: 'Robinhood Chain mainnet',
  chainId: 4663,
  explorer: 'https://robinhoodchain.blockscout.com',
  rows: [
    { name: 'GpuEscrow', role: 'Holds USDG per order, releases it for elapsed time and refunds the rest', address: '0xB73A3aBFDEC48c7F26172c7f4763647B319C8999' },
    { name: 'PayRouter', role: 'Swaps an allowlisted stock token to USDG and opens the order in one transaction', address: '0xeeE37aBdF91503C64917a1b0A0E804b6c660BF74' },
    { name: 'ProviderRegistry', role: 'Curated providers, payout addresses and listed prices', address: '0x24970318ea693C9AeeAC311399604Ccc1cf6A452' },
    { name: 'TimelockController', role: 'Admin of the core contracts, 48-hour delay on every change', address: '0x96f3A7fFE09f05d3c0c71630187C023ea1397417' },
    { name: 'Governance Safe', role: 'Proposes timelocked changes and resolves disputes', address: '0x147c23930ce895DDCA2eCDE7cF6aF3D2883675D9' },
    { name: 'Pauser Safe', role: 'Emergency pause, cannot unpause or move funds', address: '0xF9751897F4066eD295c8FB489447Bf926E4C10C4' },
    { name: 'Operations Safe', role: 'Catalog updates; receives reseller payouts and the marketplace fee', address: '0x7b6ec8297B0Ac6583e64269d1efBe107d3f24a69' },
    { name: 'USDG', role: 'Settlement token', address: '0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168' },
  ],
};

export const TESTNET_CONTRACTS: Network = {
  id: 'testnet',
  label: 'Robinhood Chain testnet',
  chainId: 46630,
  explorer: 'https://explorer.testnet.chain.robinhood.com',
  rows: [
    { name: 'GpuEscrow', role: 'Escrow used for the end-to-end testnet runs', address: '0x9f78c6f94CAD41883A6E1bF086471Cf7beb3E0f3' },
    { name: 'PayRouter', role: 'Stock-token payment path against a test swap venue', address: '0x57437FeB3292a3969a307F4e32a2281366c6fceC' },
    { name: 'ProviderRegistry', role: 'Test providers and prices', address: '0xB3D34BF2304B8ac5B5B5993ABd3f9aDf83c58EeE' },
    { name: 'TimelockController', role: 'Testnet admin timelock', address: '0x6b3BaBB739E16C225C9d657965F07ACB33103d98' },
    { name: 'mUSDG', role: 'Test stand-in for USDG, no value', address: '0xAe944F3af64BF5925f89362fcc5Ac82Ab6D8BDAe' },
  ],
};

export const addressUrl = (n: Network, a: string): string => `${n.explorer}/address/${a}`;
