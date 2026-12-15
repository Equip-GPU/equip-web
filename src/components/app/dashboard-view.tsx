'use client';
/**
 * Dashboard (FR-DSH-01 to FR-DSH-03; DESIGN_SYSTEM.md §6.8). Wallet GPI (solid) and Credit GPI
 * (outlined) are shown side by side and never summed (BR-22); USDG is excluded from Wallet GPI
 * (BR-21). Every figure is simulated demo data until the wallet and lending integrations land.
 */
import Link from 'next/link';
import type { ReactNode } from 'react';
import { useNow } from '@/lib/use-now';
import {
  PAYMENT_METHOD_LABEL,
  borrowCapacity,
  collateralHeadroom,
  formatAmount2,
  formatDate,
  formatHealthFactor,
  formatHours,
  formatPercent,
  formatPrice,
  formatToken,
  formatUsd,
  formatUsdg,
  gpi,
  healthFactor,
  liquidationRisk,
  portfolioValue,
  tokenValueUsd,
  usage,
} from '@equip-gpu/shared';
import { useAccount, useMarket } from '@/services/context';
import { useTween } from '@/components/motion/hooks';
import { Gate } from './gate';
import { historyAmount } from './history-amount';

const HIST_LABEL = { order: 'Order', release: 'Release', refund: 'Refund' } as const;

function GpiNumber({ micro, id }: { micro: bigint | null; id: string }): ReactNode {
  const v = useTween(micro === null ? null : Number(micro) / 1e6, true, 0, true);
  return <div className="dgpi__n" id={id}>{v === null ? 'n/a' : formatHours(BigInt(Math.max(0, Math.round(v * 1e6))))}</div>;
}

