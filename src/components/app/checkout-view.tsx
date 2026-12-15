'use client';
/**
 * Checkout (FR-CHK-01 to FR-CHK-03, FR-CHK-06, FR-STK-02, FR-STK-04; DESIGN_SYSTEM.md §6.7).
 * Configuration (GPU count, whole-hour duration), payment method panels (AI stocks / USDG /
 * Credit), order summary and blocking reasons. Every step is simulated: nothing is signed,
 * approved, swapped, borrowed or broadcast. Direct stock payment and credit stay distinct.
 */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useReducer, useRef, useState, type ReactNode } from 'react';
import {
  availability,
  formatHealthFactor,
  formatPercent,
  formatPrice,
  formatToken,
  formatUsd,
  formatUsdg,
  liquidationRisk,
  maxUnits,
  validateHours,
  type CreateOrderInput,
  type PaymentMethod,
  type Quote,
  type Sku,
} from '@equip-gpu/shared';
import { useAccount, useMarket, useServices } from '@/services/context';
import { useModal } from '@/components/overlays/modal';
import { useToast } from '@/components/overlays/toast';
import { Arrow, IconInfo, IconTick, IconWarn } from '@/components/primitives/icons';
import { prefersReducedMotion } from '@/components/motion/env';
import { useWalletDialog } from './wallet';
import { InstanceStatusChip } from './status-chip';

const PRESETS: ReadonlyArray<[number, string]> = [[1, '1 h'], [6, '6 h'], [24, '24 h'], [72, '3 d'], [168, '7 d']];

interface Draft { units: number; hours: number; hoursRaw: string; method: PaymentMethod; token: string; slippageBps: bigint; error: string }
type Action =
  | { type: 'units'; delta: number; max: number }
  | { type: 'preset'; hours: number }
  | { type: 'hours'; raw: string; maxHours: number }
  | { type: 'method'; method: PaymentMethod }
  | { type: 'token'; token: string }
  | { type: 'slip'; bps: bigint }
  | { type: 'restore'; draft: Draft }
  | { type: 'ordered' };

export function checkoutReducer(d: Draft, a: Action): Draft {
  switch (a.type) {
    case 'units': return { ...d, units: Math.min(Math.max(1, d.units + a.delta), Math.max(1, a.max)) };
    case 'preset': return { ...d, hours: a.hours, hoursRaw: String(a.hours), error: '' };
    case 'hours': {
      const v = validateHours(a.raw, a.maxHours);
      return { ...d, hoursRaw: a.raw, hours: v.hours ?? d.hours, error: v.error };
    }
    case 'method': return { ...d, method: a.method };
    case 'token': return { ...d, token: a.token };
    case 'slip': return { ...d, slippageBps: a.bps };
    case 'restore': return a.draft;
    case 'ordered': return { ...d, units: 1 };
  }
}

export const initialDraft = (token: string): Draft => ({ units: 1, hours: 24, hoursRaw: '24', method: 'stocks', token, slippageBps: 100n, error: '' });

const STORAGE_KEY = 'equip-checkout-draft';
const bpsLabel = (bps: bigint): string => `${Number(bps) / 100}%`;

