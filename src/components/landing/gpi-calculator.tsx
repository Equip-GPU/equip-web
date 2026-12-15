'use client';
/**
 * Public GPU Power Index calculator (FR-GPI-01, FR-GPI-05, FR-GPI-07; DESIGN_SYSTEM.md §6.9).
 * Wallet GPI and Credit GPI are computed separately with exact arithmetic and are never summed;
 * the lattice only uses the combined size to choose its drawing scale. "Copy result" and
 * "Download card" run entirely in the browser: no share URL, no wallet data (CF-05). "Share on X" (FR-GPI-06, OQ-24
 * option 2, behind NEXT_PUBLIC_GPI_SHARE) opens an X post with a link that carries only the shown numbers.
 */
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  LATTICE_CELLS,
  USD_DECIMALS,
  formatHours,
  gpi,
  gpiEquivalence,
  latticeFill,
  parseUnits,
  toFixedUnits,
  type ReferenceGpu,
} from '@equip-gpu/shared';
import { Arrow } from '@/components/primitives/icons';
import { RangeSlider } from '@/components/primitives/range-slider';
import { useAnnouncement, useTween } from '@/components/motion/hooks';
import { hasMotion } from '@/components/motion/env';
import { useToast } from '@/components/overlays/toast';
import { WORDMARK_PATH } from '@/components/brand/logo';
import { publicConfig } from '@/lib/public-config';
import { siteCopy } from '@/lib/site-copy';
import { gpiShareQuery } from '@/lib/gpi-share';

/** Field value as USD base units; empty, invalid or negative input counts as zero (prototype `numVal`). */
const usdValue = (raw: string): bigint => {
  const v = parseUnits(raw, USD_DECIMALS);
  return v !== null && v > 0n ? v : 0n;
};
/** Reference price; null when not a positive number. */
const priceValue = (raw: string): bigint | null => {
  const v = parseUnits(raw, USD_DECIMALS);
  return v !== null && v > 0n ? v : null;
};
const microToNumber = (v: bigint | null): number | null => (v === null ? null : Number(v) / 1e6);
const fmtTween = (v: number | null): string => (v === null ? 'n/a' : formatHours(BigInt(Math.max(0, Math.round(v * 1e6)))));

