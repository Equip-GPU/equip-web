/** Small presentation helpers shared by app views. */
import type { Instance } from '@equip-gpu/shared';

/** "paid with ANT" / "paid on credit" / "paid in USDG" (instance rows). */
export function paidWith(i: Pick<Instance, 'method' | 'token'>): string {
  return i.method === 'stocks' ? `paid with ${i.token ?? ''}` : i.method === 'credit' ? 'paid on credit' : 'paid in USDG';
}
