'use client';
/**
 * Dashboard and history. Wallet GPI and Credit GPI are separate figures and are never summed. Credit
 * shows Morpho positions when the deployment reads credit (OQ-57), each with Repay and withdraw (NC-21) sent from the
 * user's own wallet; otherwise an unavailable notice. EQUIP never repays or withdraws for the user. History rows link
 * to the explorer.
 */
import { useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useConnection } from 'wagmi';
import type { z } from 'zod';
import type { CreditPositionResponse } from '@equip-gpu/shared/api';
import { formatDate, formatUsdg } from '@equip-gpu/shared';
import { IconInfo, IconWarn } from '@/components/primitives/icons';
import { api } from '../api';
import { activeChain, explorerTxUrl } from '../chains';
import { pinnedRegistry } from '../credit';
import { ErrorBox, Loading } from '../common';
import { shortRef } from '../mappers';
import { useSession } from '../session';
import { LiveGate } from '../ui';
import { CreditRepay } from './credit-repay';
import { netCopy } from '@/live/net-copy';

const hoursText = (micro: string): string => `${(Number(BigInt(micro) / 1000n) / 1000).toFixed(1)}`;

/** Unit under a GPI figure, named after the reference GPU the API priced it against (e.g. "A40-hours"). */
function refUnit(ref: { gpu: string }): string { return `${ref.gpu}-hours`; }

export function LiveDashboardView(): ReactNode {
  const session = useSession();
  const gpi = useQuery({ queryKey: ['user', 'gpi'], queryFn: api.gpi, enabled: session.authenticated });
  const credit = useQuery({ queryKey: ['user', 'credit'], queryFn: api.credit, enabled: session.authenticated });
  if (session.resolving) {
    return <section className="view" id="v-dashboard" aria-labelledby="view-title"><Loading label="Loading GPI" /></section>;
  }
  if (!session.authenticated) {
    return <section className="view" id="v-dashboard" aria-labelledby="view-title"><LiveGate title="Connect your wallet to see your GPI." id="dash-gate" /></section>;
  }
  return (
    <section className="view" id="v-dashboard" aria-labelledby="view-title">
      {gpi.isLoading ? <Loading label="Loading GPI" /> : gpi.error ? <ErrorBox error={gpi.error} onRetry={() => void gpi.refetch()} /> : gpi.data ? (
        <div className="dgpi">
          <div className="dgpi__c">
            <div className="gpi__tag"><span className="micro">Your wallet GPI</span><span className="chip chip--hl"><i></i>Estimate</span></div>
            <div className="dgpi__n">{gpi.data.wallet.status === 'available' ? hoursText(gpi.data.wallet.microHours) : 'n/a'}</div>
            <span className="dgpi__u">{gpi.data.wallet.status === 'available' ? `${refUnit(gpi.data.reference)}` : gpi.data.wallet.reason}</span>
          </div>
          <div className="dgpi__c dgpi__c--cr">
            <div className="gpi__tag"><span className="micro">Your credit GPI</span><span className="chip chip--warn"><i></i>{gpi.data.credit.status === 'available' ? 'Estimate' : 'Unavailable'}</span></div>
            <div className="dgpi__n">{gpi.data.credit.status === 'available' ? hoursText(gpi.data.credit.microHours) : 'n/a'}</div>
            <span className="dgpi__u">{gpi.data.credit.status === 'available' ? `${refUnit(gpi.data.reference)} if borrowed (a loan, not a balance)` : gpi.data.credit.reason}</span>
          </div>
          <div className="dgpi__ref">
            {gpi.data.reference.status === 'available'
              ? <>Reference: {gpi.data.reference.gpu} {gpi.data.reference.vramGb} GB at {formatUsdg(BigInt(gpi.data.reference.pricePerHour))} per GPU-hour ({gpi.data.reference.dataSource === 'simulated' ? 'simulated supply' : 'live listing'}). Wallet GPI and credit GPI are never added together.</>
              : <>Reference price unavailable: {gpi.data.reference.reason}.</>}
          </div>
        </div>
      ) : null}
      <section className="card" aria-labelledby="dh-cr" style={{ marginTop: 22 }}>
        <div className="card__h"><h2 id="dh-cr">Credit position</h2><span className="micro">{credit.data?.status === 'available' ? 'Morpho' : 'Unavailable'}</span></div>
        {credit.isLoading ? <Loading label="Loading credit position" /> : credit.error ? <ErrorBox error={credit.error} onRetry={() => void credit.refetch()} />
          : credit.data?.status === 'available' ? <CreditPositions data={credit.data} wrongChain={session.onWrongChain} /> : (
          <div className="callout"><IconInfo /><span><strong>Credit is not available right now.</strong> {credit.data?.status === 'unavailable' ? credit.data.reason : netCopy.creditDisabled} EQUIP requests no authorization over your collateral or debt.</span></div>
        )}
      </section>
    </section>
  );
}

type CreditData = Extract<z.infer<typeof CreditPositionResponse>, { status: 'available' }>;
const marketName = (id: string): string => {
  const sym = pinnedRegistry(activeChain().id)?.markets.find((m) => m.id === id)?.symbol;
  return `${sym ?? 'Market'} ${id.slice(0, 6)}…${id.slice(-4)}`;
};
const hfText = (wad: string | null): string => (wad === null ? 'no debt' : (Number(BigInt(wad) / 10n ** 16n) / 100).toFixed(2));

