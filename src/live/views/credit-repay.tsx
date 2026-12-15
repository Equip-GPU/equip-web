'use client';
/**
 * Repay and withdraw (NC-21, approved 2026-12-10). Closes one Morpho position in full from the user's own wallet:
 * exact USDG approval when the allowance is short, repay all borrow shares, withdraw all collateral. The position is
 * read from Morpho on-chain at click time and the calls are encoded locally from the pinned market list; the API is
 * not involved and EQUIP holds no authorization. Each call is a separate signature, so a stop after the repayment
 * leaves the debt closed and the collateral in Morpho until the user withdraws it.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { formatUnits, type Address } from 'viem';
import { useQueryClient } from '@tanstack/react-query';
import { formatUsdg } from '@equip-gpu/shared';
import { IconInfo, IconOk, IconTick, IconWarn } from '@/components/primitives/icons';
import { explorerTxUrl } from '../chains';
import { BorrowStepError, planRepayWithdraw, sendBorrowCalls, type RepayPlan } from '../credit';
import { Loading } from '../common';
import { isUserRejection, walletErrorText } from '../tx';
import { wagmiConfig } from '../wagmi';

type Phase = 'idle' | 'awaiting-signature' | 'submitted' | 'mined' | 'failed';
const tokenText = (v: bigint, decimals: number): string => {
  const [w, f = ''] = formatUnits(v, decimals).split('.');
  return f ? `${w}.${f.slice(0, 6).replace(/0+$/, '') || '0'}` : `${w}`;
};

export function CreditRepay({ marketId, user, disabled, onClose }: { marketId: string; user: Address; disabled: boolean; onClose: () => void }): ReactNode {
  const qc = useQueryClient();
  const [plan, setPlan] = useState<RepayPlan | null>(null);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [steps, setSteps] = useState<Array<{ label: string; phase: Phase; hash: string | null }>>([]);
  const done = steps.length > 0 && steps.every((s) => s.phase === 'mined');

  useEffect(() => {
    let live = true;
    setPlan(null); setLoadErr(null); setSteps([]); setErr(null);
    planRepayWithdraw(wagmiConfig(), marketId, user)
      .then((p) => { if (live) { setPlan(p); setSteps(p.calls.map((c) => ({ label: c.label, phase: 'idle', hash: null }))); } })
      .catch((e: unknown) => { if (live) setLoadErr(e instanceof Error && e.name === 'Error' ? e.message : 'Could not read your position from Morpho. Try again.'); });
    return () => { live = false; };
  }, [marketId, user, reload]);

  if (loadErr) {
    return (
      <div className="lmode" id="cr-repay" role="alert" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 10, marginTop: 14 }}>
        <p>{loadErr}</p>
        <div className="lacts" style={{ marginTop: 0 }}>
          <button className="btn btn--sm btn--plain" type="button" onClick={() => setReload((n) => n + 1)}>Try again</button>
          <button className="btn btn--sm btn--plain" type="button" onClick={onClose}>Close</button>
        </div>
      </div>
    );
  }
  if (!plan) return <div id="cr-repay" style={{ marginTop: 14 }}><Loading label="Reading your position from Morpho" /></div>;

  const { market: m, state: s } = plan;
  const hasDebt = s.borrowShares > 0n;
  const short = hasDebt && plan.usdgBalance < plan.debtNow;
  const approves = plan.calls.some((c) => c.label.startsWith('Approve'));
  const run = async (): Promise<void> => {
    setErr(null); setBusy(true);
    try {
      await sendBorrowCalls(wagmiConfig(), plan.calls, (i, phase, hash) => setSteps((cur) => cur.map((c, k) => (k === i ? { ...c, phase, hash } : c))));
      void qc.invalidateQueries({ queryKey: ['user'] });
    } catch (e) {
      if (e instanceof BorrowStepError) setSteps((cur) => cur.map((c, k) => (k === e.index ? { ...c, phase: 'failed', hash: e.hash } : c)));
      else setSteps((cur) => cur.map((c) => (c.phase === 'awaiting-signature' || c.phase === 'submitted' ? { ...c, phase: isUserRejection(e) && c.phase === 'awaiting-signature' ? 'idle' : 'failed' } : c)));
      setErr(isUserRejection(e) ? null : walletErrorText(e));
      void qc.invalidateQueries({ queryKey: ['user'] });
    } finally { setBusy(false); }
  };

  return (
    <div id="cr-repay" style={{ marginTop: 14 }}>
      <div className="lmode" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 4, marginBottom: 0 }}>
        <p><strong>{m.symbol} market.</strong> {hasDebt ? <>Debt to repay now: <span className="lmono">{formatUsdg(plan.debtNow)}</span>, rising with interest every second.</> : 'No debt left in this market.'}</p>
        {approves ? <p>Approval requested: <span className="lmono">{formatUsdg(plan.approval)}</span> to Morpho, exact, covering one hour of interest. Morpho takes only what the debt is when the repayment is mined.</p> : null}
        <p>Collateral returned to your wallet: <span className="lmono">{tokenText(s.collateral, m.collateralDecimals)} {m.symbol}</span>.</p>
      </div>
      {short ? (
        <div className="callout callout--warn" role="alert"><IconWarn /><span><strong>Not enough USDG in this wallet.</strong> You need about {formatUsdg(plan.debtNow)} and the wallet holds {formatUsdg(plan.usdgBalance)}. Add USDG, then try again.</span></div>
      ) : null}
      <ol className="steplist" id="cr-repay-steps" aria-live="polite">
        {steps.map((c, i) => {
          const url = c.hash ? explorerTxUrl(c.hash) : null;
          const cls = c.phase === 'mined' ? 'is-done' : c.phase === 'awaiting-signature' || c.phase === 'submitted' ? 'is-run' : undefined;
          const status = c.phase === 'idle' ? 'Wallet' : c.phase === 'failed' ? 'Failed' : c.phase === 'mined' ? 'Done' : c.phase === 'submitted' ? 'Submitted' : 'Sign';
          return <li key={i} className={cls}><i><IconTick /></i><span>{c.label}{url ? <> · <a href={url} target="_blank" rel="noreferrer noopener">transaction</a></> : null}</span><small>{status}</small></li>;
        })}
      </ol>
      {hasDebt && (s.collateral > 0n || approves) ? (
        <div className="callout" role="note"><IconInfo /><span>Each step is a separate signature.{s.collateral > 0n ? ` If you stop after the repayment, the debt is closed and the ${m.symbol} stays in Morpho until you withdraw it.` : ''}{approves ? ` Any approval left after the repayment stays with Morpho and is at most ${formatUsdg(plan.approval - plan.debtNow)}.` : ''}</span></div>
      ) : null}
      {err ? <p className="err" role="alert">{err}</p> : null}
      {done ? (
        <div className="callout" role="status"><IconOk /><span><strong>Position closed.</strong> {hasDebt ? 'The debt is repaid and the' : 'The'} {m.symbol} is back in your wallet.</span></div>
      ) : (
        <div className="lacts">
          <button className="btn btn--sm btn--plain btn--primary" type="button" id="cr-repay-go" disabled={disabled || busy || short} onClick={() => void run()}>
            {busy ? 'Waiting for your wallet' : hasDebt ? 'Repay and withdraw' : 'Withdraw collateral'}
          </button>
          <button className="btn btn--sm btn--plain" type="button" disabled={busy} onClick={onClose}>Cancel</button>
        </div>
      )}
      {done ? <div className="lacts"><button className="btn btn--sm btn--plain" type="button" onClick={onClose}>Close</button></div> : null}
    </div>
  );
}
