/**
 * GPI share link (FR-GPI-06, OQ-24 option 2, CF-05). The link carries only the numbers the user chose to share:
 * Wallet GPI and Credit GPI in micro-hours, the reference GPU and its hourly price. Never a wallet address,
 * balance or any account data. Parsed strictly; anything else is rejected.
 */
export interface GpiShare {
  /** Wallet GPI in micro-hours. */
  w: bigint;
  /** Credit GPI in micro-hours. */
  c: bigint;
  /** Reference GPU, for example `H100`. */
  g: string;
  /** Reference hourly price in USD, for example `2.50`. */
  p: string;
}

const MICRO = /^[0-9]{1,16}$/;
const GPU = /^[A-Z0-9]{2,8}$/;
const PRICE = /^[0-9]{1,4}(\.[0-9]{1,2})?$/;

type Params = Record<string, string | string[] | undefined> | URLSearchParams;

const get = (p: Params, k: string): string | undefined => {
  const v = p instanceof URLSearchParams ? p.get(k) ?? undefined : p[k];
  return typeof v === 'string' ? v : undefined;
};

export function parseGpiShare(params: Params): GpiShare | null {
  const w = get(params, 'w');
  const c = get(params, 'c');
  const g = get(params, 'g');
  const p = get(params, 'p');
  if (!w || !c || !g || !p || !MICRO.test(w) || !MICRO.test(c) || !GPU.test(g) || !PRICE.test(p)) return null;
  if (Number(p) <= 0) return null;
  return { w: BigInt(w), c: BigInt(c), g, p };
}

export function gpiShareQuery(s: GpiShare): string {
  return new URLSearchParams({ w: s.w.toString(), c: s.c.toString(), g: s.g, p: s.p }).toString();
}
