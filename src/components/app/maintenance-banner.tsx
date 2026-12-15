/**
 * NC-14 protocol paused / maintenance banner (pending Head Developer approval). Inactive unless
 * NEXT_PUBLIC_MAINTENANCE_MODE=true. Reuses the existing bad callout; no new styling.
 */
import type { ReactNode } from 'react';
import { IconWarn } from '@/components/primitives/icons';

export function MaintenanceBanner(): ReactNode {
  return (
    <div className="callout callout--bad maint" role="status">
      <IconWarn />
      <span><strong>Maintenance.</strong> New orders are paused while the protocol is under maintenance. Running instances and refunds are not affected.</span>
    </div>
  );
}
