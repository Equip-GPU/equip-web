'use client';
/** Gate state shown when the demo wallet is not connected (FR-DSH-03; DESIGN_SYSTEM.md §6.12). */
import type { ReactNode } from 'react';
import { useWalletDialog } from './wallet';

export function Gate({ title, body, id }: { title: string; body?: string; id?: string }): ReactNode {
  const open = useWalletDialog();
  return (
    <div className="empty" id={id}>
      <h2>{title}</h2>
      <p>{body ?? 'A simulated account with sample balances stands in for a real wallet. No connection is made and nothing is signed.'}</p>
      <button className="btn btn--sm btn--plain btn--primary" type="button" onClick={() => open()}>Connect demo wallet</button>
    </div>
  );
}
