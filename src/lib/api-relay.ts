/**
 * Same-origin API relay with the edge geo signer (FR-GEO-01, ADR-25). The browser calls
 * `https://equipgpu.com/api/v1/...`; this relay forwards the request to the API origin and attaches
 * `x-equip-geo-country`, `x-equip-geo-region`, `x-equip-geo-ts` and `x-equip-geo-sig` =
 * base64url(HMAC-SHA256(secret, `${country}.${region}.${ts}`)), the v2 format `verifyGeo` checks in
 * `apps/api/src/plugins/auth.ts`. The region is the ISO 3166-2 region part from `x-vercel-ip-country-region`
 * (empty when unknown), so the API can block sanctioned regions that have no country code of their own.
 *
 * Trust rules:
 * - The country comes only from the hosting platform header (`x-vercel-ip-country`), and only when running on
 *   Vercel, which sets that header itself. Outside Vercel nothing is signed, so the API fails closed.
 * - Geo headers sent by the client are never forwarded. Only an allowlist of request headers is forwarded.
 * - Client IP (M-F-07): the platform `x-forwarded-for` (Vercel sets it and drops client copies) is sent as
 *   `x-equip-client-ip` with `x-equip-ip-sig` = HMAC(secret, `ip.${ip}.${ts}`), because the API host's edge
 *   overwrites `x-forwarded-for` with the relay's egress IP. Without it all relay users would share one rate limit.
 * - Paths containing dot segments (plain or percent-encoded) are refused before forwarding.
 * - No secret, cookie value or signature is logged.
 */

export interface RelayEnv {
  /** API origin, for example `https://api.equipgpu.com`. */
  upstream: string | undefined;
  /** Shared with the API (`EDGE_HEADER_HMAC_SECRET`). */
  secret: string | undefined;
  /** True only on Vercel, where `x-vercel-ip-country` is set by the platform. */
  trustPlatformGeo: boolean;
}

const FORWARD_REQUEST = ['accept', 'content-type', 'cookie', 'x-csrf-token', 'idempotency-key', 'x-correlation-id', 'origin', 'user-agent'] as const;
const DROP_RESPONSE = new Set(['content-encoding', 'content-length', 'transfer-encoding', 'connection', 'keep-alive', 'set-cookie']);
const UPSTREAM_TIMEOUT_MS = 25_000;

function base64url(bytes: Uint8Array): string {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function hmacB64(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return base64url(new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(message))));
}

/** v2 signature over `${country}.${region}.${ts}` (region may be empty). */
export function signGeo(secret: string, country: string, region: string, ts: string): Promise<string> {
  return hmacB64(secret, `${country}.${region}.${ts}`);
}

/** Client IP signature over `ip.${ip}.${ts}`, checked by `clientIp` in the API. */
export function signIp(secret: string, ip: string, ts: string): Promise<string> {
  return hmacB64(secret, `ip.${ip}.${ts}`);
}

const IP_RE = /^[0-9a-fA-F:.]{2,45}$/;

function problem(status: number, title: string): Response {
  return new Response(JSON.stringify({ type: 'about:blank', title, status, code: status === 404 ? 'NOT_FOUND' : 'UPSTREAM_UNAVAILABLE', errors: [] }), {
    status,
    headers: { 'content-type': 'application/problem+json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

/** Client IP as reported by the platform (first `x-forwarded-for` entry), used by the API rate limiter. */
function clientIp(h: Headers): string | null {
  const first = h.get('x-forwarded-for')?.split(',')[0]?.trim();
  return first || h.get('x-real-ip');
}

export async function relay(req: Request, env: RelayEnv, fetchImpl: typeof fetch = fetch, now: () => number = Date.now): Promise<Response> {
  const url = new URL(req.url);
  const path = url.pathname.replace(/^\/api(?=\/)/, '');
  if (!path.startsWith('/v1/') || /(^|\/)(\.|%2e){1,2}(\/|$)/i.test(path)) return problem(404, 'Not found');
  if (!env.upstream) return problem(503, 'API relay is not configured');

  const headers = new Headers();
  for (const name of FORWARD_REQUEST) {
    const v = req.headers.get(name);
    if (v !== null) headers.set(name, v);
  }
  const ip = clientIp(req.headers);
  if (ip) headers.set('x-forwarded-for', ip);

  const ts = String(now());
  const country = env.trustPlatformGeo ? req.headers.get('x-vercel-ip-country')?.toUpperCase() : undefined;
  if (env.secret && env.trustPlatformGeo && ip && IP_RE.test(ip)) {
    headers.set('x-equip-client-ip', ip);
    headers.set('x-equip-geo-ts', ts);
    headers.set('x-equip-ip-sig', await signIp(env.secret, ip, ts));
  }
  if (env.secret && country && /^[A-Z]{2}$/.test(country)) {
    const rawRegion = req.headers.get('x-vercel-ip-country-region')?.toUpperCase() ?? '';
    const region = /^[A-Z0-9]{1,3}$/.test(rawRegion) ? rawRegion : '';
    headers.set('x-equip-geo-country', country);
    headers.set('x-equip-geo-region', region);
    headers.set('x-equip-geo-ts', ts);
    headers.set('x-equip-geo-sig', await signGeo(env.secret, country, region, ts));
  }

  const method = req.method.toUpperCase();
  let upstream: Response;
  try {
    upstream = await fetchImpl(new URL(`${path}${url.search}`, env.upstream), {
      method,
      headers,
      body: method === 'GET' || method === 'HEAD' ? undefined : await req.arrayBuffer(),
      redirect: 'manual',
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
  } catch {
    return problem(502, 'API unreachable');
  }

  const out = new Headers();
  upstream.headers.forEach((v, k) => { if (!DROP_RESPONSE.has(k) && !k.startsWith('access-control-')) out.set(k, v); });
  for (const c of upstream.headers.getSetCookie()) out.append('set-cookie', c);
  return new Response(method === 'HEAD' ? null : upstream.body, { status: upstream.status, headers: out });
}
