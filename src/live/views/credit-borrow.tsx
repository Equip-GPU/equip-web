'use client';
/**
 * Credit checkout, step 1 of 2 (NC-25, approved 2026-12-06; OQ-57 Morpho direct user borrow). The user borrows USDG
 * from a reviewed Morpho market into their own wallet, then pays the order with the normal USDG path (step 2). Without
 * an atomic batch, the debt stays if step 2 fails; the disclosure is shown before the first signature. EQUIP never
 * holds the collateral or the debt and requests no Morpho authorization.
 */
import { useMemo, useState, type ReactNode } from 'react';
import { formatUnits, parseUnits, type Address } from 'viem';
import type { z } from 'zod';
import type { CreditMarketsResponse } from '@equip-gpu/shared/api';
import { formatUsdg } from '@equip-gpu/shared';
import { IconOk, IconTick, IconWarn } from '@/components/primitives/icons';
import { ApiError, api } from '../api';
import { explorerTxUrl } from '../chains';
import { BorrowStepError, checkedBorrowCalls, sendBorrowCalls } from '../credit';
import { walletErrorText, isUserRejection } from '../tx';
import { wagmiConfig } from '../wagmi';

type Available = Extract<z.infer<typeof CreditMarketsResponse>, { status: 'available' }>;
type Market = Available['markets'][number];

const WAD = 10n ** 18n;
/** `1.84` from a WAD value (floor, 2 decimals). */
export const wadText = (v: bigint): string => (Number(v / 10n ** 16n) / 100).toFixed(2);
const pctOfWad = (v: bigint): string => `${(Number(v / 10n ** 14n) / 100).toFixed(1)}%`;
const tokenText = (v: bigint, decimals: number): string => {
  const [w, f = ''] = formatUnits(v, decimals).split('.');
  return f ? `${w}.${f.slice(0, 4).replace(/0+$/, '') || '0'}` : `${w}`;
};
const shortId = (id: string): string => `${id.slice(0, 6)}…${id.slice(-4)}`;

export function marketLabel(m: Market, all: readonly Market[]): string {
  const dup = all.filter((x) => x.symbol === m.symbol).length > 1;
  return `${m.symbol} · LLTV ${pctOfWad(BigInt(m.lltvWad))}${dup ? ` · ${shortId(m.marketId)}` : ''} · up to ${formatUsdg(BigInt(m.capacityUsd6))}`;
}

function parseAmount(raw: string, decimals: number): bigint | null {
  const v = raw.trim();
  if (!/^[0-9]+(\.[0-9]+)?$/.test(v)) return null;
  const frac = v.split('.')[1] ?? '';
  if (frac.length > decimals) return null;
  return parseUnits(v, decimals);
}

type StepState = 'idle' | 'run' | 'done';

