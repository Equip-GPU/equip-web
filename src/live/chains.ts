/**
 * Chain configuration (ARCHITECTURE.md §4.6). Only one chain is active per build: local Anvil (31337) or
 * Robinhood Chain testnet (46630) in `testnet` mode, Robinhood Chain mainnet (4663) in `live` mode (limited
 * mainnet release, OQ-69).
 * Transports use the configured RPC URL, never a third-party default.
 */
import { defineChain, type Chain } from 'viem';
import { anvil, robinhood, robinhoodTestnet } from 'viem/chains';
import { publicConfig } from '@/lib/public-config';

export const SUPPORTED_TESTNET_CHAIN_IDS = [31337, 46630] as const;

function withRpc(chain: Chain, rpc: string | null, explorer: string | null): Chain {
  return defineChain({
    ...chain,
    rpcUrls: rpc ? { default: { http: [rpc] } } : chain.rpcUrls,
    blockExplorers: explorer ? { default: { name: 'Explorer', url: explorer } } : chain.blockExplorers,
  });
}

/** The single chain this build transacts on. Throws for unsupported ids (fail closed). */
export function activeChain(): Chain {
  const { chainId, rpcUrl, explorerUrl, dataMode } = publicConfig;
  if (dataMode === 'testnet' && chainId === 31337) return withRpc(anvil, rpcUrl, explorerUrl);
  if (dataMode === 'testnet' && chainId === 46630) return withRpc(robinhoodTestnet, rpcUrl, explorerUrl);
  if (dataMode === 'live' && chainId === 4663) return withRpc(robinhood, rpcUrl, explorerUrl);
  throw new Error(`Chain ${chainId} is not enabled for data mode ${dataMode}.`);
}

export const KNOWN_MAINNET = robinhood;

export function explorerTxUrl(hash: string): string | null {
  const base = activeChain().blockExplorers?.default.url;
  return base ? `${base.replace(/\/$/, '')}/tx/${hash}` : null;
}

export function explorerAddressUrl(address: string): string | null {
  const base = activeChain().blockExplorers?.default.url;
  return base ? `${base.replace(/\/$/, '')}/address/${address}` : null;
}
