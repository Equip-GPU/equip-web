'use client';
/**
 * Marketplace view (FR-MKT-01, FR-MKT-02, FR-MKT-05, FR-MKT-06): search by name, filters by GPU type, minimum memory,
 * region or cloud (only when listings differ), maximum price and availability; sorting; reset; empty state. Filter
 * state lives in the URL. The search box and the price slider filter on every keystroke or drag step and write the
 * URL a moment later, so typing and dragging stay smooth. The price track spans the listed prices, to the cent.
 * Every demo listing comes from the catalog service and is labelled as such.
 */
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { DEFAULT_MAX_PRICE, USD_DECIMALS, defaultMarketFilters, filterSkus, parseUnits, toFixedUnits, type MarketFilters, type MarketSort } from '@equip-gpu/shared';
import { useMarket } from '@/services/context';
import { maxPriceLabel, parseMarketQuery, priceBounds, serializeMarketQuery } from '@/lib/market-query';
import { RangeSlider } from '@/components/primitives/range-slider';
import { isLiveData } from '@/lib/public-config';
import { SkuRow } from './sku-row';
import { netCopy } from '@/live/net-copy';

/** Delay before a typed query or a dragged price is written to the URL. */
const URL_DELAY_MS = 250;
const money = (v: bigint): string => `$${toFixedUnits(v, USD_DECIMALS, 2)}`;