export function CreditBorrow({ data, user, suggestedUsdg, paid, disabled, onBorrowed }: {
  data: Available; user: Address; suggestedUsdg: bigint; paid: StepState; disabled: boolean; onBorrowed: () => void;
}): ReactNode {
  const usable = useMemo(() => data.markets.filter((m) => BigInt(m.liquidityUsd6) > 0n), [data.markets]);
  const [marketId, setMarketId] = useState<string | null>(null);
  const m = usable.find((x) => x.marketId === marketId) ?? usable.find((x) => BigInt(x.capacityUsd6) > 0n) ?? usable[0] ?? null;
  const [collRaw, setCollRaw] = useState('0');
  const [borrowRaw, setBorrowRaw] = useState(() => formatUnits(suggestedUsdg, 6));
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [hfAfter, setHfAfter] = useState<bigint | null>(null);
  const [calls, setCalls] = useState<Array<{ label: string; phase: 'idle' | 'awaiting-signature' | 'submitted' | 'mined' | 'failed'; hash: string | null }>>([]);
  const borrowed: StepState = calls.length && calls.every((c) => c.phase === 'mined') ? 'done' : busy ? 'run' : 'idle';

  if (!m) return <div className="lmode"><p>No reviewed lending market has USDG available right now.</p></div>;
  const lockInputs = disabled || busy || borrowed === 'done';

  const borrow = async (): Promise<void> => {
    setErr(null); setHfAfter(null);
    const addCollateral = parseAmount(collRaw, m.collateralDecimals);
    const borrowUsdg = parseAmount(borrowRaw, 6);
    if (addCollateral === null) { setErr(`Enter the ${m.symbol} amount to deposit, or 0.`); return; }
    if (borrowUsdg === null || borrowUsdg === 0n) { setErr('Enter the USDG amount to borrow.'); return; }
    setBusy(true);
    try {
      const plan = await api.borrowPlan({ marketId: m.marketId, addCollateral: addCollateral.toString(), borrowUsdg: borrowUsdg.toString() });
      // Re-encode from the pinned list; any difference in target, calldata or value stops here (CLAUDE.md §9).
      const checked = checkedBorrowCalls({ marketId: m.marketId, user, addCollateral, borrowUsdg, calls: plan.calls });
      const hf = BigInt(plan.healthFactorAfterWad);
      setHfAfter(hf);
      if (hf < WAD) throw new Error('This borrow would leave the position liquidatable.');
      setCalls(checked.map((c) => ({ label: c.label, phase: 'idle', hash: null })));
      await sendBorrowCalls(wagmiConfig(), checked, (i, phase, hash) => setCalls((cur) => cur.map((c, k) => (k === i ? { ...c, phase, hash } : c))));
      onBorrowed();
    } catch (e) {
      if (e instanceof BorrowStepError) setCalls((cur) => cur.map((c, k) => (k === e.index ? { ...c, phase: 'failed', hash: e.hash } : c)));
      else setCalls((cur) => cur.map((c) => (c.phase === 'awaiting-signature' || c.phase === 'submitted' ? { ...c, phase: isUserRejection(e) && c.phase === 'awaiting-signature' ? 'idle' : 'failed' } : c)));
      setErr(e instanceof ApiError ? e.message : isUserRejection(e) ? null : walletErrorText(e));
    } finally { setBusy(false); }
  };

  return (
    <div id="co-credit">
      <label className="lfield">
        <span>Lending market (Morpho)</span>
        <select id="co-credit-market" value={m.marketId} disabled={lockInputs} onChange={(e) => { setMarketId(e.target.value); setHfAfter(null); }}>
          {usable.map((x) => <option key={x.marketId} value={x.marketId}>{marketLabel(x, usable)}</option>)}
        </select>
        <small>
          In your wallet: {tokenText(BigInt(m.walletCollateral), m.collateralDecimals)} {m.symbol}. Deposited: {tokenText(BigInt(m.collateral), m.collateralDecimals)} {m.symbol}.
          Debt: {formatUsdg(BigInt(m.debtUsd6))}. Borrow rate about {(m.borrowAprBps / 100).toFixed(2)}% a year, variable.
        </small>
      </label>
      <div className="rowf">
        <label className="lfield">
          <span>Deposit {m.symbol} as collateral</span>
          <input id="co-credit-coll" inputMode="decimal" value={collRaw} disabled={lockInputs} onChange={(e) => { setCollRaw(e.target.value); setHfAfter(null); }} />
        </label>
        <label className="lfield">
          <span>Borrow USDG</span>
          <input id="co-credit-amt" inputMode="decimal" value={borrowRaw} disabled={lockInputs} onChange={(e) => { setBorrowRaw(e.target.value); setHfAfter(null); }} />
        </label>
      </div>
      {hfAfter !== null ? <div className="lmode" style={{ marginTop: 12, marginBottom: 0 }}><p id="co-credit-hf">Health factor after borrowing: <span className="lmono">{wadText(hfAfter)}</span>. Below 1.00 the collateral can be liquidated.</p></div> : null}
      <ol className="steplist" id="co-credit-steps">
        <li className={borrowed === 'done' ? 'is-done' : borrowed === 'run' ? 'is-run' : undefined}><i><IconTick /></i><span>Step 1: borrow USDG into your wallet</span><small>Morpho</small></li>
        <li className={paid === 'done' ? 'is-done' : paid === 'run' ? 'is-run' : undefined}><i><IconTick /></i><span>Step 2: pay for the order with USDG</span><small>Escrow</small></li>
      </ol>
      <div className="callout callout--warn" role="note">
        <IconWarn />
        <span><strong>Two separate steps.</strong> Step 1 borrows, step 2 pays. If step 2 fails or you stop, the debt stays: you owe the borrowed USDG plus interest, and the collateral can be liquidated if its price falls. Stock prices do not update while markets are closed. You keep the deposited tokens as collateral; repay and withdraw from the dashboard with your wallet.</span>
      </div>
      {calls.length ? (
        <div className="lmode" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 4, marginTop: 14, marginBottom: 0 }} aria-live="polite" id="co-credit-calls">
          {calls.map((c, i) => {
            const url = c.hash ? explorerTxUrl(c.hash) : null;
            return <p key={i}>{i + 1}. {c.label}: {c.phase === 'idle' ? 'waiting' : c.phase.replace('-', ' ')}{url ? <> · <a href={url} target="_blank" rel="noreferrer noopener">transaction</a></> : null}</p>;
          })}
        </div>
      ) : null}
      {err ? <p className="err" role="alert">{err}</p> : null}
      {borrowed !== 'done' ? (
        <div className="lacts">
          <button className="btn btn--sm btn--plain btn--primary" type="button" id="co-borrow" disabled={disabled || busy || !data.checkoutEnabled} onClick={() => void borrow()}>Borrow USDG</button>
        </div>
      ) : <div className="callout" role="status" style={{ marginTop: 14 }}><IconOk /><span><strong>USDG borrowed into your wallet.</strong> Continue with step 2: get a firm quote and pay.</span></div>}
    </div>
  );
}
