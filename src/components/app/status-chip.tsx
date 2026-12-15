/** Instance status chip (DESIGN_SYSTEM.md §6.2): Provisioning, Active, Completed, Stopped · refunded. */
import type { ReactNode } from 'react';
import type { InstanceStatus } from '@equip-gpu/shared';

const MAP: Record<InstanceStatus, [string, string]> = {
  provisioning: ['hl', 'Provisioning'],
  active: ['ok', 'Active'],
  completed: ['', 'Completed'],
  stopped: ['warn', 'Stopped · refunded'],
};

export function InstanceStatusChip({ status }: { status: InstanceStatus }): ReactNode {
  const [tone, label] = MAP[status];
  return <span className={`chip${tone ? ` chip--${tone}` : ''}`}><i></i>{label}</span>;
}