export function MarketplaceView(): ReactNode {
  const { skus } = useMarket();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const types = useMemo(() => {
    const vram = new Map<string, number>();
    for (const s of skus) vram.set(s.gpu, Math.max(vram.get(s.gpu) ?? 0, s.vramGb));
    return Array.from(vram, ([gpu, gb]) => ({ gpu, gb }));
  }, [skus]);
  const typeNames = useMemo(() => types.map((t) => t.gpu), [types]);
  const regions = useMemo(() => Array.from(new Set(skus.map((s) => s.region))).sort(), [skus]);
  const vramSteps = useMemo(() => Array.from(new Set(skus.map((s) => s.vramGb))).sort((a, b) => a - b).slice(1), [skus]); // the smallest equals "Any"
  const bounds = useMemo(() => priceBounds(skus.map((s) => s.pricePerHour)), [skus]);
  // Live RunPod listings carry the cloud tier ("Secure Cloud"), not a geographic region.
  const liveList = skus.length > 0 && skus.every((s) => s.source === 'live');
  const f = useMemo(() => parseMarketQuery(new URLSearchParams(params.toString()), typeNames, regions), [params, typeNames, regions]);
  const demo = skus.some((s) => s.source === 'demo');

  // Typed and dragged values apply at once and stay the source for the box and the slider (the URL is written a
  // moment later and may trim the text); Reset clears them.
  const [draftQuery, setDraftQuery] = useState<string | null>(null);
  const [draftPrice, setDraftPrice] = useState<bigint | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const view: MarketFilters = { ...f, query: draftQuery ?? f.query, maxPrice: draftPrice ?? f.maxPrice };
  const rows = useMemo(() => filterSkus(skus, { ...f, query: draftQuery ?? f.query, maxPrice: draftPrice ?? f.maxPrice }), [skus, f, draftQuery, draftPrice]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const update = useCallback((next: MarketFilters) => {
    if (timer.current) { clearTimeout(timer.current); timer.current = null; }
    router.replace(`${pathname}${serializeMarketQuery(next)}`, { scroll: false });
  }, [router, pathname]);
  const later = (next: MarketFilters): void => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => update(next), URL_DELAY_MS);
  };

  const toggleType = (t: string): void => {
    const has = view.types.includes(t);
    update({ ...view, types: has ? view.types.filter((x) => x !== t) : [...view.types, t] });
  };
  const reset = (): void => { setDraftQuery(null); setDraftPrice(null); update(defaultMarketFilters()); };
  const isDefault = serializeMarketQuery(view) === '';

  // Slider: the top of the track is "Any"; anything below is a cap in cents.
  const anyPrice = view.maxPrice >= bounds.max;
  const sliderValue = toFixedUnits(anyPrice ? bounds.max : view.maxPrice < bounds.min ? bounds.min : view.maxPrice, USD_DECIMALS, 2);
  const onPrice = (v: string): void => {
    const p = parseUnits(v, USD_DECIMALS);
    if (p === null) return;
    const next = p >= bounds.max ? DEFAULT_MAX_PRICE : p;
    setDraftPrice(next);
    later({ ...view, maxPrice: next });
  };
  const onQuery = (v: string): void => {
    setDraftQuery(v);
    later({ ...view, query: v });
  };

  return (
    <section className="view" id="v-marketplace" aria-labelledby="view-title">
      <p className="vlead">{isLiveData
        ? netCopy.marketplaceLead
        : 'GPU instances priced per GPU-hour in USDG. Filter, compare and configure. Every listing below is illustrative demo data.'}</p>
      <form className="filters" id="mk-filters" role="search" aria-label="Filter listings" onSubmit={(e) => e.preventDefault()}>
        <div className="filters__top">
          <div className="filters__q">
            <label className="flbl" htmlFor="mk-q">Search</label>
            <input className="fsearch" id="mk-q" type="search" autoComplete="off" spellCheck={false} maxLength={40}
              placeholder={types[0] ? `GPU name, e.g. ${types[0].gpu}` : 'GPU name'} value={view.query} onChange={(e) => onQuery(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Escape' && view.query) { e.preventDefault(); onQuery(''); } }} />
          </div>
          <div>
            <label className="flbl" htmlFor="mk-sort">Sort by</label>
            <select className="sel" id="mk-sort" value={view.sort} onChange={(e) => update({ ...view, sort: e.target.value as MarketSort })}>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
              <option value="vram-desc">Memory: most first</option>
              <option value="avail-desc">Availability: most first</option>
            </select>
          </div>
          <div className="filters__tog">
            <label className="tog">
              <input type="checkbox" id="mk-avail" checked={view.availableOnly} onChange={(e) => update({ ...view, availableOnly: e.target.checked })} />
              <i aria-hidden="true"></i>
              Available now only
            </label>
          </div>
        </div>
        <fieldset>
          <legend>GPU type</legend>
          <div className="tchips" id="mk-types">
            {types.map((t) => (
              <button key={t.gpu} type="button" aria-pressed={view.types.includes(t.gpu)} data-type={t.gpu} onClick={() => toggleType(t.gpu)}>
                {t.gpu}<small>{t.gb} GB</small>
              </button>
            ))}
          </div>
        </fieldset>
        <div className={`filters__row${regions.length > 1 ? ' filters__row--3' : ''}`}>
          <fieldset>
            <legend>Memory</legend>
            <div className="tchips tchips--seg" id="mk-vram">
              <button type="button" aria-pressed={view.minVram === 0} onClick={() => update({ ...view, minVram: 0 })}>Any</button>
              {vramSteps.map((gb) => <button key={gb} type="button" data-vram={gb} aria-pressed={view.minVram === gb} onClick={() => update({ ...view, minVram: view.minVram === gb ? 0 : gb })}>{gb}+ GB</button>)}
            </div>
          </fieldset>
          <div className="filters__pricebox">
            <div className="filters__ph">
              <label className="flbl" htmlFor="mk-price">Max price per GPU-hour</label>
              <output id="mk-price-out" htmlFor="mk-price" aria-live="off">{anyPrice ? 'Any' : maxPriceLabel(view.maxPrice)}</output>
            </div>
            <RangeSlider id="mk-price" min={Number(toFixedUnits(bounds.min, USD_DECIMALS, 2))} max={Number(toFixedUnits(bounds.max, USD_DECIMALS, 2))} step={0.01}
              value={sliderValue} onValue={onPrice} ariaValueText={anyPrice ? 'Any price' : `Up to ${money(view.maxPrice)} per GPU-hour`} />
            <div className="filters__scale" aria-hidden="true"><span>{money(bounds.min)}</span><span>Any</span></div>
          </div>
          {regions.length > 1 ? (
            <div>
              <label className="flbl" htmlFor="mk-region">{liveList ? 'Cloud' : 'Region'}</label>
              <select className="sel" id="mk-region" value={view.region} onChange={(e) => update({ ...view, region: e.target.value })}>
                <option value="">{liveList ? 'All clouds' : 'All regions'}</option>
                {regions.map((r) => <option key={r}>{r}</option>)}
              </select>
            </div>
          ) : null}
        </div>
      </form>
      <div className="mk__bar">
        <p className="micro" id="mk-count" role="status" aria-live="polite">{rows.length} of {skus.length} listing{skus.length === 1 ? '' : 's'}{demo ? (isLiveData ? ' · simulated supply' : ' · demo data') : ''}</p>
        <button className="btn btn--sm btn--plain btn--ghost" type="button" onClick={reset} disabled={isDefault}>Reset filters</button>
      </div>
      <div className="skulist" id="mk-list" hidden={!rows.length}>
        {rows.map((s) => <SkuRow key={s.id} sku={s} variant="app" />)}
      </div>
      <div className="empty" id="mk-empty" hidden={!!rows.length}>
        <h2>No listings match these filters.</h2>
        <p>{view.query.trim()
          ? `Nothing matches "${view.query.trim()}". Check the spelling, or search for a GPU model such as ${types[0]?.gpu ?? 'A40'}.`
          : liveList ? 'Try a higher maximum price, less memory, or include listings that are fully rented or out of stock right now.' : 'Try a higher maximum price, less memory, another region, or include listings that are currently on a waitlist.'}</p>
        <button className="btn btn--sm btn--plain btn--primary" type="button" onClick={reset}>Reset filters</button>
      </div>
    </section>
  );
}
