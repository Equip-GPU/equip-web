'use client';
/**
 * Testnet candidate wallet UI (Phase 3; not yet approved by the Head Developer):
 * - NC-01 wallet connect dialog on wagmi connectors (EIP-6963 discovery, no brand assumptions)
 * - NC-02 SIWE signature request state
 * - NC-03 wrong-network banner with switch/add chain
 * - NC-27 environment label (testnet, mock tokens, simulated GPUs)
 * Existing classes and tokens only. Never asks for a seed phrase or private key.
 */
import Link from 'next/link';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useChainId, useConnection, useConnectors } from 'wagmi';
import { connect, disconnect, switchChain } from 'wagmi/actions';
import { useModal } from '@/components/overlays/modal';
import { useToast } from '@/components/overlays/toast';
import { IconTick, IconWarn, IconInfo, IconWallet } from '@/components/primitives/icons';
import { api } from './api';
import { activeChain } from './chains';
import { useSession } from './session';
import { walletErrorText } from './tx';
import { wagmiConfig } from './wagmi';
import { netCopy } from '@/live/net-copy';

export const ATTESTATION_VERSION = 'jurisdiction-v1';
const short = (a: string): string => `${a.slice(0, 6)}…${a.slice(-4)}`;

/** NC-27: environment label. Testnet builds run on a real test chain with mock tokens and simulated GPUs. */
export function ModeBanner({ compact = false }: { compact?: boolean }): ReactNode {
  const chain = activeChain();
  if (compact) return <span className="tag tag--warn top__demo">{netCopy.modeTag}</span>;
  return (
    <div className="lmode" role="note" aria-label="Environment">
      {netCopy.modeChips.map((c, i) => <span key={c} className={i === 0 ? 'chip chip--warn' : 'chip'}><i></i>{c}</span>)}
      <p>{chain.name} ({chain.id}). {netCopy.modeNote}</p>
    </div>
  );
}

/** NC-03: shown when the wallet is connected to a different network. */
export function NetworkBanner(): ReactNode {
  const { isConnected } = useConnection();
  const chainId = useChainId();
  const chain = activeChain();
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (!isConnected || chainId === chain.id) return null;
  return (
    <div className="callout callout--warn" role="alert" style={{ marginBottom: 18 }}>
      <IconWarn />
      <span>
        <strong>Wrong network.</strong> Your wallet is on chain {chainId}. This build only works on {chain.name} ({chain.id}).{' '}
        <button className="btn btn--sm btn--plain btn--ghost" type="button" disabled={busy} onClick={async () => {
          setBusy(true); setErr(null);
          try { await switchChain(wagmiConfig(), { chainId: chain.id }); } catch (e) { setErr(walletErrorText(e)); } finally { setBusy(false); }
        }}>Switch to {chain.name}</button>
        {err ? <><br /><small>{err}</small></> : null}
      </span>
    </div>
  );
}

function SignInStep({ onDone }: { onDone: () => void }): ReactNode {
  const s = useSession();
  const { address } = useConnection();
  const label: Record<string, string> = {
    'requesting-nonce': 'Requesting a one-time sign-in challenge…',
    'awaiting-signature': 'Confirm the sign-in message in your wallet.',
    verifying: 'Verifying the signature…',
  };
  return (
    <>
      <p className="micro">Step 2 · Sign in</p>
      <h2 id="modal-title">Sign in with your wallet</h2>
      <p>EQUIP asks for a signature to prove you control <span className="mono">{address ? short(address) : ''}</span>. It is a message, not a transaction: it moves no funds and costs no gas. The challenge expires after a few minutes and works once.</p>
      {label[s.state] ? <div className="callout"><IconInfo /><span>{label[s.state]}</span></div> : null}
      {s.error ? <div className="callout callout--bad" role="alert"><IconWarn /><span>{s.error}</span></div> : null}
      <div className="modal__acts">
        <button className="btn btn--plain btn--ghost" type="button" onClick={() => void disconnect(wagmiConfig())}>Disconnect</button>
        <button className="btn btn--plain btn--primary" type="button" data-autofocus id="w-signin" disabled={s.state === 'awaiting-signature' || s.state === 'verifying' || s.state === 'requesting-nonce'}
          onClick={async () => { if (await s.signIn()) onDone(); }}>{s.state === 'error' ? 'Try again' : 'Sign message'}</button>
      </div>
    </>
  );
}

function EligibilityStep({ onDone }: { onDone: () => void }): ReactNode {
  const [ok, setOk] = useState(false);
  const [state, setState] = useState<'loading' | 'allowed' | 'blocked' | 'error'>('loading');
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    api.eligibility().then((e) => setState(e.allowed ? 'allowed' : 'blocked')).catch((e: unknown) => { setState('error'); setErr(e instanceof Error ? e.message : 'Eligibility check failed'); });
  }, []);
  if (state === 'blocked') {
    return (
      <>
        <p className="micro">Step 3 · Eligibility</p>
        <h2 id="modal-title">Not available in your region</h2>
        <p>Based on your connection, EQUIP is not available where you are.</p>
        <div className="modal__acts"><Link className="btn btn--plain btn--primary" href="/restricted" data-autofocus>Read why</Link></div>
      </>
    );
  }
  return (
    <>
      <p className="micro">Step 3 · Eligibility</p>
      <h2 id="modal-title">Confirm your eligibility</h2>
      {state === 'loading' ? <p>Checking eligibility…</p> : null}
      {err ? <div className="callout callout--bad" role="alert"><IconWarn /><span>{err}</span></div> : null}
      <label className="check">
        <input type="checkbox" id="w-juris" data-autofocus checked={ok} onChange={(e) => setOk(e.target.checked)} />
        <i aria-hidden="true"><IconTick /></i>
        <span>I confirm I am not a US person and do not reside in a restricted jurisdiction. This statement is recorded with your account alongside the network geofence.</span>
      </label>
      <div className="modal__acts">
        <button className="btn btn--plain btn--primary" type="button" id="w-attest" disabled={!ok || state !== 'allowed'} onClick={async () => {
          try { await api.attest(ATTESTATION_VERSION); onDone(); } catch (e) { setErr(e instanceof Error ? e.message : 'Could not record the statement'); }
        }}>Continue</button>
      </div>
    </>
  );
}

