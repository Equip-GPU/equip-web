/**
 * Credit checkout wallet calls (NC-25, OQ-57 Morpho direct user borrow). The pinned market list ships in the bundle;
 * every call the API plans is re-encoded here from that list and must match byte for byte before the wallet sees it.
 * The calls are the user's own: exact collateral approval to Morpho, supplyCollateral and borrow with the user as
 * `onBehalf` and `receiver`. They are sent one by one (no EIP-5792 batch): when a later step fails, the earlier ones
 * stay on-chain, including the debt, which the UI states before the first signature.
 */
import { getAddress, type Address, type Hash } from 'viem';
import { getBlock, readContract, sendTransaction } from 'wagmi/actions';
import type { Config } from 'wagmi';
import {
  encodeRepayWithdrawCalls, marketParamsOf, morphoBlueAbi, morphoIrmAbi, parseMorphoMarkets, repayAllAssetsAt, repayApproval, validateBorrowCalls,
  type CallLike, type MorphoMarket, type MorphoMarketRegistry, type RepayState, type WalletCall,
} from '@equip-gpu/credit/calls';
import markets4663 from '@equip-gpu/credit/markets/4663.json';
import { activeChain } from './chains';
import { allowanceOf, balanceOf, waitMined } from './tx';

const PINNED: Readonly<Record<number, unknown>> = { 4663: markets4663 };
const parsed = new Map<number, MorphoMarketRegistry | null>();

/** The reviewed Morpho market list for a chain, or null when credit has no pinned list there (for example testnet). */
export function pinnedRegistry(chainId: number): MorphoMarketRegistry | null {
  if (!parsed.has(chainId)) {
    const raw = PINNED[chainId];
    let reg: MorphoMarketRegistry | null = null;
    try { reg = raw ? parseMorphoMarkets(raw) : null; } catch { reg = null; }
    parsed.set(chainId, reg);
  }
  return parsed.get(chainId) ?? null;
}

/** True when the API reports the same Morpho and loan token as the pinned list (otherwise credit stays off). */
export function apiMatchesPinned(reg: MorphoMarketRegistry, api: { chainId: number; morpho: string; loanToken: string }): boolean {
  return api.chainId === reg.chainId && getAddress(api.morpho) === reg.morpho && getAddress(api.loanToken) === reg.loanToken;
}

export interface BorrowArgs { marketId: string; user: Address; addCollateral: bigint; borrowUsdg: bigint; calls: readonly CallLike[] }

/** Validates the plan against the pinned list. Throws with a user-facing reason on any difference. */
export function checkedBorrowCalls(a: BorrowArgs): WalletCall[] {
  const chain = activeChain();
  const reg = pinnedRegistry(chain.id);
  if (!reg) throw new Error('Borrowing is not available on this network.');
  return validateBorrowCalls({ registry: reg, chainId: chain.id, ...a });
}

/**
 * Sends validated calls in order and waits for each to be mined. Stops at the first rejection or revert and reports
 * the index, so the UI can tell which steps already happened.
 */
export async function sendBorrowCalls(
  config: Config, calls: readonly WalletCall[],
  onProgress: (i: number, phase: 'awaiting-signature' | 'submitted' | 'mined', hash: Hash | null) => void,
): Promise<Hash[]> {
  const hashes: Hash[] = [];
  for (const [i, c] of calls.entries()) {
    onProgress(i, 'awaiting-signature', null);
    const hash = await sendTransaction(config, { to: c.to, data: c.data, value: 0n, chainId: activeChain().id } as never);
    onProgress(i, 'submitted', hash);
    const st = await waitMined(config, hash);
    if (st !== 'success') throw new BorrowStepError(i, hash);
    hashes.push(hash);
    onProgress(i, 'mined', hash);
  }
  return hashes;
}

export class BorrowStepError extends Error {
  constructor(readonly index: number, readonly hash: Hash) {
    super(`Wallet call ${index + 1} reverted on-chain.`);
    this.name = 'BorrowStepError';
  }
}

export interface RepayPlan {
  market: MorphoMarket; state: RepayState;
  /** USDG the repayment takes now (estimate, rounded up) and the exact approval requested. */
  debtNow: bigint; approval: bigint; usdgBalance: bigint;
  calls: WalletCall[];
}

/**
 * Reads the user's position straight from Morpho (not from the API) and encodes the full exit for one pinned market
 * (NC-21): exact USDG approval when needed, repay all borrow shares, withdraw all collateral. Throws when the market is
 * not on the pinned list or the position is empty.
 */
export async function planRepayWithdraw(config: Config, marketId: string, user: Address): Promise<RepayPlan> {
  const chainId = activeChain().id;
  const reg = pinnedRegistry(chainId);
  const market = reg?.markets.find((m) => m.id === marketId.toLowerCase());
  if (!reg || !market) throw new Error('This market is not on the reviewed list, so EQUIP will not prepare calls for it.');
  const params = marketParamsOf(reg, market);
  const read = (address: Address, abi: readonly unknown[], functionName: string, args: readonly unknown[]): Promise<unknown> =>
    readContract(config, { address, abi, functionName, args, chainId } as never);
  const [pos, mk, block] = await Promise.all([
    read(reg.morpho, morphoBlueAbi, 'position', [market.id, user]) as Promise<readonly [bigint, bigint, bigint]>,
    read(reg.morpho, morphoBlueAbi, 'market', [market.id]) as Promise<readonly [bigint, bigint, bigint, bigint, bigint, bigint]>,
    getBlock(config, { chainId } as never) as Promise<{ timestamp: bigint }>,
  ]);
  const [, borrowShares, collateral] = pos;
  const [totalSupplyAssets, totalSupplyShares, totalBorrowAssets, totalBorrowShares, lastUpdate, fee] = mk;
  if (borrowShares === 0n && collateral === 0n) throw new Error('This wallet has no debt or collateral left in this market.');
  const rate = borrowShares === 0n ? 0n : (await read(market.irm, morphoIrmAbi, 'borrowRateView', [
    params, { totalSupplyAssets, totalSupplyShares, totalBorrowAssets, totalBorrowShares, lastUpdate, fee },
  ])) as bigint;
  const state: RepayState = { borrowShares, collateral, totalBorrowAssets, totalBorrowShares, lastUpdate, borrowRatePerSecondWad: rate };
  const debtNow = repayAllAssetsAt(state, block.timestamp);
  const approval = repayApproval(state, block.timestamp);
  // Concurrent reads are batched by wagmi into one Multicall3 call.
  const [usdgBalance, allowance] = borrowShares === 0n ? [0n, 0n] : await Promise.all([
    balanceOf(config, reg.loanToken, user), allowanceOf(config, reg.loanToken, user, reg.morpho),
  ]);
  const calls = encodeRepayWithdrawCalls({ registry: reg, market, user, state, approval, allowance });
  return { market, state, debtNow, approval, usdgBalance, calls };
}
