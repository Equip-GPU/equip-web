'use client';
/**
 * Client providers mounted once in the root layout. In testnet/live data modes the wallet, query
 * and SIWE session providers are loaded lazily (ARCHITECTURE.md §4.3); demo builds never load them.
 */
import dynamic from 'next/dynamic';
import type { ReactNode } from 'react';
import { ServicesProvider } from '@/services/context';
import { ModalProvider } from '@/components/overlays/modal';
import { ToastProvider } from '@/components/overlays/toast';
import { NoticeBridge } from '@/components/overlays/notice-bridge';
import { isLiveData } from '@/lib/public-config';

const LiveProviders = dynamic(() => import('@/live/providers'));

export function Providers({ children }: { children: ReactNode }): ReactNode {
  const inner = (
    <ToastProvider>
      <ModalProvider>
        <NoticeBridge />
        {children}
      </ModalProvider>
    </ToastProvider>
  );
  return isLiveData ? <LiveProviders>{inner}</LiveProviders> : <ServicesProvider>{inner}</ServicesProvider>;
}
