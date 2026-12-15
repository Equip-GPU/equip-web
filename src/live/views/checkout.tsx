'use client';
/**
 * Testnet checkout (Phase 3.2/3.3/3.10/3.11/3.14; testnet candidate UI NC-05, NC-06, NC-07, NC-10,
 * NC-23, NC-24). Flow: SKU from the API -> configuration -> SSH public key -> firm quote with expiry
 * -> admission (reservation + OrderPermit) -> exact token allowance -> contract call from the API's
 * descriptor -> transaction report -> canonical confirmation polled from the API.
 *
 * Paying with a stock token swaps (sells) it into USDG; only borrowing keeps exposure. Credit (NC-25)
 * is two sequential steps when the deployment enables it: the user's own Morpho borrow into their
 * wallet, then this same USDG payment. A wallet receipt never confirms the order: only the API's
 * canonical state, built from indexed chain events, does.
 */
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { SshKeyListResponse } from '@equip-gpu/shared/api';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useConnection } from 'wagmi';
import type { z } from 'zod';
import type { OrderIntentResponse, QuoteResponse } from '@equip-gpu/shared/api';
import { formatPercent, formatPrice, formatUsdg, validateHours } from '@equip-gpu/shared';
import { Arrow, IconInfo, IconOk, IconWarn } from '@/components/primitives/icons';
import { useToast } from '@/components/overlays/toast';
import { explorerTxUrl } from '../chains';
import { ApiError, api, newIdempotencyKey } from '../api';
import { activeChain } from '../chains';
import { Countdown, ErrorBox, Loading, TxStatus, useSecondsLeft, type TxPhase } from '../common';
import { skuFromDto } from '../mappers';
import { useSession } from '../session';
import { allowanceOf, approveExact, balanceOf, isUserRejection, sendCall, waitMined, walletErrorText } from '../tx';
import { useLiveWalletDialog } from '../ui';
import { apiMatchesPinned, pinnedRegistry } from '../credit';
import { CreditBorrow } from './credit-borrow';
import { wagmiConfig } from '../wagmi';
import { isMainnet, netCopy } from '@/live/net-copy';

type Quote = z.infer<typeof QuoteResponse>;
type Intent = z.infer<typeof OrderIntentResponse>;
type Method = 'usdg' | 'stock' | 'credit';

const PRESETS: ReadonlyArray<[number, string]> = [[1, '1 h'], [6, '6 h'], [24, '24 h'], [72, '3 d'], [168, '7 d']];
const PENDING_KEY = isMainnet ? 'equip-mainnet-pending-order' : 'equip-testnet-pending-order';
const CONFIRMED = new Set(['Escrowed', 'Provisioning', 'Active', 'Stopped', 'Completed', 'Disputed', 'Resolved', 'Cancelled']);
const FAILED = new Set(['Failed', 'Expired', 'Abandoned']);
const RESERVATION_CONFIRMED = new Set(['order_detected', 'consumed', 'provisioning']);
/** Maximum time the checkout polls for canonical confirmation (bounded polling). */
const WATCH_MS = 180_000;

function classify(i: Intent | undefined): 'confirmed' | 'failed' | null {
  if (!i) return null;
  if (CONFIRMED.has(i.status) || RESERVATION_CONFIRMED.has(i.reservationStatus)) return 'confirmed';
  if (FAILED.has(i.status)) return 'failed';
  return null;
}

