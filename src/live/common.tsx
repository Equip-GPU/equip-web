'use client';
/**
 * Shared testnet candidate UI pieces: transaction status (NC-07), quote countdown (NC-06),
 * request error with retry, and loading rows. Existing classes and tokens only.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { IconInfo, IconOk, IconWarn } from '@/components/primitives/icons';
import { SkeletonRows } from '@/components/primitives/skeleton';
import { explorerTxUrl } from './chains';

export type TxPhase = 'idle' | 'awaiting-signature' | 'submitted' | 'mined' | 'reverted' | 'failed' | 'cancelled';

const TX_TEXT: Record<Exclude<TxPhase, 'idle'>, string> = {
  'awaiting-signature': 'Confirm the transaction in your wallet.',
  submitted: 'Submitted to the network. Waiting for it to be mined.',
  mined: 'Mined. EQUIP confirms the order from the chain before it counts.',
  reverted: 'The transaction reverted on-chain. No order was created.',
  failed: 'The transaction was not sent.',
  cancelled: 'You cancelled it in your wallet. Nothing was sent.',
};

/** NC-07: transaction state with an explorer link. A receipt is a hint, not a confirmation. */
export function TxStatus({ label, phase, hash, error }: { label: string; phase: TxPhase; hash?: string | null; error?: string | null }): ReactNode {
  if (phase === 'idle') return null;
  const url = hash ? explorerTxUrl(hash) : null;
  const tone = phase === 'reverted' || phase === 'failed' ? ' callout--bad' : '';
  return (
    <div className={`callout${tone}`} role="status" aria-live="polite" data-tx-phase={phase}>
      {phase === 'mined' ? <IconOk /> : tone ? <IconWarn /> : <IconInfo />}
      <span>
        <strong>{label}.</strong> {TX_TEXT[phase]}
        {hash ? <><br /><small className="lmono">{url ? <a href={url} target="_blank" rel="noreferrer noopener">{hash}</a> : hash}</small></> : null}
        {error ? <><br /><small>{error}</small></> : null}
      </span>
    </div>
  );
}

/** Seconds remaining until `iso`, updated every second (NC-06). */
export function useSecondsLeft(iso: string | null): number | null {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!iso) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [iso]);
  if (!iso) return null;
  return Math.max(0, Math.floor((Date.parse(iso) - now) / 1000));
}

export function Countdown({ seconds, label }: { seconds: number; label: string }): ReactNode {
  const m = Math.floor(seconds / 60);
  const s = String(seconds % 60).padStart(2, '0');
  return <span className={`chip${seconds <= 15 ? ' chip--warn' : ''}`} aria-label={`${label}: ${seconds} seconds left`}><i></i>{label} {m}:{s}</span>;
}

export function ErrorBox({ error, onRetry }: { error: unknown; onRetry?: () => void }): ReactNode {
  const msg = error instanceof Error ? error.message : 'Something went wrong.';
  return (
    <div className="callout callout--bad" role="alert">
      <IconWarn />
      <span>{msg}{onRetry ? <> <button className="btn btn--sm btn--plain btn--ghost" type="button" onClick={onRetry}>Try again</button></> : null}</span>
    </div>
  );
}

export function Loading({ label, rows = 3 }: { label: string; rows?: number }): ReactNode {
  return <SkeletonRows rows={rows} label={label} />;
}

/** Bounded polling helper: resolves when `check` returns a value, or null after `maxMs`. */
export async function pollUntil<T>(check: () => Promise<T | null>, opts: { maxMs: number; signal?: AbortSignal }): Promise<T | null> {
  const start = Date.now();
  let delay = 1500;
  while (Date.now() - start < opts.maxMs) {
    if (opts.signal?.aborted) return null;
    try {
      const v = await check();
      if (v !== null) return v;
    } catch { /* transient API errors are retried until the deadline */ }
    await new Promise((r) => setTimeout(r, delay));
    delay = Math.min(delay * 1.5, 10_000);
  }
  return null;
}