export function GpiCalculator({ references }: { references: readonly ReferenceGpu[] }): ReactNode {
  const toast = useToast();
  const [portfolio, setPortfolio] = useState('1030');
  const [credit, setCredit] = useState('450');
  const [refGpu, setRefGpu] = useState(references[0]?.gpu ?? 'H100');
  // Live builds price the references from real listings; demo builds keep labeled demo prices.
  const livePrices = references.length > 0 && references.every((r) => r.source === 'live');
  const priceNote = livePrices ? 'listing price' : 'demo price';
  const [price, setPrice] = useState(references[0] ? toFixedUnits(references[0].pricePerHour, USD_DECIMALS, 2) : '2.50');
  const [lit, setLit] = useState(false);
  const [ready, setReady] = useState(false);
  const [entrance, setEntrance] = useState(0);
  const lattice = useRef<HTMLDivElement>(null);

  const priceUnits = priceValue(price);
  const wallet = priceUnits === null ? null : gpi(usdValue(portfolio), priceUnits);
  const creditGpi = priceUnits === null ? null : gpi(usdValue(credit), priceUnits);
  const fill = useMemo(() => (wallet === null || creditGpi === null ? null : latticeFill(wallet, creditGpi)), [wallet, creditGpi]);

  const tw = useTween(microToNumber(wallet), true, entrance);
  const tc = useTween(microToNumber(creditGpi), true, entrance);
  const announce = useAnnouncement(
    wallet === null || creditGpi === null
      ? ''
      : `Wallet GPI ${formatHours(wallet)} ${refGpu}-hours of estimated purchasing power. Credit GPI ${formatHours(creditGpi)} ${refGpu}-hours of borrowing capacity.`,
  );

  // Entrance: cells light in a sweep and the two readouts count up once.
  useEffect(() => {
    const el = lattice.current;
    if (!el) return;
    // Without motion the lattice is always drawn (the hidden state only applies under `.motion`).
    if (!hasMotion() || !('IntersectionObserver' in window)) return;
    let t: ReturnType<typeof setTimeout> | undefined;
    const io = new IntersectionObserver((es) => {
      if (!es[0]?.isIntersecting) return;
      io.disconnect();
      setLit(true);
      setEntrance((k) => k + 1);
      t = setTimeout(() => setReady(true), 1500);
    }, { threshold: 0.35 });
    io.observe(el);
    return () => { io.disconnect(); if (t) clearTimeout(t); };
  }, []);

  const onRef = (gpu: string): void => {
    const r = references.find((x) => x.gpu === gpu);
    setRefGpu(gpu);
    if (r) setPrice(toFixedUnits(r.pricePerHour, USD_DECIMALS, 2));
  };

  const snapshot = (): { name: string; price: string; w: string; c: string } | null => {
    if (priceUnits === null || wallet === null || creditGpi === null) return null;
    return { name: refGpu, price: toFixedUnits(priceUnits, USD_DECIMALS, 2), w: formatHours(wallet), c: formatHours(creditGpi) };
  };

  const copy = (): void => {
    const s = snapshot();
    if (!s) { toast('Nothing to copy yet', 'Enter an hourly price greater than zero first.', 'warn'); return; }
    const text = `My GPU Power Index (EQUIP${publicConfig.dataMode === 'mock' ? ' prototype' : ''}, estimate from ${priceNote}s)\n` +
      `Wallet GPI: ${s.w} ${s.name}-hours of purchasing power\n` +
      `Credit GPI: ${s.c} ${s.name}-hours of borrowing capacity (debt)\n` +
      `Reference GPU: ${s.name} at $${s.price} per hour. Fees, swap spread, slippage and borrowing costs not included.`;
    const done = (): void => toast('GPI result copied', 'Plain text, with no link and no wallet data.', 'ok');
    const fail = (): void => toast('Copy is not available here', 'Your browser blocked clipboard access. Select the numbers and copy them manually.', 'warn');
    const legacy = (): void => {
      try {
        const ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-999px;top:0';
        document.body.appendChild(ta); ta.select();
        const ok = document.execCommand('copy');
        ta.remove();
        if (ok) done(); else fail();
      } catch { fail(); }
    };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done, legacy); else legacy();
  };

  const card = (): void => {
    const s = snapshot();
    if (!s) { toast('Nothing to export yet', 'Enter an hourly price greater than zero first.', 'warn'); return; }
    try {
      const c = document.createElement('canvas');
      c.width = 1200; c.height = 630;
      const x = c.getContext('2d');
      if (!x) throw new Error('Canvas unavailable');
      const g = x.createLinearGradient(0, 0, 1200, 630);
      g.addColorStop(0, '#010101'); g.addColorStop(0.2, '#091016'); g.addColorStop(0.45, '#182835'); g.addColorStop(0.7, '#2F526E'); g.addColorStop(1, '#467AA2');
      x.fillStyle = g; x.fillRect(0, 0, 1200, 630);
      x.save(); x.translate(72, 70); x.scale(1.5, 1.5); x.strokeStyle = '#FBFBF9'; x.lineWidth = 2.5; x.stroke(new Path2D(WORDMARK_PATH)); x.restore();
      const cs = getComputedStyle(document.documentElement);
      const mono = cs.getPropertyValue('--font-mono').trim() || '"IBM Plex Mono", Menlo, Consolas, monospace';
      const sans = cs.getPropertyValue('--font-body').trim() || '"Manrope", system-ui, Arial, sans-serif';
      x.textBaseline = 'alphabetic'; x.fillStyle = '#B4C5D2'; x.font = `500 22px ${mono}`; x.fillText('GPU Power Index', 800, 92);
      x.fillStyle = '#FBFBF9'; x.font = `600 26px ${sans}`; x.fillText('Wallet GPI', 72, 222); x.fillText('Credit GPI', 640, 222);
      x.font = `500 150px ${mono}`; x.fillText(s.w, 66, 372);
      x.strokeStyle = '#9FC5DF'; x.lineWidth = 2; x.strokeText(s.c, 634, 372);
      x.fillStyle = '#9FC5DF'; x.font = `500 26px ${mono}`; x.fillText(`${s.name}-hours`, 72, 420); x.fillText(`${s.name}-hours`, 640, 420);
      x.fillStyle = '#B4C5D2'; x.font = `400 21px ${sans}`; x.fillText('Estimated purchasing power', 72, 462); x.fillText('Borrowing capacity, which is debt', 640, 462);
      x.fillStyle = 'rgba(159,197,223,.3)'; x.fillRect(72, 510, 1056, 1);
      x.fillStyle = '#B4C5D2'; x.font = `400 19px ${sans}`;
      x.fillText(`Estimate at ${s.name} $${s.price} per hour, ${priceNote}. Fees, swap spread, slippage and borrowing costs not included.`, 72, 552);
      x.fillText(siteCopy.gpiCardFine, 72, 582);
      c.toBlob((b) => {
        if (!b) { toast('Could not create the image', 'Use Copy result instead.', 'warn'); return; }
        const a = document.createElement('a');
        const u = URL.createObjectURL(b);
        a.href = u; a.download = 'equip-gpi.png'; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(u), 2000);
        toast('GPI card downloaded', 'A 1200 by 630 image generated in your browser.', 'ok');
      }, 'image/png');
    } catch {
      toast('Could not create the image', 'Use Copy result instead.', 'warn');
    }
  };

  const share = (): void => {
    if (priceUnits === null || wallet === null || creditGpi === null) { toast('Nothing to share yet', 'Enter an hourly price greater than zero first.', 'warn'); return; }
    const p = toFixedUnits(priceUnits, USD_DECIMALS, 2);
    const url = `${window.location.origin}/gpi/share?${gpiShareQuery({ w: wallet, c: creditGpi, g: refGpu, p })}`;
    const text = `My GPU Power Index on EQUIP: ${formatHours(wallet)} ${refGpu}-hours. Estimate from ${priceNote}s.`;
    window.open(`https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`, '_blank', 'noopener,noreferrer');
  };

  const unit = `${refGpu}-hours`;
  const cells = Array.from({ length: LATTICE_CELLS }, (_, k) => {
    if (!fill) return '';
    return k < fill.walletCells ? 'w' : k < fill.walletCells + fill.creditCells ? 'c' : '';
  });
  const scaleLabel = fill ? `1 cell = ${fill.scale.toLocaleString('en-US')} ${refGpu}-hour${fill.scale === 1 ? '' : 's'}` : '';

  return (
    <>
      <div className="gpi__reads" data-sc="">
        <div className="gpi__read gpi__read--wallet">
          <div className="gpi__tag"><b>Wallet GPI</b><span className="tag">Estimated purchasing power</span></div>
          <div className="gpi__val">
            <output className="gpi__num" id="gpi-wallet" htmlFor="gpi-portfolio gpi-price" aria-live="off">{priceUnits === null ? 'n/a' : fmtTween(tw)}</output>
            <span className="gpi__unit" data-gpi-unit="">{unit}</span>
          </div>
          <p>What your AI stock tokens could buy <strong>if you swapped them to USDG</strong>. Paying this way sells the tokens you spend.</p>
          <p className="gpi__eq" id="gpi-wallet-eq">{gpiEquivalence(wallet, refGpu)}</p>
        </div>
        <div className="gpi__read gpi__read--credit">
          <div className="gpi__tag"><b>Credit GPI</b><span className="tag tag--warn">Borrowing capacity, which is debt</span></div>
          <div className="gpi__val">
            <output className="gpi__num" id="gpi-creditout" htmlFor="gpi-credit gpi-price" aria-live="off">{priceUnits === null ? 'n/a' : fmtTween(tc)}</output>
            <span className="gpi__unit" data-gpi-unit="">{unit}</span>
          </div>
          <p>What you could rent on credit while keeping your tokens as collateral. <strong>This is a loan</strong>: it accrues interest, and collateral can be liquidated if its value falls.</p>
          <p className="gpi__eq" id="gpi-credit-eq">{gpiEquivalence(creditGpi, refGpu)}</p>
        </div>
      </div>
      <p className="sr" id="gpi-live" role="status" aria-live="polite">{announce}</p>
      <div className={`lattice${lit ? ' is-lit' : ''}${ready ? ' is-ready' : ''}`} id="gpi-lattice" aria-hidden="true" ref={lattice}>
        {cells.map((c, i) => <i key={i} className={c || undefined} style={{ '--n': i }}></i>)}
      </div>
      <div className="gpi__legend"><span><i></i>Wallet GPI</span><span><i className="c"></i>Credit GPI</span><span id="gpi-scale">{scaleLabel}</span></div>

      <form className="gpi__form" id="gpi-form" noValidate onSubmit={(e) => e.preventDefault()}>
        <div className="field">
          <div className="field__top"><label htmlFor="gpi-portfolio">Portfolio value</label><span className="hint">USD value of your AI stock tokens</span></div>
          <div className="inp"><span aria-hidden="true">$</span><input id="gpi-portfolio" type="number" inputMode="decimal" min="0" max="10000000" step="10" value={portfolio} onChange={(e) => setPortfolio(e.target.value)} autoComplete="off" /></div>
          <RangeSlider min={0} max={25000} step={10} value={portfolio} onValue={setPortfolio} ariaLabel="Portfolio value slider" />
        </div>
        <div className="field">
          <div className="field__top"><label htmlFor="gpi-price">Reference GPU hourly price</label><span className="hint">Demo prices, editable</span></div>
          <div className="gpi__ref">
            <select className="sel" id="gpi-ref" aria-label="Reference GPU" value={refGpu} onChange={(e) => onRef(e.target.value)}>
              {references.map((r) => <option key={r.gpu} value={r.gpu}>{r.label}</option>)}
            </select>
            <div className="inp"><span aria-hidden="true">$</span><input id="gpi-price" type="number" inputMode="decimal" min="0.05" max="1000" step="0.05" value={price} onChange={(e) => setPrice(e.target.value)} autoComplete="off" aria-describedby="gpi-price-err" /><span aria-hidden="true">/hr</span></div>
          </div>
          <p className="hint" id="gpi-price-err" role="status" style={priceUnits === null ? { color: 'var(--danger)' } : undefined}>{priceUnits === null ? 'Enter an hourly price greater than zero.' : ''}</p>
        </div>
        <div className="field">
          <div className="field__top"><label htmlFor="gpi-credit">Available borrowing capacity</label><span className="hint">USDG you could still borrow</span></div>
          <div className="inp"><span aria-hidden="true">$</span><input id="gpi-credit" type="number" inputMode="decimal" min="0" max="10000000" step="10" value={credit} onChange={(e) => setCredit(e.target.value)} autoComplete="off" /></div>
          <RangeSlider min={0} max={15000} step={10} value={credit} onValue={setCredit} ariaLabel="Borrowing capacity slider" />
        </div>
      </form>

      <div className="gpi__foot">
        <div className="gpi__formula">
          <div><b>Wallet GPI</b> = portfolio value ÷ reference GPU hourly price</div>
          <div><b>Credit GPI</b> = available borrowing capacity ÷ reference GPU hourly price</div>
          <div>Estimates from {priceNote}s. Fees, swap spread, slippage and borrowing costs are not included. <Link className="ulink" href="/docs/gpi">How GPI is calculated</Link></div>
        </div>
        <div className="gpi__cta">
          <button className="btn btn--sm btn--plain btn--ghost" type="button" onClick={copy}>Copy result</button>
          <button className="btn btn--sm btn--plain btn--ghost" type="button" onClick={card}>Download card</button>
          {publicConfig.gpiShare ? <button className="btn btn--sm btn--plain btn--ghost" type="button" onClick={share}>Share on X</button> : null}
          <Link className="btn btn--sm btn--steel" href="/marketplace">Spend it on compute <Arrow /></Link>
        </div>
      </div>
    </>
  );
}
