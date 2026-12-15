// @vitest-environment node
import { createHmac } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { relay, signGeo, signIp } from './api-relay';

const SECRET = 'test-secret-0123456789abcdef0123456789abcdef';
const env = { upstream: 'https://api.example.test', secret: SECRET, trustPlatformGeo: true };
const NOW = 1_796_400_000_000;

function upstreamOk(extra: Record<string, string> = {}): typeof fetch {
  return vi.fn(async () => {
    const h = new Headers({ 'content-type': 'application/json', 'access-control-allow-origin': 'https://x.test', ...extra });
    h.append('set-cookie', '__Host-equip_session=abc; Path=/; HttpOnly; Secure; SameSite=Lax');
    return new Response('{"ok":true}', { status: 200, headers: h });
  }) as unknown as typeof fetch;
}

const sentHeaders = (f: typeof fetch): Headers => (vi.mocked(f).mock.calls[0]![1]!.headers as Headers);

describe('edge geo signer (FR-GEO-01)', () => {
  it('matches the API verifier v2 format: base64url(HMAC-SHA256(secret, country.region.ts))', async () => {
    const expected = createHmac('sha256', SECRET).update(`UA.43.${NOW}`).digest().toString('base64url');
    await expect(signGeo(SECRET, 'UA', '43', String(NOW))).resolves.toBe(expected);
  });

  it('signs the platform region, and an empty region when it is missing or malformed', async () => {
    for (const [given, sent] of [['43', '43'], [undefined, ''], ['bad-region', '']] as const) {
      const f = upstreamOk();
      const headers: Record<string, string> = { 'x-vercel-ip-country': 'UA' };
      if (given !== undefined) headers['x-vercel-ip-country-region'] = given;
      await relay(new Request('https://equipgpu.com/api/v1/eligibility', { headers }), env, f, () => NOW);
      const h = sentHeaders(f);
      expect(h.get('x-equip-geo-region')).toBe(sent);
      expect(h.get('x-equip-geo-sig')).toBe(createHmac('sha256', SECRET).update(`UA.${sent}.${NOW}`).digest().toString('base64url'));
    }
  });

  it('signs the platform country and forwards to the API path without the /api prefix', async () => {
    const f = upstreamOk();
    const req = new Request('https://equipgpu.com/api/v1/eligibility?x=1', { headers: { 'x-vercel-ip-country': 'id', 'x-forwarded-for': '203.0.113.7, 10.0.0.1', cookie: 'a=b' } });
    const res = await relay(req, env, f, () => NOW);
    expect(String(vi.mocked(f).mock.calls[0]![0])).toBe('https://api.example.test/v1/eligibility?x=1');
    const h = sentHeaders(f);
    expect(h.get('x-equip-geo-country')).toBe('ID');
    expect(h.get('x-equip-geo-ts')).toBe(String(NOW));
    expect(h.get('x-equip-geo-region')).toBe('');
    expect(h.get('x-equip-geo-sig')).toBe(createHmac('sha256', SECRET).update(`ID..${NOW}`).digest().toString('base64url'));
    expect(h.get('x-forwarded-for')).toBe('203.0.113.7');
    expect(h.get('cookie')).toBe('a=b');
    expect(res.status).toBe(200);
    expect(res.headers.getSetCookie()).toHaveLength(1);
    expect(res.headers.get('access-control-allow-origin')).toBeNull();
  });

  it('never forwards client-supplied geo headers', async () => {
    const f = upstreamOk();
    const req = new Request('https://equipgpu.com/api/v1/eligibility', { headers: { 'x-equip-geo-country': 'SG', 'x-equip-geo-ts': String(NOW), 'x-equip-geo-sig': 'forged' } });
    await relay(req, { ...env, trustPlatformGeo: false }, f, () => NOW);
    const h = sentHeaders(f);
    expect(h.get('x-equip-geo-country')).toBeNull();
    expect(h.get('x-equip-geo-sig')).toBeNull();
  });

  it('does not sign outside the platform, without a secret, or for an invalid country', async () => {
    for (const [e, country] of [[{ ...env, trustPlatformGeo: false }, 'ID'], [{ ...env, secret: undefined }, 'ID'], [env, 'XX1']] as const) {
      const f = upstreamOk();
      await relay(new Request('https://equipgpu.com/api/v1/eligibility', { headers: { 'x-vercel-ip-country': country } }), e, f, () => NOW);
      expect(sentHeaders(f).get('x-equip-geo-sig')).toBeNull();
    }
  });

  it('forwards the POST body and method', async () => {
    const f = upstreamOk();
    await relay(new Request('https://equipgpu.com/api/v1/auth/nonce', { method: 'POST', body: '{"a":1}', headers: { 'content-type': 'application/json', origin: 'https://equipgpu.com' } }), env, f, () => NOW);
    const init = vi.mocked(f).mock.calls[0]![1]!;
    expect(init.method).toBe('POST');
    expect(new TextDecoder().decode(init.body as ArrayBuffer)).toBe('{"a":1}');
    expect((init.headers as Headers).get('origin')).toBe('https://equipgpu.com');
  });

  it('refuses paths outside /v1 and fails closed when not configured or unreachable', async () => {
    const f = upstreamOk();
    expect((await relay(new Request('https://equipgpu.com/api/readyz'), env, f)).status).toBe(404);
    expect((await relay(new Request('https://equipgpu.com/api/v1/x'), { ...env, upstream: undefined }, f)).status).toBe(503);
    const broken = vi.fn(async () => { throw new Error('down'); }) as unknown as typeof fetch;
    expect((await relay(new Request('https://equipgpu.com/api/v1/x'), env, broken)).status).toBe(502);
    expect(f).not.toHaveBeenCalled();
  });
  it('signs the platform client IP for the API rate limiter (M-F-07), never outside the platform', async () => {
    const f = upstreamOk();
    await relay(new Request('https://equipgpu.com/api/v1/auth/nonce', { headers: { 'x-forwarded-for': '203.0.113.7, 10.0.0.1', 'x-equip-client-ip': '1.1.1.1' } }), env, f, () => NOW);
    const h = sentHeaders(f);
    expect(h.get('x-equip-client-ip')).toBe('203.0.113.7');
    expect(h.get('x-equip-ip-sig')).toBe(createHmac('sha256', SECRET).update(`ip.203.0.113.7.${NOW}`).digest().toString('base64url'));
    await expect(signIp(SECRET, '203.0.113.7', String(NOW))).resolves.toBe(h.get('x-equip-ip-sig'));
    for (const [e, xff] of [[{ ...env, trustPlatformGeo: false }, '203.0.113.7'], [{ ...env, secret: undefined }, '203.0.113.7'], [env, 'not-an-ip!']] as const) {
      const g = upstreamOk();
      await relay(new Request('https://equipgpu.com/api/v1/x', { headers: { 'x-forwarded-for': xff, 'x-equip-client-ip': '1.1.1.1', 'x-equip-ip-sig': 'forged' } }), e, g, () => NOW);
      expect(sentHeaders(g).get('x-equip-client-ip')).toBeNull();
      expect(sentHeaders(g).get('x-equip-ip-sig')).toBeNull();
    }
  });

  it('refuses encoded dot segments', async () => {
    const f = upstreamOk();
    const req = { url: 'https://equipgpu.com/api/v1/%2E%2e/readyz', headers: new Headers(), method: 'GET' } as unknown as Request;
    expect((await relay(req, env, f)).status).toBe(404);
    expect(f).not.toHaveBeenCalled();
  });
});
