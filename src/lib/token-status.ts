/**
 * Parser for NEXT_PUBLIC_TOKEN_STATUS (Phase 4, P4-12, ADR-76). The $EQUIP contract address is
 * configuration only: core contracts never read it. Accepted values:
 *   - `not-launched` (default; the pre-launch state);
 *   - `launched:0x<40 hex>` with a non-zero address, all lower case, all upper case or a valid
 *     EIP-55 checksum (a mixed-case typo is rejected rather than silently accepted).
 * Setting a launched value additionally needs PM-approved launched copy in `release-status.ts`
 * (the build fails closed until then) and the post-launch validation runbook
 * (docs/runbooks/post-ca.md). Never set a placeholder, mock or unverified address.
 */
import { getAddress, isAddress } from 'viem';

export type TokenStatus = { state: 'not-launched' } | { state: 'launched'; address: `0x${string}` };

const ZERO = /^0x0{40}$/i;

export function parseTokenStatus(value: string | undefined | null): TokenStatus {
  const v = (value ?? '').trim();
  if (v === '' || v === 'not-launched') return { state: 'not-launched' };
  const m = /^launched:(0x[0-9a-fA-F]{40})$/.exec(v);
  if (!m) throw new Error('NEXT_PUBLIC_TOKEN_STATUS must be "not-launched" or "launched:0x<40 hex>"');
  const raw = m[1]!;
  if (ZERO.test(raw)) throw new Error('NEXT_PUBLIC_TOKEN_STATUS: the zero address is not a token contract');
  const hex = raw.slice(2);
  const mixed = hex !== hex.toLowerCase() && hex !== hex.toUpperCase();
  if (mixed && !isAddress(raw, { strict: true })) throw new Error('NEXT_PUBLIC_TOKEN_STATUS: address has an invalid EIP-55 checksum');
  return { state: 'launched', address: getAddress(raw.toLowerCase()) };
}
