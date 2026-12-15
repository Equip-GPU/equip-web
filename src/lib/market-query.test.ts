import { describe, expect, it } from 'vitest';
import { defaultMarketFilters, usd } from '@equip-gpu/shared';
import { maxPriceLabel, parseMarketQuery, priceBounds, serializeMarketQuery } from './market-query';

const TYPES = ['H100', 'A100', 'B200'];
const REGIONS = ['EU-North', 'EU-West'];

describe('marketplace URL state (FR-MKT-05)', () => {
  it('round-trips filters through the query string', () => {
    const f = { query: 'h100', types: ['H100', 'B200'], region: 'EU-West', minVram: 80, maxPrice: usd('3.5'), availableOnly: true, sort: 'vram-desc' as const };
    const q = serializeMarketQuery(f);
    expect(q).toBe('?q=h100&gpu=H100%2CB200&region=EU-West&vram=80&max=3.5&avail=1&sort=vram-desc');
    expect(parseMarketQuery(new URLSearchParams(q), TYPES, REGIONS)).toEqual(f);
  });

  it('omits defaults so the canonical marketplace URL stays clean', () => {
    expect(serializeMarketQuery(defaultMarketFilters())).toBe('');
  });

  it('ignores unknown or out-of-range values', () => {
    const f = parseMarketQuery(new URLSearchParams('gpu=X,H100&region=Mars&max=99&sort=drop&avail=yes&vram=-4'), TYPES, REGIONS);
    expect(f).toEqual({ ...defaultMarketFilters(), types: ['H100'] });
    expect(parseMarketQuery(new URLSearchParams('max=0.001'), TYPES, REGIONS).maxPrice).toBe(defaultMarketFilters().maxPrice);
    expect(parseMarketQuery(new URLSearchParams('max=0.3'), TYPES, REGIONS).maxPrice).toBe(usd('0.3'));
    expect(parseMarketQuery(new URLSearchParams(`q=${'x'.repeat(80)}`), TYPES, REGIONS).query).toHaveLength(40);
  });

  it('fits the slider to the listed prices, to the cent', () => {
    expect(priceBounds([usd('0.3'), usd('0.905'), usd('0.71')])).toEqual({ min: usd('0.3'), max: usd('0.91') });
    expect(priceBounds([usd('0.74')])).toEqual({ min: usd('0.74'), max: usd('0.75') });
    expect(priceBounds([])).toEqual({ min: usd('0.01'), max: usd('6') });
  });

  it('labels the price output', () => {
    expect(maxPriceLabel(usd('6'))).toBe('Any');
    expect(maxPriceLabel(usd('2.3'))).toBe('≤ $2.30');
  });
});