function MethodPanel({ q, draft, dispatch, tokens, credit, aprBps, spreadBps }: {
  q: Quote; draft: Draft; dispatch: (a: Action) => void; tokens: readonly string[];
  credit: { collateralUsd: bigint; debtUsdg: bigint }; aprBps: bigint; spreadBps: bigint;
}): ReactNode {
  if (q.method === 'stocks') {
    return (
      <>
        <div className="rowf">
          <div>
            <span className="lbl" style={{ display: 'block', font: '600 .875rem/1.3 var(--font-body)', marginBottom: 10 }}>Pay with token</span>
            <div className="seg" role="group" aria-label="Stock token">
              {tokens.map((t) => <button key={t} type="button" data-tok={t} aria-pressed={draft.token === t} onClick={() => dispatch({ type: 'token', token: t })}>{t}</button>)}
            </div>
          </div>
          <div>
            <span className="lbl" style={{ display: 'block', font: '600 .875rem/1.3 var(--font-body)', marginBottom: 10 }}>Slippage limit</span>
            <div className="seg" role="group" aria-label="Slippage limit">
              {[50n, 100n, 200n].map((b) => <button key={String(b)} type="button" data-slip={bpsLabel(b)} aria-pressed={draft.slippageBps === b} onClick={() => dispatch({ type: 'slip', bps: b })}>{bpsLabel(b)}</button>)}
            </div>
          </div>
        </div>
        <dl className="rows">
          <div><dt>{q.token} demo price</dt><dd>{formatUsd(q.tokenPrice)}</dd></div>
          <div><dt>Estimated tokens swapped</dt><dd>{formatToken(q.tokensIn)} {q.token}<small>includes {formatPercent(spreadBps * 100n, 2)} swap spread</small></dd></div>
          <div><dt>Maximum tokens pulled</dt><dd>{formatToken(q.maxTokensIn)} {q.token}<small>at your {bpsLabel(draft.slippageBps)} slippage limit · unused tokens returned</small></dd></div>
          <div><dt>Demo wallet balance</dt><dd>{formatToken(q.balance)} {q.token}</dd></div>
        </dl>
        <div className="callout callout--warn"><IconWarn /><span><strong>Your tokens are sold.</strong> Paying with a stock token swaps it to USDG. You will no longer hold the tokens you spend, and the swap may be taxable. Refunds are always in USDG.</span></div>
      </>
    );
  }
  if (q.method === 'usdg') {
    return (
      <>
        <dl className="rows">
          <div><dt>Demo wallet balance</dt><dd>{formatUsdg(q.balance)}</dd></div>
          <div><dt>Balance after this order</dt><dd>{q.ok ? formatUsdg(q.balanceAfter) : 'n/a'}</dd></div>
        </dl>
        <div className="callout"><IconInfo /><span><strong>Direct payment.</strong> USDG moves from your wallet into escrow. No swap and no slippage; unused hours are refunded in USDG.</span></div>
      </>
    );
  }
  const risk = liquidationRisk(q.hfAfter, q.debtAfter);
  return (
    <>
      <dl className="rows">
        <div><dt>Collateral value</dt><dd>{formatUsd(credit.collateralUsd)}<small>stock tokens in lending protocol (simulated)</small></dd></div>
        <div><dt>Borrowing capacity now</dt><dd>{formatUsdg(q.capacityBefore)}</dd></div>
        <div><dt>Capacity after this order</dt><dd>{q.ok ? formatUsdg(q.capacityAfter) : 'n/a'}</dd></div>
        <div><dt>Debt after this order</dt><dd>{formatUsdg(q.debtAfter)}<small>was {formatUsdg(credit.debtUsdg)}</small></dd></div>
        <div><dt>Health factor after</dt><dd>{formatHealthFactor(q.hfAfter)} <span className={`chip chip--${risk.tone}`} style={{ marginLeft: 8 }}><i></i>{risk.label}</span><small>was {formatHealthFactor(q.hfBefore)} · liquidatable below 1.00</small></dd></div>
        <div><dt>Borrow rate</dt><dd>{formatPercent(aprBps * 100n, 2)} APR<small>variable · set by the lending protocol · placeholder</small></dd></div>
      </dl>
      <div className="callout callout--warn"><IconWarn /><span><strong>This is a loan.</strong> You keep your stock tokens as collateral, but you owe the borrowed USDG plus interest. If collateral value falls far enough, the lending protocol can liquidate it.</span></div>
    </>
  );
}

