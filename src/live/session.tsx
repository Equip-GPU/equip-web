'use client';
/**
 * SIWE session (EIP-4361, ADR-10, NC-02). Flow: server nonce -> `viem/siwe` message with the
 * server's exact domain, URI, statement and chain -> wallet signature -> server verification sets
 * the `__Host-equip_session` cookie and returns a CSRF token. The session is bound to one address
 * and chain: when the wallet account or chain changes, the session is ended and user-scoped query
 * data is cleared. Never asks for a seed phrase or private key.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { createSiweMessage } from 'viem/siwe';
import { useChainId, useConnection } from 'wagmi';
import { getConnection, signMessage, switchChain } from 'wagmi/actions';
import type { z } from 'zod';
import type { SessionResponse } from '@equip-gpu/shared/api';
import { ApiError, api, setCsrfToken } from './api';
import { activeChain } from './chains';
import { wagmiConfig } from './wagmi';
import { walletErrorText, isUserRejection } from './tx';

type Session = z.infer<typeof SessionResponse>;
export type SignInState = 'idle' | 'requesting-nonce' | 'awaiting-signature' | 'verifying' | 'error';

interface SessionCtx {
  session: Session | null;
  /** True once the initial session probe finished. */
  ready: boolean;
  state: SignInState;
  error: string | null;
  signIn: () => Promise<boolean>;
  signOut: () => Promise<void>;
  /** True when the connected wallet matches the session and the active chain. */
  authenticated: boolean;
  /**
   * True while the answer is not known yet after a page load: the session probe is still running, or a session exists
   * and the wallet is still reconnecting. Private views show their loading state instead of the connect gate.
   */
  resolving: boolean;
  onWrongChain: boolean;
}

const Ctx = createContext<SessionCtx | null>(null);

export function SessionProvider({ children, onWallet }: { children: ReactNode; onWallet?: (address: string | null) => void }): ReactNode {
  const qc = useQueryClient();
  const { address, isConnected, status } = useConnection();
  const chainId = useChainId();
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [state, setState] = useState<SignInState>('idle');
  const [error, setError] = useState<string | null>(null);
  const bound = useRef<{ address: string; chainId: number } | null>(null);

  const clear = useCallback(async (callLogout: boolean) => {
    if (callLogout) { try { await api.logout(); } catch { /* session may already be gone */ } }
    setCsrfToken(null);
    setSession(null);
    bound.current = null;
    qc.removeQueries({ predicate: (q) => q.queryKey[0] === 'user' });
  }, [qc]);

  // Probe an existing session once (cookie survives reloads).
  useEffect(() => {
    let cancelled = false;
    api.session().then((s) => {
      if (cancelled) return;
      setCsrfToken(s.csrfToken);
      setSession(s);
      bound.current = { address: s.address, chainId: s.chainId };
    }).catch(() => undefined).finally(() => { if (!cancelled) setReady(true); });
    return () => { cancelled = true; };
  }, []);

  // Account or chain change ends the session (no cross-account data reuse).
  useEffect(() => {
    if (!ready || !session) return;
    const lower = address?.toLowerCase();
    if (isConnected && lower === session.address && chainId === session.chainId) return;
    // Deferred so the reset runs outside the render-commit cycle.
    const t = setTimeout(() => void clear(true), 0);
    return () => clearTimeout(t);
  }, [address, chainId, isConnected, ready, session, clear]);

  useEffect(() => { onWallet?.(session && isConnected ? session.address : null); }, [session, isConnected, onWallet]);

  const signIn = useCallback(async (): Promise<boolean> => {
    if (!address) return false;
    setError(null);
    try {
      setState('requesting-nonce');
      // After a page reload wagmi reconnects without switching networks, so the wallet can still sit on another
      // chain while the app expects the active one. Some wallets (Phantom) refuse to show a SIWE message whose
      // chain differs from their own; read the wallet's real chain and switch first.
      const cfg = wagmiConfig();
      const target = activeChain().id;
      const walletChain = await getConnection(cfg).connector?.getChainId().catch(() => null);
      if (walletChain !== target) await switchChain(cfg, { chainId: target });
      const n = await api.nonce(address, target);
      const message = createSiweMessage({
        address, chainId: n.chainId, domain: n.domain, uri: n.uri, nonce: n.nonce, version: '1',
        statement: n.statement, issuedAt: new Date(n.issuedAt), expirationTime: new Date(n.expiresAt),
      });
      setState('awaiting-signature');
      const signature = await signMessage(cfg, { account: address, message });
      setState('verifying');
      const s = await api.verify(message, signature);
      setCsrfToken(s.csrfToken);
      setSession(s);
      bound.current = { address: s.address, chainId: s.chainId };
      qc.removeQueries({ predicate: (q) => q.queryKey[0] === 'user' });
      setState('idle');
      return true;
    } catch (e) {
      // Declining the sign-in message is a choice, not an error: return to the step without a red message.
      if (!(e instanceof ApiError) && isUserRejection(e)) { setState('idle'); return false; }
      setState('error');
      setError(e instanceof ApiError ? e.message : walletErrorText(e));
      return false;
    }
  }, [address, qc]);

  const signOut = useCallback(() => clear(true), [clear]);

  const value = useMemo<SessionCtx>(() => ({
    session, ready, state, error, signIn, signOut,
    authenticated: !!session && isConnected && address?.toLowerCase() === session.address && chainId === activeChain().id,
    resolving: !ready || (!!session && !isConnected && (status === 'reconnecting' || status === 'connecting')),
    onWrongChain: isConnected && chainId !== activeChain().id,
  }), [session, ready, state, error, signIn, signOut, isConnected, address, chainId, status]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession(): SessionCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error('useSession must be used inside <LiveProviders>.');
  return c;
}
