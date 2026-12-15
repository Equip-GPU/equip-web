'use client';
/** Forwards service lifecycle notices (instance active, completed) to toasts. */
import { useEffect } from 'react';
import { useServices } from '@/services/context';
import { useToast } from './toast';

export function NoticeBridge(): null {
  const { account } = useServices();
  const toast = useToast();
  useEffect(() => account.onNotice((n) => toast(n.title, n.message, n.tone)), [account, toast]);
  return null;
}