function PayingSteps({ steps, onDone }: { steps: string[]; onDone: () => void }): ReactNode {
  // `started` counts steps that have begun; the step at started-1 is running, earlier ones are done.
  const [started, setStarted] = useState(1);
  const done = useRef(onDone);
  const fired = useRef(false);
  useEffect(() => {
    if (started > steps.length) {
      if (!fired.current) { fired.current = true; done.current(); }
      return;
    }
    const t = setTimeout(() => setStarted((n) => n + 1), prefersReducedMotion() ? 120 : 620);
    return () => clearTimeout(t);
  }, [started, steps.length]);
  return (
    <>
      <p className="micro">Simulated order</p>
      <h2 id="modal-title">Running a simulated checkout</h2>
      <p>Each step below is mocked. <strong style={{ color: 'var(--text-primary)' }}>Nothing is signed or broadcast.</strong></p>
      <ol className="steplist" id="pay-steps">
        {steps.map((t, k) => (
          <li key={k} className={k < started - 1 ? 'is-done' : k === started - 1 ? 'is-run' : undefined}>
            <i><IconTick /></i><span>{t}</span><small>Simulated</small>
          </li>
        ))}
      </ol>
    </>
  );
}

export function CheckoutView({ skuId }: { skuId: string }): ReactNode {
  const router = useRouter();
  const market = useMarket();
  const account = useAccount();
  const services = useServices();
  const modal = useModal();
  const toast = useToast();
  const openWallet = useWalletDialog();
  const sku: Sku | undefined = market.skus.find((s) => s.id === skuId);
  const firstToken = market.tokens[0]?.symbol ?? 'ANT';
  const [draft, dispatch] = useReducer(checkoutReducer, firstToken, initialDraft);
  const restored = useRef(false);

  // Prototype behaviour: unknown or sold-out listings go back to the marketplace.
  useEffect(() => { if (!sku || sku.available <= 0) router.replace('/marketplace'); }, [sku, router]);

  // Restore and persist the draft for this listing (survives a reload, ARCHITECTURE.md §4.4).
  useEffect(() => {
    if (restored.current) return;
    restored.current = true;
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as { skuId: string; d: Omit<Draft, 'slippageBps'> & { slippageBps: string } };
      if (saved.skuId === skuId) dispatch({ type: 'restore', draft: { ...saved.d, slippageBps: BigInt(saved.d.slippageBps) } });
    } catch { /* ignore malformed drafts */ }
  }, [skuId]);
  useEffect(() => {
    try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ skuId, d: { ...draft, slippageBps: draft.slippageBps.toString() } })); } catch { /* storage unavailable */ }
  }, [draft, skuId]);

  if (!sku) return null;
  const maxU = maxUnits(sku, market.params);
  const units = Math.min(draft.units, maxU);
  const input: CreateOrderInput = { skuId: sku.id, units, hours: draft.hours, method: draft.method, token: draft.token, slippageBps: draft.slippageBps };
  const q = services.account.quote(input);
  if (!q) return null;
  const av = availability(sku);
  const connected = account.wallet.connected;
  const blocked = !!draft.error || (connected && !q.ok);
  const why = draft.error || (connected && !q.ok ? q.reason : '');

  const runPay = (): void => {
    const live = services.account.quote(input);
    if (draft.error || !live || !live.ok) return;
    const steps = [
      live.method === 'stocks' ? `Swap quote locked for ${formatToken(live.tokensIn)} ${live.token}` : live.method === 'credit' ? 'Borrowing capacity checked' : 'USDG balance checked',
      'Wallet signature',
      `Escrow order created for ${formatUsdg(live.subtotal)}`,
      `Provisioning requested from ${sku.provider}`,
    ];
    modal.open(<PayingSteps steps={steps} onDone={() => {
      const { instance: inst } = services.account.createOrder(input);
      dispatch({ type: 'ordered' });
      modal.lock(false);
      modal.open(
        <>
          <p className="micro">Simulated order · {inst.id}</p>
          <h2 id="modal-title">Simulated order created.</h2>
          <p>No transaction was sent and no funds moved. In the real product this is where your instance would start provisioning and credentials would be delivered encrypted to your key.</p>
          <dl className="rows" style={{ marginTop: 14 }}>
            <div><dt>Instance</dt><dd>{inst.units}× {inst.gpu} {inst.vramGb} GB · {inst.hours} h</dd></div>
            <div><dt>Escrowed</dt><dd>{formatUsdg(inst.total)}</dd></div>
            <div><dt>Paid with</dt><dd>{inst.method === 'stocks' ? `≈ ${formatToken(inst.tokensSpent)} ${inst.token}` : inst.method === 'credit' ? `Credit · ${formatUsdg(inst.total)} borrowed` : formatUsdg(inst.total)}</dd></div>
            <div><dt>Status</dt><dd><InstanceStatusChip status="provisioning" /></dd></div>
          </dl>
          <div className="modal__acts">
            <Link className="btn btn--plain btn--ghost" href="/marketplace" onClick={modal.close}>Back to marketplace</Link>
            <Link className="btn btn--plain btn--primary" href="/instances" onClick={modal.close} data-autofocus>View instance</Link>
          </div>
        </>,
      );
      toast(`Simulated order ${inst.id}`, 'Demo balances updated. Nothing was sent on-chain.', 'ok');
    }} />);
    modal.lock(true);
  };

  const pay = q.method === 'stocks'
    ? <div><dt>You pay</dt><dd>≈ {formatToken(q.tokensIn)} {q.token}<small>max {formatToken(q.maxTokensIn)} {q.token} at {bpsLabel(draft.slippageBps)} slippage</small></dd></div>
    : q.method === 'usdg'
      ? <div><dt>You pay</dt><dd>{formatUsdg(q.subtotal)}</dd></div>
      : <div><dt>You borrow</dt><dd>{formatUsdg(q.subtotal)}<small>repayable to the lending protocol, with interest</small></dd></div>;

  return (
    <section className="view" id="v-checkout" aria-labelledby="view-title">
      <Link className="back" href="/marketplace">← All listings</Link>
      <div className="co">
        <div className="co__l">
          <div className="co__sku" id="co-sku">
            <div>{sku.source === 'demo' ? <span className="chip chip--warn"><i></i>Demo listing</span> : null}</div>
            <h2>{sku.gpu}<small>{sku.vramGb} GB · {sku.region}</small></h2>
            <dl className="co__specs">
              <div><dt>Price</dt><dd>{formatPrice(sku.pricePerHour)} / GPU-hr</dd></div>
              <div><dt>vCPU · RAM</dt><dd>{sku.vcpu} · {sku.ramGb} GB</dd></div>
              <div><dt>Storage</dt><dd>{sku.disk}</dd></div>
              <div><dt>Network</dt><dd>{sku.network}</dd></div>
              <div><dt>Provider</dt><dd>{sku.provider}</dd></div>
              <div><dt>Availability</dt><dd><span className="avail" data-s={av.kind}>{sku.available}/{sku.total} <em>{av.label}</em></span></dd></div>
            </dl>
          </div>
          <fieldset className="co__blk">
            <legend>1 · Configuration</legend>
            <div className="co__cfg">
              <div>
                <span className="lbl" id="co-gpus-l">GPUs</span>
                <div className="stepper" role="group" aria-labelledby="co-gpus-l">
                  <button type="button" aria-label="Fewer GPUs" disabled={units <= 1} onClick={() => dispatch({ type: 'units', delta: -1, max: maxU })}>−</button>
                  <output id="co-gpus" aria-live="polite">{units}</output>
                  <button type="button" aria-label="More GPUs" disabled={units >= maxU} onClick={() => dispatch({ type: 'units', delta: 1, max: maxU })}>+</button>
                </div>
              </div>
              <div>
                <span className="lbl" id="co-dur-l">Rental duration</span>
                <div className="co__dur">
                  <div className="seg" role="group" aria-labelledby="co-dur-l" id="co-presets">
                    {PRESETS.map(([h, label]) => <button key={h} type="button" data-h={h} aria-pressed={!draft.error && draft.hours === h} onClick={() => dispatch({ type: 'preset', hours: h })}>{label}</button>)}
                  </div>
                  <label className="hoursinp">
                    <span className="sr">Custom hours</span>
                    <input id="co-hours" type="number" inputMode="numeric" min="1" max={market.params.maxOrderHours} step="1" value={draft.hoursRaw} aria-invalid={draft.error ? 'true' : 'false'} aria-describedby="co-hours-err" onChange={(e) => dispatch({ type: 'hours', raw: e.target.value, maxHours: market.params.maxOrderHours })} />
                    <span>hours</span>
                  </label>
                </div>
                <p className="err" id="co-hours-err" role="alert">{draft.error}</p>
              </div>
            </div>
          </fieldset>
          <fieldset className="co__blk">
            <legend>2 · Payment method</legend>
            <div className="pm" role="radiogroup" aria-label="Payment method">
              {([
                ['stocks', 'AI stocks', 'Swap a stock token to USDG in the same transaction.', 'Asset is sold'],
                ['usdg', 'USDG', 'Pay the listed price directly. No swap.', 'Direct'],
                ['credit', 'Credit', 'Borrow USDG against stock-token collateral.', 'Debt · liquidation risk'],
              ] as const).map(([m, b, em, small]) => (
                <label key={m} className="pm__o" data-m={m}>
                  <input type="radio" name="pm" value={m} checked={draft.method === m} onChange={() => dispatch({ type: 'method', method: m })} />
                  <span><b>{b}</b><em>{em}</em><small>{small}</small></span>
                </label>
              ))}
            </div>
            <div className="co__method" id="co-method">
              <MethodPanel q={q} draft={draft} dispatch={dispatch} tokens={market.tokens.map((t) => t.symbol)} credit={account.credit} aprBps={market.params.borrowAprBps} spreadBps={market.params.swapSpreadBps} />
            </div>
          </fieldset>
        </div>
        <aside className="co__r" aria-label="Order summary">
          <div className="sum" id="co-sum">
            <h2>Order summary</h2>
            <dl className="rows">
              <div><dt>Instance</dt><dd>{sku.gpu} {sku.vramGb} GB<small>{sku.region} · {sku.provider}</small></dd></div>
              <div><dt>Quantity × duration</dt><dd>{units} GPU{units > 1 ? 's' : ''} × {draft.hours} h</dd></div>
              <div><dt>Rate</dt><dd>{formatPrice(sku.pricePerHour)} / GPU-hr</dd></div>
              {q.method === 'stocks' ? <div><dt>Swap spread</dt><dd>≈ {formatUsdg(q.spread)}<small>{formatPercent(market.params.swapSpreadBps * 100n, 2)} · paid in {q.token}, on top of the order</small></dd></div> : null}
              <div><dt>Protocol fee</dt><dd>Included<small>{formatPercent(market.params.feeBps * 100n, 1)} ({formatUsdg(q.fee)}) comes out of the provider&apos;s payout. It is not added to your total</small></dd></div>
              <div className="tot"><dt>Escrowed for this order</dt><dd id="co-total">{formatUsdg(q.subtotal)}</dd></div>
              {pay}
            </dl>
            {why ? <div className="callout callout--bad" id="co-why" role="alert"><IconWarn /><span>{why}</span></div> : null}
            {!connected
              ? <button className="btn btn--primary btn--block" type="button" onClick={() => openWallet()}>Connect demo wallet <Arrow /></button>
              : <button className="btn btn--primary btn--block" type="button" disabled={blocked} aria-describedby={blocked ? 'co-why' : undefined} onClick={runPay}>Simulate order <Arrow /></button>}
            <p className="sum__fine">Simulation only. Nothing is signed or broadcast and no funds move. All figures are demo data.</p>
          </div>
        </aside>
      </div>
    </section>
  );
}
