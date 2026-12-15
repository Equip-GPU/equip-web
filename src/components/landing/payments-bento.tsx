'use client';
/**
 * Payment methods bento (DESIGN_SYSTEM.md §7.1 section 4): demo swap quote, USDG duration rail
 * and the credit vault preview. All figures are illustrative and computed exactly from demo
 * prices and placeholder parameters (spread 0.30%); borrow and liquidation limits come from `creditRisk` (pinned Morpho
 * markets in live builds, 60% / 75% placeholders in demo builds).
 */
import { useState, type ReactNode } from 'react';
import {
  formatAmount2,
  formatHealthFactor,
  formatPercent,
  formatPrice,
  formatToken,
  formatUsdg,
  tokensForUsd,
  vaultPreview,
} from '@equip-gpu/shared';
import { RangeSlider } from '@/components/primitives/range-slider';
import { useMarket } from '@/services/context';
import { bpsLeft, bpsText, creditRisk } from '@/lib/credit-risk';

export function PaymentsBento(): ReactNode {
  const market = useMarket();
  const { tokens, reference, params } = market;
  const [token, setToken] = useState(tokens[0]?.symbol ?? 'ANT');
  const [hours, setHours] = useState(12);
  const [borrowed, setBorrowed] = useState(30);

  const t = tokens.find((x) => x.symbol === token) ?? tokens[0];
  const swapUsd = reference.pricePerHour * 100n;
  const swapTokens = t ? tokensForUsd(swapUsd, t.priceUsd, params.swapSpreadBps) : 0n;
  const spreadLabel = formatPercent(params.swapSpreadBps * 100n, 2);
  const railTotal = reference.pricePerHour * BigInt(hours);
  const vault = vaultPreview(borrowed, creditRisk.liquidationBps, creditRisk.maxLtvBps);
  const maxText = bpsText(creditRisk.maxLtvBps);
  const liqText = bpsText(creditRisk.liquidationBps);

  return (
    <div className="bento">
      <article className="bp bp--a" data-sc="" aria-labelledby="bp-a-h">
        <div className="bp__top"><span className="tag">Asset is swapped, so you sell it</span></div>
        <h3 id="bp-a-h">Pay with AI stocks</h3>
        <p className="bp__p">Check out with a stock token. It is swapped to USDG inside the same transaction, so the provider is always paid in stable dollars.</p>
        <svg className="swapfig" viewBox="0 0 620 250" fill="none" role="img" aria-label="Diagram: a stock token passes through the pay router and becomes USDG">
          <g stroke="#9FC5DF" strokeOpacity=".28">
            <circle cx="104" cy="125" r="84"></circle>
            <circle cx="104" cy="125" r="66" strokeDasharray="1 6"></circle>
          </g>
          <circle cx="104" cy="125" r="52" fill="#203646" stroke="#9FC5DF"></circle>
          <circle cx="104" cy="125" r="40" stroke="#9FC5DF" strokeOpacity=".4"></circle>
          <text id="swap-ticker" x="104" y="131" textAnchor="middle" fontSize="19" fontWeight="500" fill="#FBFBF9">{token}</text>
          <text x="104" y="232" textAnchor="middle" fontSize="10" fill="#8398AA" className="lb">AI STOCK TOKEN</text>
          <g stroke="#9FC5DF" strokeWidth="1.2">
            <path className="flow" d="M158 97 C 220 97, 240 113, 292 113"></path>
            <path className="flow" d="M160 125 H 292"></path>
            <path className="flow" d="M158 153 C 220 153, 240 137, 292 137"></path>
            <path className="flow out" d="M330 113 C 380 113, 390 62, 446 62"></path>
            <path className="flow out" d="M330 119 C 384 119, 392 94, 446 94"></path>
            <path className="flow out" d="M330 125 H 446"></path>
            <path className="flow out" d="M330 131 C 384 131, 392 158, 446 158"></path>
            <path className="flow out" d="M330 137 C 380 137, 390 190, 446 190"></path>
          </g>
          <rect x="292" y="34" width="38" height="182" rx="19" fill="#091016" stroke="#FBFBF9"></rect>
          <path d="M311 60v130" stroke="#9FC5DF" strokeOpacity=".5" strokeDasharray="2 5"></path>
          <text x="311" y="232" textAnchor="middle" fontSize="10" fill="#8398AA" className="lb">PAY ROUTER</text>
          <g fill="#FBFBF9">
            <rect x="446" y="52" width="150" height="20"></rect>
            <rect x="446" y="84" width="150" height="20"></rect>
            <rect x="446" y="115" width="150" height="20"></rect>
            <rect x="446" y="148" width="150" height="20"></rect>
            <rect x="446" y="180" width="96" height="20"></rect>
          </g>
          <rect x="446.5" y="180.5" width="149" height="19" stroke="#9FC5DF" strokeOpacity=".5"></rect>
          <text x="521" y="232" textAnchor="middle" fontSize="10" fill="#8398AA" className="lb">USDG → ESCROW</text>
        </svg>
        <div className="bp__quote">
          <div className="seg" role="group" aria-label="Choose a stock token (illustrative tickers)" id="swap-seg">
            {tokens.map((t) => (
              <button key={t.symbol} type="button" aria-pressed={token === t.symbol} data-token={t.symbol} onClick={() => setToken(t.symbol)}>{t.symbol}</button>
            ))}
          </div>
          <output id="swap-out" aria-live="polite">
            {formatToken(swapTokens)} {token} → {formatAmount2(swapUsd)} USDG
            <small>Demo quote · 100 {reference.gpu}-hours · {spreadLabel} spread</small>
          </output>
        </div>
        <p className="bp__foot">You give up the tokens you spend. Unused tokens and USDG are returned in the same transaction. Swapping an asset may be a taxable event where you live.</p>
      </article>
      <article className="bp bp--b light" data-sc="" aria-labelledby="bp-b-h">
        <div className="bp__top"><span className="tag">No swap, no slippage</span></div>
        <h3 id="bp-b-h">Pay with USDG</h3>
        <p className="bp__p">Already holding USDG? Pay the listed hourly price directly into escrow. Nothing is converted.</p>
        <div className="rail" aria-hidden="true">
          <div className="rail__ticks" id="rail-ticks">
            {Array.from({ length: 24 }, (_, i) => <i key={i} className={i < hours ? 'on' : undefined} style={{ '--n': i }}></i>)}
          </div>
          <div className="rail__base"></div>
          <div className="rail__lbl">
            <span>0 h</span>
            <span>Duration</span>
            <span>24 h</span>
          </div>
        </div>
        <div className="bp__calc">
          <div className="stepper" role="group" aria-label="Rental hours">
            <button type="button" data-rail="-1" aria-label="Fewer hours" disabled={hours <= 1} onClick={() => setHours((h) => Math.max(1, h - 1))}>−</button>
            {' '}
            <output id="rail-h" aria-live="polite">{hours} h</output>
            {' '}
            <button type="button" data-rail="1" aria-label="More hours" disabled={hours >= 24} onClick={() => setHours((h) => Math.min(24, h + 1))}>+</button>
          </div>
          <div>
            <output className="t" id="rail-total">{formatUsdg(railTotal)}</output>
            <small>{hours} h × {formatPrice(reference.pricePerHour)} · {reference.gpu} demo price</small>
          </div>
        </div>
        <p className="bp__foot">What you pay is what is escrowed. Unused hours are refunded in USDG if you stop early.</p>
      </article>
      <article className="bp bp--c" data-sc="" aria-labelledby="bp-c-h"><div className="bp__cols">
          <div>
            <div className="bp__top"><span className="tag tag--warn">Debt with liquidation risk</span></div>
            <h3 id="bp-c-h">GPU on Credit</h3>
            <p className="bp__p">Keep your stock tokens as collateral in an external lending protocol and borrow USDG to pay for compute. You keep the position, and you take on a loan.</p>
            <ol className="risklist">
              <li><span>Interest accrues on what you borrow, at a rate set by the lending protocol, not by EQUIP.</span></li>
              <li><span>If your collateral falls in value, your health factor falls with it.</span></li>
              <li><span>Below a health factor of 1.00 the collateral can be liquidated by the lending protocol.</span></li>
            </ol>
          </div>
          <div className="vault">
            <div className="vault__hf">
              <div>
                <p className="micro" style={{ marginBottom: "10px" }}>Health factor</p>
                <output id="vault-hf" className="mono" aria-live="off">{formatHealthFactor(vault.hf6)}</output>
              </div>
              <span className={`chip chip--${vault.tone}`} id="vault-state"><i></i>{vault.label}</span>
            </div>
            <div className="ltvbar" id="vault-bar" data-state={vault.tone} aria-hidden="true" style={{ '--v': borrowed / 100 }}>
              <div className="ltvbar__fill"></div>
              <div className="ltvbar__m" style={{ left: bpsLeft(creditRisk.maxLtvBps) }}><span>Max {maxText}</span></div>
              <div className="ltvbar__m ltvbar__m--liq" style={{ left: bpsLeft(creditRisk.liquidationBps) }}><span>Liq. {liqText}</span></div>
            </div>
            <div className="field">
              <div className="field__top">
                <label htmlFor="vault-rng">Borrowed, as a share of collateral value</label>
                <output className="mono" id="vault-pct">{borrowed}%</output>
              </div>
              <RangeSlider id="vault-rng" min={1} max={85} step={1} value={borrowed} onValue={(v) => setBorrowed(Number(v))} surface="#0c151c" ariaValueText={`${borrowed}% borrowed, health factor ${formatHealthFactor(vault.hf6)}`} />
            </div>
            <p className="vault__note">{creditRisk.symbols
              ? `Illustrative, with the ${creditRisk.symbols.join(', ')} markets on Morpho: EQUIP lends up to ${maxText} and Morpho liquidates at ${liqText}. Other stock markets liquidate earlier. Drag past ${maxText} to see what a falling collateral price does to an existing loan.`
              : `Illustrative: maximum borrow ${maxText}, liquidation threshold ${liqText}. Drag past ${maxText} to see what a falling collateral price does to an existing loan.`}</p>
          </div>
        </div></article>
    </div>
  );
}