/**
 * EIP-6963 wallets announce their own name and icon. The generic `injected` connector is the same wallet as
 * whichever one owns window.ethereum, so it is listed only when no wallet announced itself.
 */
export function visibleConnectors<T extends { id: string }>(all: readonly T[]): readonly T[] {
  const announced = all.filter((c) => c.id !== 'injected');
  return announced.length > 0 ? announced : all;
}

function ConnectStep(): ReactNode {
  const connectors = visibleConnectors(useConnectors());
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const chain = activeChain();
  return (
    <>
      <p className="micro">Step 1 · Connect · {chain.name}</p>
      <h2 id="modal-title">Connect a wallet</h2>
      <p>Choose a browser wallet. EQUIP never asks for your seed phrase or private key. {netCopy.connectNote}</p>
      <div className="modal__stack">
        {connectors.length === 0 ? <div className="callout"><IconInfo /><span>No browser wallet was detected. Install a wallet extension that supports {chain.name}, then reload this page.</span></div> : null}
        {connectors.map((c) => (
          <button key={c.uid} type="button" className="wopt" style={{ width: '100%', textAlign: 'left' }} disabled={!!busy} data-connector={c.id}
            onClick={async () => {
              setBusy(c.uid); setErr(null);
              try { await connect(wagmiConfig(), { connector: c, chainId: chain.id }); } catch (e) { setErr(walletErrorText(e)); } finally { setBusy(null); }
            }}>
            <span className="wopt__i" aria-hidden="true">{/* Wallet icons are data URIs announced by EIP-6963 providers; next/image cannot optimize them. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {c.icon ? <img src={c.icon} alt="" width={22} height={22} /> : <IconWallet />}</span>
            <div><b>{c.id === 'injected' ? 'Browser wallet' : c.name}</b><small>{busy === c.uid ? 'Waiting for your wallet…' : 'Browser wallet'}</small></div>
          </button>
        ))}
      </div>
      {err ? <div className="callout callout--bad" role="alert"><IconWarn /><span>{err}</span></div> : null}
    </>
  );
}

function DetailsStep({ onClose }: { onClose: () => void }): ReactNode {
  const s = useSession();
  const chain = activeChain();
  return (
    <>
      <p className="micro">Wallet · {chain.name}</p>
      <h2 id="modal-title" className="mono">{s.session ? short(s.session.address) : ''}</h2>
      <p>Signed in on {chain.name}. {netCopy.signedInNote}</p>
      <div className="modal__acts">
        <button className="btn btn--plain btn--ghost" type="button" onClick={async () => { await s.signOut(); await disconnect(wagmiConfig()); onClose(); }}>Sign out and disconnect</button>
        <Link className="btn btn--plain btn--primary" href="/dashboard" onClick={onClose} data-autofocus>Open dashboard</Link>
      </div>
    </>
  );
}

/** Dialog body that walks connect, network, SIWE and eligibility in order. */
function WalletFlow({ onFinished }: { onFinished: () => void }): ReactNode {
  const { isConnected } = useConnection();
  const s = useSession();
  const [attested, setAttested] = useState(false);
  if (!isConnected) return <ConnectStep />;
  if (s.onWrongChain) return <><p className="micro">Network</p><h2 id="modal-title">Switch network</h2><NetworkBanner /></>;
  if (!s.authenticated) return <SignInStep onDone={() => undefined} />;
  if (!attested && !s.session?.attested) return <EligibilityStep onDone={() => { setAttested(true); onFinished(); }} />;
  return <DetailsStep onClose={onFinished} />;
}

export function useLiveWalletDialog(): (then?: () => void) => void {
  const modal = useModal();
  const toast = useToast();
  const s = useSession();
  return useCallback((then?: () => void) => {
    if (s.authenticated) { modal.open(<DetailsStep onClose={modal.close} />); return; }
    modal.open(<WalletFlow onFinished={() => { modal.close(); toast('Signed in', netCopy.signedInToast, 'ok'); then?.(); }} />);
  }, [modal, toast, s.authenticated]);
}

export function LiveWalletButton({ className }: { className: string }): ReactNode {
  const s = useSession();
  const { address, isConnected } = useConnection();
  const open = useLiveWalletDialog();
  const signedIn = s.authenticated && !!address;
  const label = signedIn ? short(address) : isConnected ? 'Sign in' : 'Connect wallet';
  return (
    <button className={`${className}${signedIn ? ' mono' : ''}`} type="button" data-wallet-btn="" data-live="" data-session={signedIn ? 'active' : 'none'}
      aria-label={signedIn ? `${address}, signed in. Open wallet details` : undefined} onClick={() => open()}>
      {label}
    </button>
  );
}

/** Gate for private views in testnet mode. */
export function LiveGate({ title, id }: { title: string; id?: string }): ReactNode {
  const open = useLiveWalletDialog();
  return (
    <div className="empty" id={id}>
      <h2>{title}</h2>
      <p>Connect a browser wallet on {activeChain().name} and sign in. The signature moves no funds.</p>
      <button className="btn btn--sm btn--plain btn--primary" type="button" onClick={() => open()}>Connect wallet</button>
    </div>
  );
}
