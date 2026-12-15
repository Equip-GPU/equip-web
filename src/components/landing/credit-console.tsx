'use client';
/**
 * Credit position preview (landing GPU on Credit console). Illustrative model only:
 * HF = collateral × liquidation threshold ÷ debt, capacity = collateral × max LTV − debt, with a
 * collateral price shock. Exact arithmetic. Thresholds come from `creditRisk`: the pinned Morpho markets in live
 * builds, the prototype presentation rules in demo builds (BR-18).
 */
import { useState, type ReactNode } from 'react';
import type { ReferenceGpu } from '@equip-gpu/shared';
import {
  USD_DECIMALS,
  borrowCapacity,
  collateralHeadroom,
  formatHealthFactor,
  formatHours,
  formatPercent,
  formatUsd,
  gpi,
  healthFactor,
  liquidationRisk,
  loanToValue,
  mulDiv,
  parseUnits,
} from '@equip-gpu/shared';
import { RangeSlider } from '@/components/primitives/range-slider';
import { useAnnouncement } from '@/components/motion/hooks';
import { useMarket } from '@/services/context';
import { bpsLeft, bpsText, creditRisk } from '@/lib/credit-risk';

const usdValue = (raw: string): bigint => {
  const v = parseUnits(raw, USD_DECIMALS);
  return v !== null && v > 0n ? v : 0n;
};

