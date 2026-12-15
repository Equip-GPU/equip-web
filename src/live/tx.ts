/**
 * Contract-call execution for API call descriptors (NC-05, NC-07). The API returns `{ chainId, to,
 * functionName, args }`; this module encodes it with the ABIs generated from the Solidity sources,
 * checks the function against an allowlist and the chain against the active chain, and coerces JSON
 * decimal strings to bigint using the ABI parameter types. Client receipts are progress hints only:
 * order confirmation always comes from the server's canonical state.
 */
import { erc20Abi, type Abi, type AbiParameter, type Address, type Hash } from 'viem';
import { gpuEscrowAbi, payRouterAbi } from '@equip-gpu/chain/abi';
import { readContract, waitForTransactionReceipt, writeContract } from 'wagmi/actions';
import type { Config } from 'wagmi';
import { activeChain } from './chains';
import { netCopy } from '@/live/net-copy';

export interface CallDto {
  chainId: number;
  to: string;
  functionName: string;
  args: unknown[];
  value: string;
}

const ESCROW_FUNCTIONS = ['createOrder', 'stop', 'cancelUnstarted', 'openDispute'] as const;
const ROUTER_FUNCTIONS = ['payWithToken'] as const;

function abiFor(functionName: string): Abi {
  if ((ESCROW_FUNCTIONS as readonly string[]).includes(functionName)) return gpuEscrowAbi as Abi;
  if ((ROUTER_FUNCTIONS as readonly string[]).includes(functionName)) return payRouterAbi as Abi;
  throw new Error(`Refusing to call ${functionName}: not an allowed wallet action.`);
}

function coerce(param: AbiParameter, value: unknown): unknown {
  if (param.type.endsWith('[]')) {
    const inner = { ...param, type: param.type.slice(0, param.type.lastIndexOf('[')) } as AbiParameter;
    return (value as unknown[]).map((v) => coerce(inner, v));
  }
  if (param.type === 'tuple' && 'components' in param && param.components) {
    const obj = value as Record<string, unknown>;
    return Object.fromEntries(param.components.map((c) => [c.name ?? '', coerce(c, obj[c.name ?? ''])]));
  }
  if (/^u?int\d*$/.test(param.type)) {
    const n = BigInt(value as string | number | bigint);
    // Small integer types are passed as numbers by viem for sizes <= 48 bits; bigint is accepted for all.
    return n;
  }
  return value;
}

/** Encodes a call descriptor into wagmi `writeContract` parameters after validation. */
export function prepareCall(call: CallDto): { address: Address; abi: Abi; functionName: string; args: unknown[] } {
  const chain = activeChain();
  if (call.chainId !== chain.id) throw new Error(`The order expects chain ${call.chainId}, but this build uses chain ${chain.id}.`);
  if (call.value !== '0') throw new Error('Refusing a call that sends native value.');
  const abi = abiFor(call.functionName);
  const fn = abi.find((i) => i.type === 'function' && i.name === call.functionName && i.inputs.length === call.args.length);
  if (!fn || fn.type !== 'function') throw new Error(`The ABI has no ${call.functionName} with ${call.args.length} arguments.`);
  return { address: call.to as Address, abi, functionName: call.functionName, args: fn.inputs.map((p, i) => coerce(p, call.args[i])) };
}

export async function sendCall(config: Config, call: CallDto): Promise<Hash> {
  const p = prepareCall(call);
  return writeContract(config, { ...p, chainId: activeChain().id } as never);
}

/** Current ERC-20 allowance of `owner` for `spender`. */
export async function allowanceOf(config: Config, token: Address, owner: Address, spender: Address): Promise<bigint> {
  return readContract(config, { address: token, abi: erc20Abi, functionName: 'allowance', args: [owner, spender], chainId: activeChain().id } as never) as Promise<bigint>;
}

export async function balanceOf(config: Config, token: Address, owner: Address): Promise<bigint> {
  return readContract(config, { address: token, abi: erc20Abi, functionName: 'balanceOf', args: [owner], chainId: activeChain().id } as never) as Promise<bigint>;
}

/** Requests an exact allowance (never unlimited). */
export async function approveExact(config: Config, token: Address, spender: Address, amount: bigint): Promise<Hash> {
  return writeContract(config, { address: token, abi: erc20Abi, functionName: 'approve', args: [spender, amount], chainId: activeChain().id } as never);
}

/** Waits for one confirmation as a progress hint (not authoritative). */
export async function waitMined(config: Config, hash: Hash): Promise<'success' | 'reverted'> {
  const r = await waitForTransactionReceipt(config, { hash, chainId: activeChain().id, timeout: 120_000 } as never);
  return (r as { status: 'success' | 'reverted' }).status;
}

const errText = (e: unknown): string => {
  const parts: string[] = [];
  let cur: unknown = e;
  for (let i = 0; i < 6 && cur; i++) {
    if (cur instanceof Error) parts.push(cur.message, (cur as { shortMessage?: string }).shortMessage ?? '', (cur as { details?: string }).details ?? '');
    else parts.push(String(cur));
    cur = (cur as { cause?: unknown }).cause;
  }
  return parts.join(' ');
};

/** True when the user declined in the wallet (EIP-1193 4001). The UI treats this as neutral, not as an error. */
export function isUserRejection(e: unknown): boolean {
  return /user rejected|user denied|rejected the request|request rejected|denied transaction|\b4001\b/i.test(errText(e));
}

/**
 * Maps wallet and RPC errors to one short sentence. Raw library messages (calldata, contract addresses, viem
 * version lines) are never shown; unknown failures get a generic sentence instead.
 */
export function walletErrorText(e: unknown): string {
  const msg = errText(e);
  if (isUserRejection(e)) return 'You cancelled the request in your wallet. Nothing was sent.';
  if (/insufficient funds|exceeds (the )?balance|gas required exceeds/i.test(msg)) return netCopy.insufficientGas;
  if (/chain mismatch|does not match the (target|provided) chain|chain id does not match|wrong network|switch (the )?chain/i.test(msg)) return 'Your wallet is on a different network. Switch to the right network and try again.';
  if (/reverted|execution reverted|simulat/i.test(msg)) return 'The network would reject this transaction, so it was not sent. Check your balance and try again.';
  if (/timeout|timed out|took too long/i.test(msg)) return 'The network is slow to respond. Check the transaction in your wallet before trying again.';
  if (/connector not connected|no wallet|provider not found|not connected/i.test(msg)) return 'Your wallet is not connected. Connect it and try again.';
  return 'Your wallet could not complete the request. Try again.';
}
