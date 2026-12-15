'use client';
/** Loading and error state for the API-backed catalog in testnet mode (retry is user-triggered). */
import type { ReactNode } from 'react';
import { useMarket, useServices } from '@/services/context';
import { ErrorBox } from './common';
import type { ApiCatalogService } from './services';

export default function LiveCatalogStatus(): ReactNode {
  const { catalog } = useServices() as unknown as { catalog: ApiCatalogService };
  const market = useMarket();
  if (catalog.error) return <ErrorBox error={new Error(catalog.error)} onRetry={() => void catalog.load()} />;
  if (!market.skus.length) return <p className="micro" role="status">Loading listings from the EQUIP API…</p>;
  return null;
}
