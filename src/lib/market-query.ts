/**
 * Marketplace filter state <-> URL query (FR-MKT-05). Unknown or invalid values fall back to the
 * defaults, so a shared link can never put the view into an invalid state.
 */
import {
  DEFAULT_MAX_PRICE,
  MARKET_SORTS,
  USD_DECIMALS,
  defaultMarketFilters,
  parseUnits,
  toFixedUnits,
  type MarketFilters,
  type MarketSort,
} from '@equip-gpu/shared';

/** Lowest maximum price a URL may carry ($0.01); anything below falls back to "Any". */
const MIN_UNITS = parseUnits('0.01', USD_DECIMALS) ?? 0n;
const MAX_QUERY_LENGTH = 40;

export function parseMarketQuery(q: URLSearchParams, knownTypes: readonly string[], knownRegions: readonly string[]): MarketFilters {
  const f = defaultMarketFilters();
  const text = q.get('q');
  if (text) f.query = text.slice(0, MAX_QUERY_LENGTH);
  const vram = Number(q.get('vram'));
  if (Number.isInteger(vram) && vram > 0 && vram <= 1024) f.minVram = vram;
  const gpu = q.get('gpu');
  if (gpu) f.types = gpu.split(',').filter((t) => knownTypes.includes(t));
  const region = q.get('region');
  if (region && knownRegions.includes(region)) f.region = region;
  const max = q.get('max');
  if (max) {
    const v = parseUnits(max, USD_DECIMALS);
    if (v !== null && v >= MIN_UNITS && v <= DEFAULT_MAX_PRICE) f.maxPrice = v;
  }
  if (q.get('avail') === '1') f.availableOnly = true;
  const sort = q.get('sort');
  if (sort && (MARKET_SORTS as readonly string[]).includes(sort)) f.sort = sort as MarketSort;
  return f;
}

export function serializeMarketQuery(f: MarketFilters): string {
  const q = new URLSearchParams();
  if (f.query.trim()) q.set('q', f.query.trim());
  if (f.types.length) q.set('gpu', f.types.join(','));
  if (f.region) q.set('region', f.region);
  if (f.minVram > 0) q.set('vram', String(f.minVram));
  if (f.maxPrice < DEFAULT_MAX_PRICE) q.set('max', toFixedUnits(f.maxPrice, USD_DECIMALS, 1));
  if (f.availableOnly) q.set('avail', '1');
  if (f.sort !== 'price-asc') q.set('sort', f.sort);
  const s = q.toString();
  return s ? `?${s}` : '';
}

/** Label for the max-price output: "Any" at the top of the range, otherwise "≤ $x.xx". */
export const maxPriceLabel = (max: bigint): string => (max >= DEFAULT_MAX_PRICE ? 'Any' : `≤ $${toFixedUnits(max, USD_DECIMALS, 2)}`);

/** Cents. */
const CENT = 10n ** BigInt(USD_DECIMALS - 2);

/**
 * Slider range from the listings on screen: cheapest price rounded down and dearest rounded up to the cent, so every
 * position on the track changes the result (a fixed $0.40 to $6 track left most of it dead for live prices). The top
 * of the track means "Any".
 */
export function priceBounds(prices: readonly bigint[]): { min: bigint; max: bigint } {
  if (!prices.length) return { min: MIN_UNITS, max: DEFAULT_MAX_PRICE };
  let lo = prices[0]!; let hi = prices[0]!;
  for (const p of prices) { if (p < lo) lo = p; if (p > hi) hi = p; }
  const min = (lo / CENT) * CENT;
  const max = ((hi + CENT - 1n) / CENT) * CENT;
  return { min: min < MIN_UNITS ? MIN_UNITS : min, max: max <= min ? min + CENT : max };
}
