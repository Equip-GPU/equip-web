/**
 * Borrow limits shown by the landing credit illustrations. Live mainnet builds use the reviewed Morpho market list
 * (`@equip-gpu/credit/markets/4663.json`): liquidation at the market LLTV and EQUIP's borrow limit of 70 % of LLTV (the
 * API `targetLtvBps` default, `planDirectBorrow`). The highest-LLTV markets are shown and named. Demo builds keep the
 * prototype placeholders (60 % / 75 %).
 */
import markets4663 from '@equip-gpu/credit/markets/4663.json';
import { DEMO_PARAMS } from '@equip-gpu/shared/fixtures';
import { isMainnetSite } from './site-copy';

/** EQUIP lends up to this share of a market's LLTV (bps). */
export const TARGET_OF_LLTV_BPS = 7000n;

export interface CreditRisk {
  maxLtvBps: bigint;
  liquidationBps: bigint;
  /** Collateral symbols of the markets these limits come from; null for the demo placeholders. */
  symbols: string[] | null;
}

function pinned(): CreditRisk | null {
  const list = (markets4663 as { markets?: Array<{ symbol: string; lltv: string }> }).markets ?? [];
  if (!list.length) return null;
  const top = list.reduce((a, m) => (BigInt(m.lltv) > a ? BigInt(m.lltv) : a), 0n);
  const liquidationBps = top / 10n ** 14n;
  const symbols = Array.from(new Set(list.filter((m) => BigInt(m.lltv) === top).map((m) => m.symbol)));
  return { liquidationBps, maxLtvBps: (liquidationBps * TARGET_OF_LLTV_BPS) / 10_000n, symbols };
}

export const creditRisk: CreditRisk = (isMainnetSite ? pinned() : null)
  ?? { maxLtvBps: DEMO_PARAMS.maxLtvBps, liquidationBps: DEMO_PARAMS.liquidationBps, symbols: null };

/** "53.9%" or "60%". */
export const bpsText = (bps: bigint): string => `${(Number(bps) / 100).toFixed(bps % 100n === 0n ? 0 : 1)}%`;
/** CSS left offset for a marker on a 0-100 % bar. */
export const bpsLeft = (bps: bigint): string => `${Number(bps) / 100}%`;
