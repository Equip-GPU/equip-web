/**
 * DTO to domain mapping for testnet/live modes. Simulated provider data maps to `source: 'demo'` so
 * the existing UI keeps labeling it as demo data; it is never presented as live supply.
 */
import type { z } from 'zod';
import type { InstanceSummary, SkuListing } from '@equip-gpu/shared/api';
import type { PaymentMethod, Sku } from '@equip-gpu/shared';

type SkuDto = z.infer<typeof SkuListing>;
type InstanceDto = z.infer<typeof InstanceSummary>;

/** Domain `stocks` is the API `stock` method (and back). */
export const toApiMethod = (m: PaymentMethod): 'usdg' | 'stock' | 'credit' => (m === 'stocks' ? 'stock' : m);
export const toDomainMethod = (m: 'usdg' | 'stock' | 'credit'): PaymentMethod => (m === 'stock' ? 'stocks' : m);

export function skuFromDto(d: SkuDto): Sku {
  const units = d.availability.state === 'unknown' ? 0 : Math.max(0, d.availability.units ?? 0);
  // The API may not know the total capacity; never show fewer total units than available ones.
  const total = Math.max(d.availability.total ?? 0, units);
  return {
    id: d.skuId,
    gpu: d.gpuModel,
    vramGb: d.vramGb,
    region: d.regionCode,
    provider: d.provider.displayName,
    pricePerHour: BigInt(d.pricePerUnitHour),
    available: units,
    total,
    vcpu: d.vcpu,
    ramGb: d.ramGb,
    disk: d.storage,
    software: d.software ?? null,
    reserved: d.availability.reserved,
    network: d.network,
    source: d.dataSource === 'live' && d.provider.mode === 'live' ? 'live' : 'demo',
  };
}

/** Instance lifecycle buckets used by the UI. Anything not running or finished counts as provisioning. */
export function instanceBucket(s: InstanceDto['status']): 'provisioning' | 'active' | 'stopped' | 'failed' {
  if (s === 'Running' || s === 'Unhealthy') return 'active';
  if (s === 'Terminated' || s === 'Terminating' || s === 'TerminateFailed') return 'stopped';
  if (s === 'CreateFailed' || s === 'BootTimeout' || s === 'OrphanCandidate' || s === 'Unmanaged') return 'failed';
  return 'provisioning';
}

/** Short, non-identifying order reference for display. */
export const shortRef = (id: string): string => `EQP-${id.slice(0, 8).toUpperCase()}`;
