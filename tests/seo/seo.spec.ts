/**
 * SEO suite (FR-SEO-01 to FR-SEO-11, ARCHITECTURE.md §13). Runs against a non-production build
 * (INDEXING_ENABLED unset), so every page must be noindex and robots.txt must disallow all.
 * Production-mode indexing rules are covered by unit tests on the metadata helpers.
 */
import { expect, test } from '@playwright/test';
import { ROUTES } from '../helpers';

test.use({ reducedMotion: 'reduce' });

const PUBLIC = ['/', '/docs', '/docs/contracts', '/docs/overview', '/docs/payments', '/docs/gpi', '/docs/escrow', '/docs/fees', '/docs/risks', '/docs/jurisdictions', '/docs/roadmap', '/docs/glossary', '/terms', '/privacy', '/risk-disclosure'];

test('every route has a unique title and description, canonical, OG and X card tags', async ({ page }) => {
  const titles = new Map<string, string>();
  const descs = new Map<string, string>();
  for (const path of ROUTES) {
    await page.goto(path);
    const title = await page.title();
    const desc = await page.locator('meta[name="description"]').getAttribute('content');
    expect(title, path).toMatch(/EQUIP/);
    expect(desc && desc.length > 40, `${path} description`).toBeTruthy();
    if (!path.startsWith('/checkout')) {
      expect(titles.has(title), `duplicate title ${title} on ${path} and ${titles.get(title)}`).toBe(false);
      expect(descs.has(desc ?? ''), `duplicate description on ${path}`).toBe(false);
    }
    titles.set(title, path);
    descs.set(desc ?? '', path);
    const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
    expect(canonical, path).toMatch(/^https:\/\/equipgpu\.com/);
    await expect(page.locator('meta[property="og:title"]')).toHaveCount(1);
    await expect(page.locator('meta[property="og:image"]')).toHaveCount(1);
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');
  }
});

test('landing title and description come from the approved prototype', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('EQUIP | Private GPUs for Private AI, Paid with Tokenized AI Equities');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://equipgpu.com');
});

test('non-production: every page is noindex and sends X-Robots-Tag', async ({ page, request }) => {
  for (const path of ROUTES) {
    const r = await request.get(path);
    expect(r.headers()['x-robots-tag'], path).toBe('noindex, nofollow');
    await page.goto(path);
    await expect(page.locator('meta[name="robots"]').first(), path).toHaveAttribute('content', /noindex/);
  }
});

test('robots.txt disallows everything outside production', async ({ request }) => {
  const r = await request.get('/robots.txt');
  expect(r.status()).toBe(200);
  const body = await r.text();
  expect(body).toMatch(/User-Agent: \*/i);
  expect(body).toMatch(/Disallow: \/\s*$/m);
});

test('sitemap.xml lists exactly the public routes on the canonical domain', async ({ request }) => {
  const r = await request.get('/sitemap.xml');
  expect(r.status()).toBe(200);
  const locs = [...(await r.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  expect(locs.sort()).toEqual(PUBLIC.map((p) => `https://equipgpu.com${p === '/' ? '' : p}`).sort());
  for (const priv of ['/dashboard', '/instances', '/history', '/checkout', '/marketplace', '/restricted']) {
    expect(locs.some((l) => l?.includes(priv))).toBe(false);
  }
});

test('JSON-LD is valid and the FAQPage matches the visible FAQ exactly', async ({ page }) => {
  await page.goto('/');
  const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(blocks).toHaveLength(1);
  const data = JSON.parse(blocks[0] ?? '[]') as Array<Record<string, unknown>>;
  const types = data.map((d) => d['@type']);
  expect(types).toEqual(['Organization', 'WebSite', 'FAQPage']);
  const faq = data[2] as { mainEntity: Array<{ name: string; acceptedAnswer: { text: string } }> };
  const visible = await page.locator('#faq-acc .acc__item').evaluateAll((items) => items.map((it) => ({
    q: it.querySelector('.q')?.textContent ?? '',
    a: Array.from(it.querySelectorAll('.acc__panel p')).map((p) => p.textContent ?? '').join(' '),
  })));
  expect(faq.mainEntity.map((e) => ({ q: e.name, a: e.acceptedAnswer.text }))).toEqual(visible);
  const raw = blocks[0] ?? '';
  // `sameAs` lists the X account shown in the header and footer (OQ-32, confirmed 2026-12-05); no ratings,
  // reviews or offers are claimed.
  for (const banned of ['aggregateRating', 'review', 'offers']) expect(raw).not.toContain(banned);
});

test('social image and icons are served', async ({ request }) => {
  const og = await request.get('/opengraph-image');
  expect(og.status()).toBe(200);
  expect(og.headers()['content-type']).toContain('image/png');
  expect((await request.get('/favicon.ico')).status()).toBe(200);
  expect((await request.get('/icon.png')).status()).toBe(200);
  expect((await request.get('/apple-icon.png')).status()).toBe(200);
  expect((await request.get('/brand/logo-equip-512.png')).status()).toBe(200);
  expect((await request.get('/manifest.webmanifest')).status()).toBe(200);
});

test('semantic headings: one h1 per page and no skipped levels on public pages', async ({ page }) => {
  for (const path of PUBLIC) {
    await page.goto(path);
    const levels = await page.locator('h1, h2, h3, h4').evaluateAll((hs) => hs.filter((h) => !(h as HTMLElement).closest('[hidden], #modal')).map((h) => Number(h.tagName[1])));
    expect(levels.filter((l) => l === 1), path).toHaveLength(1);
    for (let i = 1; i < levels.length; i++) expect((levels[i] ?? 0) - (levels[i - 1] ?? 0), `${path} heading jump`).toBeLessThanOrEqual(1);
  }
});