function readPending(skuId: string): { intentId: string; hash: string } | null {
  try {
    const raw = typeof window === 'undefined' ? null : sessionStorage.getItem(PENDING_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as { intentId: string; hash: string; skuId: string };
    return p.skuId === skuId ? p : null;
  } catch { return null; }
}

const REJECTION_TEXT: Record<string, string> = {
  sold_out: 'This listing has no free capacity right now.',
  reserved_capacity: 'The remaining capacity is reserved by other checkouts. Try again shortly.',
  float_insufficient: 'The provider float cannot cover this order right now.',
  exposure_cap: 'This order would exceed the current exposure limit.',
  buyer_limit: 'You have reached the limit of open reservations. Finish or cancel one first.',
  inventory_stale: 'Availability data is stale, so the order cannot be admitted safely. Try again shortly.',
  sku_inactive: 'This listing is not active.',
  provider_inactive: 'The provider for this listing is not active.',
  jurisdiction: 'This service is not available in your jurisdiction.',
  not_allowlisted: 'Orders are not open to this wallet yet.',
};

function problemText(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.code === 'ADMISSION_REJECTED' && e.reason) return REJECTION_TEXT[e.reason] ?? e.message;
    if (e.code === 'UNAUTHENTICATED') return 'Your session expired. Sign in again to continue.';
    if (e.code === 'QUOTE_EXPIRED') return 'The quote expired. Request a new quote.';
    if (e.code === 'INVALID_SSH_KEY') return 'That is not a valid SSH public key. Paste an ssh-ed25519 public key.';
    return e.message;
  }
  return walletErrorText(e);
}

/** Client-side pre-check of an OpenSSH ed25519 public key. The API performs the authoritative check. */
export function sshKeyProblem(raw: string): string | null {
  const v = raw.trim();
  if (!v) return 'Paste your public key.';
  if (/PRIVATE KEY/i.test(v)) return 'This looks like a private key. Never paste a private key; paste the .pub file contents instead.';
  if (!/^ssh-ed25519 [A-Za-z0-9+/]+={0,2}( \S.*)?$/.test(v)) return 'Use an ed25519 public key that starts with "ssh-ed25519 ".';
  return null;
}

type SshKeys = z.infer<typeof SshKeyListResponse>;

function SshKeyPicker({ keys, value, onChange }: {
  keys: { data: SshKeys | undefined; isLoading: boolean; error: unknown; refetch: () => unknown };
  value: string | null; onChange: (id: string) => void;
}): ReactNode {
  const qc = useQueryClient();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('my-laptop');
  const [pub, setPub] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const items = keys.data?.items ?? [];
  if (keys.isLoading) return <Loading label="Loading SSH keys" rows={1} />;
  if (keys.error) return <ErrorBox error={keys.error} onRetry={() => void keys.refetch()} />;
  return (
    <div>
      {items.length ? (
        <label className="lfield">
          <span>SSH public key for instance access</span>
          <select value={value ?? ''} onChange={(e) => onChange(e.target.value)} id="co-ssh">
            {items.map((k) => <option key={k.id} value={k.id}>{k.name} · {k.algorithm} · {k.fingerprint}</option>)}
          </select>
        </label>
      ) : <p className="micro">No SSH key on file yet.</p>}
      {adding || !items.length ? (
        <div>
          <label className="lfield"><span>Key name</span><input value={name} maxLength={64} onChange={(e) => setName(e.target.value)} /></label>
          <label className="lfield">
            <span>Public key (ed25519)</span>
            <textarea id="co-ssh-pub" value={pub} spellCheck={false} autoComplete="off" placeholder="ssh-ed25519 AAAA... you@host" onChange={(e) => { setPub(e.target.value); setErr(null); }} />
            <small>Only the public key (the .pub file). EQUIP never asks for your private key and never sets a password.</small>
          </label>
          {err ? <p className="err" role="alert">{err}</p> : null}
          <div className="lacts">
            <button className="btn btn--sm btn--plain btn--primary" type="button" disabled={busy} onClick={async () => {
              const p = sshKeyProblem(pub);
              if (p) { setErr(p); return; }
              setBusy(true);
              try {
                const k = await api.addSshKey(name.trim() || 'key', pub.trim(), newIdempotencyKey());
                await qc.invalidateQueries({ queryKey: ['user', 'ssh-keys'] });
                onChange(k.id); setAdding(false); setPub('');
              } catch (e) { setErr(problemText(e)); } finally { setBusy(false); }
            }}>Save public key</button>
            {items.length ? <button className="btn btn--sm btn--plain btn--ghost" type="button" onClick={() => setAdding(false)}>Cancel</button> : null}
          </div>
        </div>
      ) : <button className="btn btn--sm btn--plain btn--ghost" type="button" style={{ marginTop: 10 }} onClick={() => setAdding(true)}>Add another key</button>}
    </div>
  );
}

