import { describe, expect, it } from 'vitest';
import { isUserRejection, walletErrorText } from './tx';

/** QA point 8 (2026-12-09): wallet errors are one short human sentence; no raw viem text reaches the UI. */
describe('wallet error text', () => {
  const viemLike = (message: string, shortMessage?: string, cause?: unknown) => Object.assign(new Error(message), { shortMessage, cause });

  it('treats a declined request as a neutral cancel', () => {
    const e = viemLike('User rejected the request.\n\nRequest Arguments:\n  from: 0x98bc...\nVersion: viem@2.21.0', 'User rejected the request.', { code: 4001 });
    expect(isUserRejection(e)).toBe(true);
    expect(walletErrorText(e)).toBe('You cancelled the request in your wallet. Nothing was sent.');
  });

  it('maps a reverted simulation without calldata, addresses or versions', () => {
    const raw = 'The contract function "approve" reverted with the following reason:\nUnexpected error\n\nContract Call:\n  address:   0x5fc5360d0400a0fd4f2af552add042d716f1d168\n  function:  approve(address spender, uint256 amount)\n  args: (0xbfcc..., 900000)\n\nVersion: viem@2.21.0';
    const text = walletErrorText(viemLike(raw, 'The contract function "approve" reverted.'));
    expect(text).toBe('The network would reject this transaction, so it was not sent. Check your balance and try again.');
    expect(text).not.toMatch(/0x|viem|Version|approve\(/);
  });

  it('maps a wallet on the wrong chain (Phantom SIWE message)', () => {
    const e = viemLike('Missing or invalid parameters. Double check you have provided the correct parameters. Details: The app’s signature request cannot be shown as the chain ID does not match the provided chain ID for verification. Version: viem@2.21.0');
    expect(walletErrorText(e)).toBe('Your wallet is on a different network. Switch to the right network and try again.');
  });

  it('never echoes an unknown raw message', () => {
    const text = walletErrorText(viemLike('Something odd happened at 0xdeadbeef. Version: viem@2.21.0'));
    expect(text).toBe('Your wallet could not complete the request. Try again.');
    expect(text.length).toBeLessThan(80);
  });
});