/** `reference` overrides the demo reference GPU with a real listing in live builds (developer decision 2026-12-09). */
export function CreditConsole({ reference: liveRef }: { reference?: ReferenceGpu } = {}): ReactNode {
  const { params: marketParams, reference: demoRef } = useMarket();
  const reference = liveRef ?? demoRef;
  // Live builds: the pinned Morpho LLTV and EQUIP's 70 %-of-LLTV limit; demo builds: the prototype placeholders.
  const params = { ...marketParams, maxLtvBps: creditRisk.maxLtvBps, liquidationBps: creditRisk.liquidationBps };
  const [coll, setColl] = useState('5000');
  const [debt, setDebt] = useState('1200');
  const [shock, setShock] = useState(0);

  const collateral = mulDiv(usdValue(coll), BigInt(100 - shock), 100n);
  const debtUnits = usdValue(debt);
  const hasDebt = debtUnits > 0n;
  const capacity = borrowCapacity(collateral, debtUnits, params.maxLtvBps);
  const hf6 = healthFactor(collateral, debtUnits, params.liquidationBps);
  const risk = liquidationRisk(hf6, debtUnits);
  const ltv = loanToValue(collateral, debtUnits);
  const hfText = hasDebt ? formatHealthFactor(hf6) : '∞';

  let message: string;
  if (!hasDebt) message = 'No outstanding debt, so there is nothing to liquidate. Borrowing capacity is fully available.';
  else if (hf6 !== null && hf6 < 1_000_000n) message = 'Debt exceeds the liquidation threshold. A position in this state can be liquidated by the lending protocol.';
  else {
    const head = collateralHeadroom(collateral, debtUnits, params.liquidationBps) ?? 0n;
    message = `Collateral can fall a further ${formatPercent(head, 1)} before this position becomes liquidatable.${capacity <= 0n ? ' No borrowing capacity remains.' : ''}`;
  }
  const hfForGauge = hf6 === null ? 3 : Number(hf6) / 1e6;
  const gaugeX = Math.min(1, Math.max(0, hfForGauge / 3)) * 100;
  const bulletD = ltv === null ? 1 : Math.min(1, Math.max(0, Number(ltv) / 1e6));
  const announce = useAnnouncement(`Health factor ${hasDebt ? hfText : 'not applicable'}. ${risk.label}. Borrowing capacity ${formatUsd(capacity)}.`);

  return (
    <div className="console" data-sc="">
      <div className="console__bar">
        <div className="l"><b>Credit position preview</b></div>
        <span className="tag tag--warn">Simulation, not your account</span>
      </div>
      <div className="console__body">
        <form className="console__ctl" id="credit-form" noValidate onSubmit={(e) => e.preventDefault()}>
          <div className="field">
            <div className="field__top">
              <label htmlFor="cr-coll">Collateral deposited</label>
              <span className="hint">Stock tokens, USD value</span>
            </div>
            <div className="inp">
              <span aria-hidden="true">$</span>
              <input id="cr-coll" type="number" inputMode="decimal" min="0" max="1000000" step="50" value={coll} onChange={(e) => setColl(e.target.value)} />
            </div>
            <RangeSlider min={0} max={20000} step={50} value={coll} onValue={setColl} ariaLabel="Collateral slider" />
          </div>
          <div className="field">
            <div className="field__top">
              <label htmlFor="cr-debt">Outstanding debt</label>
              <span className="hint">USDG borrowed</span>
            </div>
            <div className="inp">
              <span aria-hidden="true">$</span>
              <input id="cr-debt" type="number" inputMode="decimal" min="0" max="1000000" step="50" value={debt} onChange={(e) => setDebt(e.target.value)} />
            </div>
            <RangeSlider min={0} max={12000} step={50} value={debt} onValue={setDebt} ariaLabel="Debt slider" />
          </div>
          <div className="field">
            <div className="field__top">
              <label htmlFor="cr-shock">Collateral price shock</label>
              <output className="mono" id="cr-shock-out">{shock ? `−${shock}%` : '0%'}</output>
            </div>
            <RangeSlider id="cr-shock" min={0} max={70} step={1} value={shock} onValue={(v) => setShock(Number(v))} />
            <p className="hint">Stress-test: how the position looks if collateral falls by this much.</p>
          </div>
          <div className="console__params">
            <div>
              {creditRisk.symbols ? 'Max borrow (EQUIP limit)' : 'Max borrow (LTV)'}{' '}
              <b>{bpsText(creditRisk.maxLtvBps)}</b>
            </div>
            <div>
              {creditRisk.symbols ? 'Liquidation (Morpho LLTV)' : 'Liquidation threshold'}{' '}
              <b>{bpsText(creditRisk.liquidationBps)}</b>
            </div>
            <div>
              Reference GPU{' '}
              <b>{reference.gpu} · {formatUsd(reference.pricePerHour)}/hr</b>
            </div>
          </div>
        </form>
        <div className="console__main">
          <p className="sr" id="cr-live" role="status" aria-live="polite">{announce}</p>
          <div className="hf">
            <div className="hf__row">
              <div>
                <p className="micro" style={{ marginBottom: "14px" }}>Health factor</p>
                <output className="hf__num" id="cr-hf" aria-live="off">{hfText}</output>
              </div>
              <div className="hf__msg">
                <span className={`chip chip--${risk.tone}`} id="cr-risk-chip"><i></i>{risk.label}</span>
                <p id="cr-risk-msg">{message}</p>
              </div>
            </div>
            <div className="gauge" role="img" aria-label={`Health factor ${hasDebt ? hfText : 'not applicable'}, ${risk.label}`} id="cr-gauge">
              <div className="gauge__m" id="cr-gauge-m" style={{ '--x': `${gaugeX.toFixed(2)}%` }}></div>
              <div className="gauge__track">
                <i></i>
                <i></i>
                <i></i>
                <i></i>
              </div>
              <div className="gauge__lbl">
                <span>{"< 1.00 Liquidatable"}</span>
                <span>At risk</span>
                <span>Caution</span>
                <span>{"> 2.00 Comfortable"}</span>
              </div>
            </div>
          </div>
          <dl className="kpis">
            <div className="kpi">
              <dt>Collateral value</dt>
              <dd id="cr-k-coll">
                {formatUsd(collateral)}
                <small>after price shock</small>
              </dd>
            </div>
            <div className="kpi">
              <dt>Borrowing capacity</dt>
              <dd id="cr-k-cap" data-tone={capacity > 0n ? undefined : 'warn'}>
                {formatUsd(capacity)}
                <small>remaining, at {bpsText(params.maxLtvBps)} LTV</small>
              </dd>
            </div>
            <div className="kpi">
              <dt>Credit GPI</dt>
              <dd id="cr-k-gpi">
                {formatHours(gpi(capacity, reference.pricePerHour))}
                <small>{reference.gpu}-hours on credit</small>
              </dd>
            </div>
            <div className="kpi">
              <dt>Outstanding debt</dt>
              <dd id="cr-k-debt">
                {formatUsd(debtUnits)}
                <small>accrues interest</small>
              </dd>
            </div>
          </dl>
          <div className="bullet">
            <p className="micro">Debt against collateral value</p>
            <div className="bullet__bar" id="cr-bullet" aria-hidden="true" style={{ '--d': bulletD.toFixed(4) }}>
              <div className="bullet__debt"></div>
              <div className="bullet__m" style={{ left: bpsLeft(creditRisk.maxLtvBps) }}><span>Max</span></div>
              <div className="bullet__m bullet__m--liq" style={{ left: bpsLeft(creditRisk.liquidationBps) }}><span>Liq.</span></div>
            </div>
            <div className="bullet__key">
              <span id="cr-ltv">Current LTV {ltv === null ? 'n/a' : formatPercent(ltv, 1)}</span>
              <span>Max borrow {bpsText(creditRisk.maxLtvBps)}</span>
              <span>Liquidation {bpsText(creditRisk.liquidationBps)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