interface Progress { phase: TxPhase; hash: string | null; error: string | null }
const IDLE: Progress = { phase: 'idle', hash: null, error: null };

export function LiveCheckoutView({ skuId }: { skuId: string }): ReactNode {
  const session = useSession();
  const openWallet = useLiveWalletDialog();
  const { address } = useConnection();
  const skuQ = useQuery({ queryKey: ['sku', skuId], queryFn: () => api.sku(skuId) });
  const tokensQ = useQuery({ queryKey: ['tokens'], queryFn: api.tokens });
  const [units, setUnits] = useState(1);
  const [hoursRaw, setHoursRaw] = useState('24');
  const [hours, setHours] = useState(24);
  const [hoursErr, setHoursErr] = useState('');
  const [method, setMethod] = useState<Method>('usdg');
  const [slippageBps, setSlippageBps] = useState(100);
  const [sshChoice, setSshChoice] = useState<string | null>(null);
  const sshKeysQ = useQuery({ queryKey: ['user', 'ssh-keys'], queryFn: api.sshKeys, enabled: session.authenticated });
  const sshKeyId = sshChoice ?? sshKeysQ.data?.items[0]?.id ?? null;
  const [quote, setQuote] = useState<Quote | null>(null);
  const [intent, setIntent] = useState<Intent | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [approval, setApproval] = useState<Progress>(IDLE);
  const [pending] = useState(() => readPending(skuId));
  const [order, setOrder] = useState<Progress>(() => (pending ? { phase: 'submitted', hash: pending.hash, error: null } : IDLE));
  const [watching, setWatching] = useState<{ intentId: string; until: string } | null>(() => (pending ? { intentId: pending.intentId, until: new Date(Date.now() + WATCH_MS).toISOString() } : null));
  const watchLeft = useSecondsLeft(watching?.until ?? null);
  const intentQ = useQuery({
    queryKey: ['user', 'intent', watching?.intentId],
    queryFn: () => api.intent(watching!.intentId),
    enabled: !!watching,
    refetchInterval: (q) => (classify(q.state.data) || (watchLeft ?? 0) <= 0 ? false : 3000),
  });
  const confirmed: 'waiting' | 'confirmed' | 'failed' | 'timeout' | null = !watching ? null : classify(intentQ.data) ?? (watchLeft === 0 ? 'timeout' : 'waiting');
  useEffect(() => {
    if (confirmed === 'confirmed' || confirmed === 'failed') { try { sessionStorage.removeItem(PENDING_KEY); } catch { /* storage unavailable */ } }
  }, [confirmed]);
  // One clear signal when the order is confirmed; the step-by-step callouts collapse into a single summary.
  const toast = useToast();
  const toasted = useRef(false);
  useEffect(() => {
    if (confirmed === 'confirmed' && !toasted.current) { toasted.current = true; toast('Payment complete', 'Your order is confirmed. Provisioning has started.', 'ok'); }
  }, [confirmed, toast]);
  const quoteKey = useRef(newIdempotencyKey());
  const admitKey = useRef(newIdempotencyKey());
  const quoteLeft = useSecondsLeft(quote && !intent ? quote.expiresAt : null);
  const permitLeft = useSecondsLeft(intent?.permit?.expiresAt ?? null);
  const chain = activeChain();

  const stockTokens = useMemo(() => (tokensQ.data?.items ?? []).filter((t) => t.kind === 'stock_token' && t.paymentEnabled && t.status === 'enabled' && t.chainId === chain.id), [tokensQ.data, chain.id]);
  const usdgToken = useMemo(() => (tokensQ.data?.items ?? []).find((t) => t.kind === 'stablecoin' && t.chainId === chain.id) ?? null, [tokensQ.data, chain.id]);
  const creditQ = useQuery({ queryKey: ['user', 'credit-markets'], queryFn: api.creditMarkets, enabled: session.authenticated, staleTime: 30_000 });
  const pinned = pinnedRegistry(chain.id);
  const creditData = creditQ.data?.status === 'available' ? creditQ.data : null;
  const creditReady = !!creditData && creditData.checkoutEnabled && !!pinned && apiMatchesPinned(pinned, creditData);
  // Until the session probe and the credit query settle, the credit option is unknown, not unavailable.
  const creditChecking = !session.ready || (session.authenticated && creditQ.isPending);
  const creditNeedsSignIn = session.ready && !session.authenticated;
  const creditCopy: readonly [desc: string, tag: string] = creditReady ? [netCopy.payCreditOn, 'Loan with interest']
    : creditChecking ? [netCopy.payCreditChecking, 'Checking']
    : creditNeedsSignIn ? [netCopy.payCreditOn, 'Sign in to use']
    : [netCopy.payCredit, netCopy.payCreditOffTag];
  const [borrowed, setBorrowed] = useState(false);
  const [tokenChoice, setTokenIn] = useState<string | null>(null);
  const tokenIn = tokenChoice ?? stockTokens[0]?.address ?? null;

  const usdgBal = useQuery({
    queryKey: ['user', 'usdg-balance', address, usdgToken?.address],
    queryFn: () => balanceOf(wagmiConfig(), usdgToken!.address, address!),
    enabled: !!address && !!usdgToken && session.authenticated,
    refetchInterval: 20_000,
  });

  const reset = (): void => { setQuote(null); setIntent(null); setError(null); setApproval(IDLE); setOrder(IDLE); setWatching(null); quoteKey.current = newIdempotencyKey(); admitKey.current = newIdempotencyKey(); };

  if (skuQ.isLoading) return <section className="view" aria-labelledby="view-title"><Loading label="Loading listing" /></section>;
  if (skuQ.error || !skuQ.data) {
    return (
      <section className="view" aria-labelledby="view-title">
        <Link className="back" href="/marketplace">← All listings</Link>
        {skuQ.error instanceof ApiError && skuQ.error.status === 404
          ? <div className="empty"><h2>Listing not found.</h2><p>It may have been removed. Choose another listing.</p></div>
          : <ErrorBox error={skuQ.error} onRetry={() => void skuQ.refetch()} />}
      </section>
    );
  }
  const dto = skuQ.data;
  const sku = skuFromDto(dto);
  const maxU = Math.max(1, Math.min(dto.maxUnitsPerOrder, sku.available || dto.maxUnitsPerOrder));
  const locked = !!quote;
  const wrongChain = session.onWrongChain;

  const getQuote = async (): Promise<void> => {
    setError(null); setBusy('quote');
    try {
      const body = method === 'stock'
        ? { skuId, units, hours, method, tokenIn: tokenIn ?? undefined, slippageBps }
        : { skuId, units, hours, method: 'usdg' as const }; // credit pays with the USDG borrowed in step 1
      const q = await api.quote(body, quoteKey.current);
      setQuote(q);
      if (q.blockers.length) setError(`This quote cannot be paid: ${q.blockers.join(', ').toLowerCase().replaceAll('_', ' ')}.`);
    } catch (e) { setError(problemText(e)); } finally { setBusy(null); }
  };

  const admit = async (): Promise<void> => {
    if (!quote || !sshKeyId) return;
    setError(null); setBusy('admit');
    try { setIntent(await api.admit({ quoteId: quote.quoteId, sshKeyId, refundPreference: 'wallet' }, admitKey.current)); } catch (e) { setError(problemText(e)); } finally { setBusy(null); }
  };

  const approve = async (): Promise<boolean> => {
    if (!intent || !address) return false;
    for (const a of intent.approvals) {
      const need = BigInt(a.amount);
      const have = await allowanceOf(wagmiConfig(), a.token, address, a.spender);
      if (have >= need) continue;
      setApproval({ phase: 'awaiting-signature', hash: null, error: null });
      try {
        const hash = await approveExact(wagmiConfig(), a.token, a.spender, need);
        setApproval({ phase: 'submitted', hash, error: null });
        try { await api.reportTx(intent.intentId, 'approval', hash, newIdempotencyKey()); } catch { /* reporting is advisory */ }
        const st = await waitMined(wagmiConfig(), hash);
        setApproval({ phase: st === 'success' ? 'mined' : 'reverted', hash, error: null });
        if (st !== 'success') return false;
      } catch (e) {
        setApproval(isUserRejection(e) ? { phase: 'cancelled', hash: null, error: null } : { phase: 'failed', hash: null, error: walletErrorText(e) });
        return false;
      }
    }
    return true;
  };

  const pay = async (): Promise<void> => {
    if (!intent?.call) return;
    setError(null); setBusy('pay');
    try {
      if (!(await approve())) return;
      setOrder({ phase: 'awaiting-signature', hash: null, error: null });
      let hash: `0x${string}`;
      try { hash = await sendCall(wagmiConfig(), intent.call); } catch (e) { setOrder(isUserRejection(e) ? { phase: 'cancelled', hash: null, error: null } : { phase: 'failed', hash: null, error: walletErrorText(e) }); return; }
      try { sessionStorage.setItem(PENDING_KEY, JSON.stringify({ intentId: intent.intentId, hash, skuId })); } catch { /* ignore */ }
      setOrder({ phase: 'submitted', hash, error: null });
      try { await api.reportTx(intent.intentId, 'order', hash, newIdempotencyKey()); } catch { /* the indexer still detects the order */ }
      setWatching({ intentId: intent.intentId, until: new Date(Date.now() + WATCH_MS).toISOString() });
      const st = await waitMined(wagmiConfig(), hash).catch(() => null);
      if (st) setOrder({ phase: st === 'success' ? 'mined' : 'reverted', hash, error: null });
    } finally { setBusy(null); }
  };

  const total = quote ? BigInt(quote.amount) : BigInt(dto.pricePerUnitHour) * BigInt(units) * BigInt(hours);
  // Pre-payment details (balance, low-balance warning, reservation) hide once the order transaction is on its way: after
  // payment the wallet balance is lower by design. A rejected or failed order keeps them visible for a retry.
  const orderSent = order.phase === 'submitted' || order.phase === 'mined' || confirmed !== null;
  const insufficient = method !== 'stock' && !orderSent && usdgBal.data !== undefined && quote ? usdgBal.data < BigInt(quote.amount) : false;
  const quoteExpired = quoteLeft === 0 && !intent;
  const permitExpired = permitLeft === 0 && !['submitted', 'mined'].includes(order.phase);
  const creditBlocked = method === 'credit' && (!creditReady || !(borrowed || (usdgBal.data !== undefined && usdgBal.data >= total)));
  const paidStep = confirmed === 'confirmed' ? 'done' as const : order.phase === 'awaiting-signature' || order.phase === 'submitted' || order.phase === 'mined' ? 'run' as const : 'idle' as const;

  let action: ReactNode;
  if (session.resolving) {
    action = <button className="btn btn--primary btn--block" type="button" disabled aria-busy="true">Checking your session…</button>;
  } else if (!session.authenticated) {
    action = <button className="btn btn--primary btn--block" type="button" onClick={() => openWallet()}>Connect wallet and sign in <Arrow /></button>;
  } else if (confirmed === 'confirmed') {
    action = <Link className="btn btn--primary btn--block" href="/instances">View instance <Arrow /></Link>;
  } else if (!quote || quoteExpired) {
    action = <button className="btn btn--primary btn--block" type="button" id="co-quote" disabled={!!busy || !!hoursErr || wrongChain || creditBlocked || (method === 'stock' && !tokenIn)} onClick={() => { if (quoteExpired) reset(); void getQuote(); }}>{quoteExpired ? 'Refresh quote' : 'Get firm quote'} <Arrow /></button>;
  } else if (!intent) {
    action = <button className="btn btn--primary btn--block" type="button" id="co-admit" disabled={!!busy || !sshKeyId || quote.blockers.length > 0 || insufficient || wrongChain} onClick={() => void admit()}>Reserve capacity <Arrow /></button>;
  } else if (!intent.call) {
    action = <div className="callout callout--warn" role="alert"><IconWarn /><span>This payment method cannot be completed on this build yet. Nothing was charged; the reservation expires on its own.</span></div>;
  } else {
    action = <button className="btn btn--primary btn--block" type="button" id="co-pay" disabled={!!busy || permitExpired || order.phase === 'submitted' || order.phase === 'mined' || wrongChain} onClick={() => void pay()}>{intent.approvals.length ? 'Approve exact amount and pay' : 'Pay'} <Arrow /></button>;
  }

  return (
    <section className="view" id="v-checkout" aria-labelledby="view-title">
      <Link className="back" href="/marketplace">← All listings</Link>
      <div className="co">
        <div className="co__l">
          <div className="co__sku" id="co-sku">
            <div>{sku.source === 'demo' ? <span className="chip chip--warn"><i></i>Simulated GPU supply</span> : null}</div>
            <h2>{sku.gpu}<small>{sku.vramGb} GB · {sku.region}</small></h2>
            <dl className="co__specs">
              <div><dt>Price</dt><dd>{formatPrice(sku.pricePerHour)} / GPU-hr</dd></div>
              <div><dt>vCPU · RAM</dt><dd>{sku.vcpu} · {sku.ramGb} GB</dd></div>
              <div><dt>Storage</dt><dd>{sku.disk}</dd></div>
              <div><dt>Network</dt><dd>{sku.network}</dd></div>
              <div><dt>Provider</dt><dd>{sku.provider}</dd></div>
              <div><dt>Availability</dt><dd>{dto.availability.state === 'observed' ? `${sku.available}/${sku.total}` : `${dto.availability.state}`}</dd></div>
            </dl>
          </div>
          <fieldset className="co__blk" disabled={locked}>
            <legend>1 · Configuration</legend>
            <div className="co__cfg">
              <div>
                <span className="lbl" id="co-gpus-l">GPUs</span>
                <div className="stepper" role="group" aria-labelledby="co-gpus-l">
                  <button type="button" aria-label="Fewer GPUs" disabled={units <= 1} onClick={() => setUnits((u) => Math.max(1, u - 1))}>−</button>
                  <output id="co-gpus" aria-live="polite">{units}</output>
                  <button type="button" aria-label="More GPUs" disabled={units >= maxU} onClick={() => setUnits((u) => Math.min(maxU, u + 1))}>+</button>
                </div>
              </div>
              <div>
                <span className="lbl" id="co-dur-l">Rental duration</span>
                <div className="co__dur">
                  <div className="seg" role="group" aria-labelledby="co-dur-l">
                    {PRESETS.map(([h, label]) => <button key={h} type="button" aria-pressed={!hoursErr && hours === h} onClick={() => { setHours(h); setHoursRaw(String(h)); setHoursErr(''); }}>{label}</button>)}
                  </div>
                  <label className="hoursinp">
                    <span className="sr">Custom hours</span>
                    <input id="co-hours" type="number" inputMode="numeric" min="1" step="1" value={hoursRaw} aria-invalid={hoursErr ? 'true' : 'false'} aria-describedby="co-hours-err"
                      onChange={(e) => { const v = validateHours(e.target.value, 720); setHoursRaw(e.target.value); setHoursErr(v.error); if (v.hours) setHours(v.hours); }} />
                    <span>hours</span>
                  </label>
                </div>
                <p className="err" id="co-hours-err" role="alert">{hoursErr}</p>
              </div>
            </div>
          </fieldset>
          <fieldset className="co__blk" disabled={locked}>
            <legend>2 · Payment method</legend>
            <div className="pm" role="radiogroup" aria-label="Payment method">
              {([
                ['usdg', netCopy.payUsdg[0], netCopy.payUsdg[1], 'Direct'],
                ['stock', netCopy.payStock[0], netCopy.payStock[1], 'Asset is sold'],
                ['credit', 'Credit', creditCopy[0], creditCopy[1]],
              ] as const).map(([m, b, em, small]) => (
                <label key={m} className="pm__o" data-m={m} aria-busy={m === 'credit' && creditChecking ? true : undefined}>
                  <input type="radio" name="pm" value={m} checked={method === m} disabled={m === 'credit' && !creditReady} onChange={() => setMethod(m)} />
                  <span><b>{b}</b><em>{em}</em><small>{small}</small></span>
                </label>
              ))}
            </div>
            <div className="co__method">
              {method === 'stock' ? (
                <>
                  {stockTokens.length ? (
                    <div className="rowf">
                      <div>
                        <span className="lbl" style={{ display: 'block', font: '600 .875rem/1.3 var(--font-body)', marginBottom: 10 }}>Pay with token</span>
                        <div className="seg" role="group" aria-label="Stock token">
                          {stockTokens.map((t) => <button key={t.address} type="button" aria-pressed={tokenIn === t.address} onClick={() => setTokenIn(t.address)}>{t.symbol}</button>)}
                        </div>
                      </div>
                      <div>
                        <span className="lbl" style={{ display: 'block', font: '600 .875rem/1.3 var(--font-body)', marginBottom: 10 }}>Slippage limit</span>
                        <div className="seg" role="group" aria-label="Slippage limit">
                          {[50, 100, 200].map((b) => <button key={b} type="button" aria-pressed={slippageBps === b} onClick={() => setSlippageBps(b)}>{b / 100}%</button>)}
                        </div>
                      </div>
                    </div>
                  ) : <p className="micro">No stock token is enabled for payment on this network.</p>}
                  <div className="callout callout--warn"><IconWarn /><span><strong>Your tokens are sold.</strong> {netCopy.stockSold}</span></div>
                </>
              ) : method === 'credit' && creditReady && creditData && address ? (
                <CreditBorrow data={creditData} user={address} suggestedUsdg={usdgBal.data !== undefined && usdgBal.data < total ? total - usdgBal.data : total} paid={paidStep} disabled={locked || wrongChain}
                  onBorrowed={() => { setBorrowed(true); void usdgBal.refetch(); }} />
              ) : method === 'credit' ? (
                <div className="callout"><IconInfo /><span><strong>Credit is not available right now.</strong> {netCopy.payCredit} Credit is a loan: you keep your tokens as collateral but owe the borrowed USDG plus interest, with liquidation risk.</span></div>
              ) : (
                <div className="callout"><IconInfo /><span><strong>Direct payment.</strong> {netCopy.direct}</span></div>
              )}
            </div>
          </fieldset>
          <fieldset className="co__blk" disabled={!!intent}>
            <legend>3 · Instance access</legend>
            {session.authenticated ? <SshKeyPicker keys={sshKeysQ} value={sshKeyId} onChange={setSshChoice} /> : <p className="micro">Sign in to choose an SSH public key.</p>}
          </fieldset>
          {sku.source === 'live' ? (
            <div className="callout" id="co-what" role="note">
              <IconInfo />
              <span>
                <strong>What you get.</strong> {units} × {sku.gpu} ({sku.vramGb} GB VRAM), {sku.vcpu} vCPU, {sku.ramGb} GB RAM and {sku.disk}.
                {sku.software ? <> Software: {sku.software}.</> : null}
                {' '}Root SSH access with the public key above. The disk is erased when the order ends, so copy your results first.
                {' '}Billing counts each started hour; full hours you do not use are refunded in USDG.
              </span>
            </div>
          ) : null}
        </div>
        <aside className="co__r" aria-label="Order summary">
          <div className="sum" id="co-sum">
            <h2>Order summary</h2>
            <dl className="rows">
              <div><dt>Instance</dt><dd>{sku.gpu} {sku.vramGb} GB VRAM<small>{sku.region} · {sku.provider}</small></dd></div>
              <div><dt>Quantity × duration</dt><dd>{units} GPU{units > 1 ? 's' : ''} × {hours} h</dd></div>
              <div><dt>Rate</dt><dd>{formatPrice(sku.pricePerHour)} / GPU-hr</dd></div>
              {quote ? <div><dt>Protocol fee</dt><dd>Included<small>{formatPercent(BigInt(quote.feeBps) * 100n, 1)} comes out of the provider payout{netCopy.feeNote}</small></dd></div> : null}
              {quote?.stock ? <div><dt>Maximum tokens pulled</dt><dd className="lmono">{quote.stock.maxAmountIn}<small>base units · USDG above the order amount is returned to your wallet{netCopy.venueNote}</small></dd></div> : null}
              <div className="tot"><dt>{quote ? 'Escrowed for this order' : 'Estimated escrow'}</dt><dd id="co-total">{formatUsdg(total)} <small>{netCopy.usdg}</small></dd></div>
              {usdgBal.data !== undefined && !orderSent ? <div><dt>Your {netCopy.usdg}</dt><dd>{formatUsdg(usdgBal.data)}</dd></div> : null}
            </dl>
            {quote && !intent && quoteLeft !== null ? <p className="lmode"><Countdown seconds={quoteLeft} label="Quote valid" /></p> : null}
            {intent && !orderSent ? (
              <div className="callout" role="status" data-admission={intent.reservationStatus}>
                <IconInfo />
                <span><strong>Capacity reserved.</strong> A one-time order permit was issued for this exact order and wallet. {permitLeft !== null && !['submitted', 'mined'].includes(order.phase) ? <Countdown seconds={permitLeft} label="Permit valid" /> : null}</span>
              </div>
            ) : null}
            {insufficient ? <div className="callout callout--bad" role="alert"><IconWarn /><span>Your {netCopy.usdg} balance is too low for this order.</span></div> : null}
            {error ? <div className="callout callout--bad" id="co-why" role="alert"><IconWarn /><span>{error}</span></div> : null}
            {confirmed === 'confirmed' ? (
              <div className="callout" role="status" id="co-done">
                <IconOk />
                <span>
                  <strong>Payment complete.</strong> {quote ? `${formatUsdg(total)} is held in escrow for this order.` : 'Your payment is held in escrow for this order.'} {netCopy.confirmed} Unused time is refunded to your wallet.
                  {[['Approval', approval.hash], ['Order', order.hash]].filter(([, h]) => h).map(([label, h]) => (
                    <small key={label} className="lmono" style={{ display: 'block', marginTop: 4 }}>{label}: <a href={explorerTxUrl(h!) ?? undefined} target="_blank" rel="noreferrer noopener">{h!.slice(0, 10)}…{h!.slice(-8)}</a></small>
                  ))}
                </span>
              </div>
            ) : (
              <>
                <TxStatus label="Token approval" phase={approval.phase} hash={approval.hash} error={approval.error} />
                <TxStatus label="Order transaction" phase={order.phase} hash={order.hash} error={order.error} />
              </>
            )}
            {confirmed === 'waiting' ? <div className="callout" role="status"><IconInfo /><span>Waiting for EQUIP to confirm the order from the chain. This can take a few blocks.</span></div> : null}
            {confirmed === 'failed' ? <div className="callout callout--bad" role="alert"><IconWarn /><span>The order did not go through. Funds stay in your wallet unless the transaction was mined; check the transaction link.</span></div> : null}
            {confirmed === 'timeout' ? <div className="callout callout--warn" role="status"><IconWarn /><span>Still waiting for confirmation. The order will appear under Instances once EQUIP sees it on-chain.</span></div> : null}
            {action}
            {quote && !intent ? <button className="btn btn--sm btn--plain btn--ghost" type="button" style={{ marginTop: 10 }} onClick={reset}>Change order</button> : null}
            <p className="sum__fine">{netCopy.checkoutFine(chain.name)}</p>
          </div>
        </aside>
      </div>
    </section>
  );
}

export default LiveCheckoutView;
