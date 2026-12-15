/**
 * Application route group layout: wraps marketplace, checkout, dashboard, instances, history,
 * documentation and legal pages in the prototype's app shell.
 */
import type { ReactNode } from 'react';
import { AppShell } from '@/components/app/app-shell';
import { flags, releaseCopy } from '@/lib/release-status';

export default function AppLayout({ children }: { children: ReactNode }): ReactNode {
  return <AppShell maintenance={flags.maintenance} demo={releaseCopy.demoData}>{children}</AppShell>;
}
