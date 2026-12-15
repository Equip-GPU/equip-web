/** History amount cell (prototype `histAmount`): orders negative, releases to provider, refunds positive. */
import type { ReactNode } from 'react';
import { MINUS, abs, formatToken, formatUsdg, type HistoryEntry } from '@equip-gpu/shared';

export function historyAmount(h: HistoryEntry, short: boolean): ReactNode {
  if (h.type === 'order') {
    if (h.method === 'stocks') {
      return <>{MINUS}{formatToken(h.tokens)} {h.token}{short ? null : <small>≈ {formatUsdg(abs(h.amount))} escrowed</small>}</>;
    }
    return <>{h.method === 'credit' ? '' : MINUS}{formatUsdg(abs(h.amount))}{short || h.method !== 'credit' ? null : <small>borrowed</small>}</>;
  }
  if (h.type === 'release') return <>{formatUsdg(h.amount)}{short ? null : <small>escrow → provider</small>}</>;
  return <>+{formatUsdg(h.amount)}</>;
}