function CreditPositions({ data, wrongChain }: { data: CreditData; wrongChain: boolean }): ReactNode {
  const { address } = useConnection();
  const [open, setOpen] = useState<string | null>(null);
  const atRisk = data.positions.some((p) => p.healthFactorWad !== null && BigInt(p.healthFactorWad) < 12n * 10n ** 17n);
  return (
    <>
      {data.positions.length ? (
        <table className="tbl">
          <caption className="sr">Morpho positions of this wallet</caption>
          <thead><tr><th scope="col">Market</th><th scope="col" className="r">Collateral value</th><th scope="col" className="r">Debt</th><th scope="col" className="r">Health factor</th><th scope="col" className="r"><span className="sr">Action</span></th></tr></thead>
          <tbody>
            {data.positions.map((p) => (
              <tr key={p.marketId}>
                <td className="m" data-l="Market">{marketName(p.marketId)}</td>
                <td className="m r" data-l="Collateral value">{formatUsdg(BigInt(p.collateralValueUsd6))}</td>
                <td className="m r" data-l="Debt">{formatUsdg(BigInt(p.debtUsd6))}</td>
                <td className="m r" data-l="Health factor">{hfText(p.healthFactorWad)}</td>
                <td className="r" data-l="Action">
                  <button className="btn btn--sm btn--plain btn--ghost" type="button" data-repay={p.marketId} aria-expanded={open === p.marketId} aria-controls="cr-repay"
                    disabled={!address || (open !== null && open !== p.marketId)} onClick={() => setOpen(open === p.marketId ? null : p.marketId)}>
                    {BigInt(p.debtUsd6) > 0n ? 'Repay and withdraw' : 'Withdraw'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : <p className="micro">No collateral or debt in the reviewed Morpho markets for this wallet.</p>}
      {open && address ? <CreditRepay key={open} marketId={open} user={address} disabled={wrongChain} onClose={() => setOpen(null)} /> : null}
      {atRisk ? <div className="callout callout--warn" role="alert" style={{ marginTop: 16 }}><IconWarn /><span><strong>Low health factor.</strong> Below 1.00 the collateral can be liquidated. Repay and withdraw here, or add collateral on Morpho, from your wallet.</span></div> : null}
      <div className="callout" style={{ marginTop: 16 }}><IconInfo /><span>Read from Morpho on {formatDate(Date.parse(data.observedAt))}. The loan is between your wallet and Morpho: EQUIP never holds your collateral or debt. Repay and withdraw sends the calls from your own wallet; EQUIP cannot do it for you.</span></div>
    </>
  );
}

export function LiveHistoryView(): ReactNode {
  const session = useSession();
  const [type, setType] = useState<'all' | 'order' | 'release' | 'refund'>('all');
  const h = useQuery({ queryKey: ['user', 'history', type], queryFn: () => api.history(type), enabled: session.authenticated, refetchInterval: 30_000 });
  let body: ReactNode;
  if (session.resolving) body = <Loading label="Loading history" />;
  else if (!session.authenticated) body = <LiveGate title="Connect your wallet to see your transaction history." />;
  else if (h.isLoading) body = <Loading label="Loading history" />;
  else if (h.error) body = <ErrorBox error={h.error} onRetry={() => void h.refetch()} />;
  else if (!h.data?.items.length) body = <div className="empty"><h2>Nothing here yet.</h2><p>Orders, releases and refunds appear once EQUIP indexes them on-chain.</p></div>;
  else {
    body = (
      <table className="tbl">
        <caption className="sr">{netCopy.historyCaption}</caption>
        <thead><tr><th scope="col">Date</th><th scope="col">Type</th><th scope="col">Reference</th><th scope="col" className="r">Amount</th><th scope="col" className="r">Status</th></tr></thead>
        <tbody>
          {h.data.items.map((e) => {
            const url = e.txHash ? explorerTxUrl(e.txHash) : null;
            return (
              <tr key={e.id}>
                <td className="m" data-l="Date">{formatDate(Date.parse(e.at))}</td>
                <td data-l="Type">{e.type}</td>
                <td className="m" data-l="Reference">{url ? <a href={url} target="_blank" rel="noreferrer noopener">{shortRef(e.orderId)}</a> : shortRef(e.orderId)}</td>
                <td className={`m r${e.type === 'refund' ? ' pos' : ''}`} data-l="Amount">{formatUsdg(BigInt(e.amount))}</td>
                <td className="r" data-l="Status"><span className={`chip${e.status === 'pending' ? ' chip--warn' : ' chip--ok'}`}><i></i>{e.status}</span></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    );
  }
  return (
    <section className="view" id="v-history" aria-labelledby="view-title">
      <p className="vlead">{netCopy.historyLead}</p>
      <div className="mk__bar">
        <div className="seg" role="group" aria-label="Filter by type" hidden={!session.authenticated}>
          {(['all', 'order', 'release', 'refund'] as const).map((t) => <button key={t} type="button" aria-pressed={type === t} onClick={() => setType(t)}>{t === 'all' ? 'All' : `${t[0]!.toUpperCase()}${t.slice(1)}s`}</button>)}
        </div>
      </div>
      {body}
    </section>
  );
}