export function DashboardView(): ReactNode {
  const account = useAccount();
  const market = useMarket();
  const now = useNow();

  if (!account.wallet.connected) {
    return (
      <section className="view" id="v-dashboard" aria-labelledby="view-title">
        <Gate title="Connect the demo wallet to see your GPI." body="The dashboard reads token balances and your credit position. In this prototype a simulated wallet stands in for both. No real connection is made." id="dash-gate" />
      </section>
    );
  }

  const { params, reference, tokens } = market;
  const b = account.wallet.balances;
  const { collateralUsd: coll, debtUsdg: debt } = account.credit;
  const pv = portfolioValue(b, tokens);
  const cap = borrowCapacity(coll, debt, params.maxLtvBps);
  const hf = healthFactor(coll, debt, params.liquidationBps);
  const risk = liquidationRisk(hf, debt);
  const head = collateralHeadroom(coll, debt, params.liquidationBps);
  const act = account.instances.filter((i) => i.status === 'active' || i.status === 'provisioning');
  const recent = [...account.history].sort((x, y) => y.ts - x.ts).slice(0, 4);

  return (
    <section className="view" id="v-dashboard" aria-labelledby="view-title">
      <div id="dash-body">
        <div className="dgpi">
          <div className="dgpi__c">
            <div className="gpi__tag"><span className="micro">Your wallet GPI</span><span className="chip chip--hl"><i></i>Purchasing power</span></div>
            <GpiNumber micro={gpi(pv, reference.pricePerHour)} id="d-gw" />
            <span className="dgpi__u">{reference.gpu}-hours</span>
            <p>From {formatUsd(pv)} of AI stock tokens, if you swapped them to USDG. Spending this way sells the tokens.</p>
          </div>
          <div className="dgpi__c dgpi__c--cr">
            <div className="gpi__tag"><span className="micro">Your credit GPI</span><span className="chip chip--warn"><i></i>Borrowing capacity · debt</span></div>
            <GpiNumber micro={gpi(cap, reference.pricePerHour)} id="d-gc" />
            <span className="dgpi__u">{reference.gpu}-hours</span>
            <p>From {formatUsdg(cap)} of remaining borrowing capacity. Using it creates debt that accrues interest and can be liquidated.</p>
          </div>
          <div className="dgpi__ref">Reference GPU: {reference.label.replace(/(\d)GB/, '$1 GB')} at {formatPrice(reference.pricePerHour)} per GPU-hour, the cheapest active demo listing. Estimates exclude spread, slippage, interest and fees.</div>
        </div>
        <div className="dash__g">
          <section className="card" aria-labelledby="dh-1">
            <div className="card__h"><h2 id="dh-1">Holdings</h2><span className="micro">Demo prices</span></div>
            <dl className="rows">
              {tokens.map((t) => {
                const bal = b.tokens[t.symbol] ?? 0n;
                return <div key={t.symbol}><dt>{t.symbol} <span className="micro" style={{ marginLeft: 6 }}>Stock token</span></dt><dd>{formatToken(bal)}<small>{formatUsd(tokenValueUsd(bal, t.priceUsd))} · {formatUsd(t.priceUsd)} each</small></dd></div>;
              })}
              <div><dt>USDG <span className="micro" style={{ marginLeft: 6 }}>Stablecoin</span></dt><dd>{formatAmount2(b.usdg)}<small>not counted in wallet GPI</small></dd></div>
              <div className="tot"><dt>AI equity value</dt><dd>{formatUsd(pv)}</dd></div>
            </dl>
          </section>
          <section className="card" aria-labelledby="dh-2">
            <div className="card__h"><h2 id="dh-2">Credit position</h2><span className="micro">Lending protocol · simulated</span></div>
            <div className="hfmini">
              <div><p className="micro" style={{ marginBottom: 10 }}>Health factor</p><output>{formatHealthFactor(hf)}</output></div>
              <span className={`chip chip--${risk.tone}`}><i></i>{risk.label}</span>
            </div>
            <dl className="rows">
              <div><dt>Collateral value</dt><dd>{formatUsd(coll)}</dd></div>
              <div><dt>Outstanding debt</dt><dd>{formatUsdg(debt)}</dd></div>
              <div><dt>Borrowing capacity</dt><dd>{formatUsdg(cap)}<small>at {formatPercent(params.maxLtvBps * 100n, 0)} max LTV</small></dd></div>
              <div><dt>Liquidation threshold</dt><dd>{formatPercent(params.liquidationBps * 100n, 0)}<small>{debt > 0n && hf !== null && hf > 1_000_000n && head !== null ? `collateral can fall ${formatPercent(head, 1)} first` : 'n/a'}</small></dd></div>
            </dl>
          </section>
          <section className="card" aria-labelledby="dh-3">
            <div className="card__h"><h2 id="dh-3">Active instances</h2><Link href="/instances">All instances →</Link></div>
            {act.length ? (
              <ul className="mini">
                {act.slice(0, 4).map((i) => {
                  const u = usage(i, now || i.startedAt, market.hourMs);
                  return <li key={i.id}><b>{i.units}× {i.gpu} · {i.region}</b><span className="v">{i.status === 'active' ? `${u.used} / ${i.hours} h` : 'Starting'}</span><small>{i.id} · {PAYMENT_METHOD_LABEL[i.method]}</small></li>;
                })}
              </ul>
            ) : (
              <p style={{ padding: '18px 0', color: 'var(--text-secondary)' }}>Nothing running. <Link href="/marketplace" style={{ color: 'var(--primary-highlight)', textDecoration: 'underline' }}>Browse the marketplace</Link>.</p>
            )}
          </section>
          <section className="card" aria-labelledby="dh-4">
            <div className="card__h"><h2 id="dh-4">Recent activity</h2><Link href="/history">Full history →</Link></div>
            <ul className="mini">
              {recent.map((h) => (
                <li key={h.id}><b>{HIST_LABEL[h.type]} · {h.ref}</b><span className={`v${h.type === 'refund' ? ' pos' : ''}`}>{historyAmount(h, true)}</span><small>{now ? formatDate(h.ts) : ''} · simulated</small></li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </section>
  );
}
