/**
 * Server-side catalog access for statically rendered pages (landing preview, GPI defaults, demo
 * checkout slugs). Mock and testnet builds read the labeled demo fixtures: the landing preview is an
 * illustration marked "demo", and the testnet app loads the real catalog client-side from the API.
 * In `live` (mainnet) the landing preview and the GPI references read real listings and fall back to labeled demo data
 * only when the API fails (FR-LND-05); the transactional catalog is refused, since the mainnet app loads listings client-side.
 */
import 'server-only';
import type { ReferenceGpu, Sku } from '@equip-gpu/shared';
import { SkuListResponse } from '@equip-gpu/shared/api';
import { skuFromDto } from '@/live/mappers';
import { DEMO_REFERENCE_OPTIONS, DEMO_SKUS, LANDING_PREVIEW_SKU_IDS } from '@equip-gpu/shared/fixtures';
import { publicEnv } from '@/lib/env';

function assertMock(): void {
  if (publicEnv.NEXT_PUBLIC_DATA_MODE === 'live') throw new Error('The demo catalog is never served as transactional data in live mode.');
}

export function getLandingPreview(): readonly Sku[] {
  return LANDING_PREVIEW_SKU_IDS.map((id) => DEMO_SKUS.find((s) => s.id === id)).filter((s): s is Sku => !!s);
}

export interface LandingPreview { skus: readonly Sku[]; live: boolean }

/**
 * Landing preview for the build mode. Mock and testnet builds show the labeled demo rows. In `live` (mainnet) the
 * preview shows up to three real listings from the API (revalidated every 5 minutes), including listings that are
 * fully rented right now (they show their real availability). Only when the API cannot be reached or has no live
 * listing does it fall back to the demo rows, which the section labels as demo data (developer decision 2026-12-09).
 * Simulated supply never counts as live.
 */
/** Live listings from the API for the landing page (revalidated every 5 minutes). Null in demo builds or on failure. */
async function liveListings(): Promise<readonly Sku[] | null> {
  if (publicEnv.NEXT_PUBLIC_DATA_MODE !== 'live') return null;
  const origin = process.env.API_UPSTREAM_ORIGIN ?? publicEnv.NEXT_PUBLIC_API_URL;
  if (!origin) return null;
  try {
    const res = await fetch(`${origin.replace(/\/$/, '')}/v1/catalog/skus?limit=20&sort=price_asc`, { next: { revalidate: 300 }, signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    const live = SkuListResponse.parse(await res.json()).items.map(skuFromDto).filter((s) => s.source === 'live');
    return live.length > 0 ? live : null;
  } catch {
    return null;
  }
}

export async function getLandingPreviewFor(): Promise<LandingPreview> {
  const live = await liveListings();
  return live ? { skus: live.slice(0, 3), live: true } : { skus: getLandingPreview(), live: false };
}

export function getReferenceOptions(): readonly ReferenceGpu[] {
  return DEMO_REFERENCE_OPTIONS;
}

/**
 * GPI calculator references. In `live` they are the real listings with the most VRAM (one per GPU model, cheapest
 * price), so the calculator speaks in GPUs a buyer can rent. Demo builds, or a live build whose API is unreachable,
 * keep the labeled demo references (developer decision 2026-12-09).
 */
export async function getReferenceOptionsFor(): Promise<readonly ReferenceGpu[]> {
  const live = await liveListings();
  if (!live) return DEMO_REFERENCE_OPTIONS;
  const byGpu = new Map<string, Sku>();
  for (const s of live) {
    const seen = byGpu.get(s.gpu);
    if (!seen || s.pricePerHour < seen.pricePerHour) byGpu.set(s.gpu, s);
  }
  return [...byGpu.values()]
    .sort((a, b) => b.vramGb - a.vramGb || (a.pricePerHour < b.pricePerHour ? -1 : a.pricePerHour > b.pricePerHour ? 1 : 0))
    .slice(0, 3)
    .map((s) => ({ gpu: s.gpu, label: `${s.gpu} ${s.vramGb}GB`, pricePerHour: s.pricePerHour, source: 'live' as const }));
}

export function getCatalog(): readonly Sku[] {
  assertMock();
  return DEMO_SKUS;
}
