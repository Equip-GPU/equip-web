/**
 * Typed API client for testnet/live modes (ARCHITECTURE.md §4.5). Responses are parsed with the
 * shared Zod schemas (`@equip-gpu/shared/api`); errors map RFC 9457 problem details. Authenticated
 * requests send the session cookie (`credentials: 'include'`) and the CSRF header on mutations.
 * Never falls back to demo data: a failed request surfaces as an ApiError.
 */
import { z } from 'zod';
import {
  BorrowPlanRequest, BorrowPlanResponse, CancelCallResponse, CreateOrderRequest, CreditMarketsResponse, CreditPositionResponse, DisputeRequest, DisputeResponse, EligibilityResponse,
  GpiResponse, HistoryResponse, InstanceAccess, InstanceListResponse, InstanceSummary, NonceResponse, OrderDetail,
  OrderIntentResponse, OrderListResponse, Problem, QuoteRequest, QuoteResponse, ReferencePriceResponse, ReportTxResponse,
  SessionResponse, SkuListing, SkuListResponse, SshKey, SshKeyListResponse, StopCallResponse, TokenListing,
} from '@equip-gpu/shared/api';
import { publicConfig } from '@/lib/public-config';

const SkuTokens = z.object({ items: z.array(TokenListing) });

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly reason?: string,
    readonly correlationId?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

let csrfToken: string | null = null;
/** Set by the session layer after SIWE verification or session refresh. */
export function setCsrfToken(token: string | null): void {
  csrfToken = token;
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  /** Idempotency key for creating POSTs. Reuse the same key when retrying the same intent. */
  idempotencyKey?: string;
  signal?: AbortSignal;
}

/** Upper bound for the on-chain credit read behind `/v1/credit/markets` (eight Morpho markets read by the API). */
const CREDIT_READ_TIMEOUT_MS = 15_000;

export function newIdempotencyKey(): string {
  return crypto.randomUUID();
}

async function request<S extends z.ZodTypeAny>(schema: S | null, path: string, opts: RequestOptions = {}): Promise<z.infer<S>> {
  const base = publicConfig.apiUrl;
  if (!base) throw new ApiError(0, 'NOT_CONFIGURED', 'The API URL is not configured for this build.');
  const method = opts.method ?? 'GET';
  const headers: Record<string, string> = { accept: 'application/json' };
  if (opts.body !== undefined) headers['content-type'] = 'application/json';
  if (method !== 'GET' && csrfToken) headers['x-csrf-token'] = csrfToken;
  if (opts.idempotencyKey) headers['idempotency-key'] = opts.idempotencyKey;
  let res: Response;
  try {
    res = await fetch(`${base}${path}`, {
      method, headers, credentials: 'include', signal: opts.signal,
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
    });
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') throw e;
    if (e instanceof DOMException && e.name === 'TimeoutError') throw new ApiError(0, 'TIMEOUT', 'The EQUIP API took too long to answer. Try again.');
    throw new ApiError(0, 'NETWORK', 'The EQUIP API is unreachable. Check your connection and try again.');
  }
  if (res.status === 204) return undefined as z.infer<S>;
  const text = await res.text();
  let json: unknown = null;
  try { json = text ? JSON.parse(text) : null; } catch { json = null; }
  if (!res.ok) {
    const p = Problem.safeParse(json);
    if (p.success) throw new ApiError(res.status, p.data.code, p.data.detail ?? p.data.title, p.data.reason, p.data.correlationId);
    throw new ApiError(res.status, 'INTERNAL', `Request failed with status ${res.status}.`);
  }
  if (!schema) return json as z.infer<S>;
  const parsed = schema.safeParse(json);
  if (!parsed.success) throw new ApiError(res.status, 'INVALID_RESPONSE', 'The API returned an unexpected response.');
  return parsed.data;
}

export const api = {
  // Auth and eligibility
  nonce: (address: string, chainId: number) => request(NonceResponse, '/v1/auth/nonce', { method: 'POST', body: { address, chainId } }),
  verify: (message: string, signature: string) => request(SessionResponse, '/v1/auth/verify', { method: 'POST', body: { message, signature } }),
  session: () => request(SessionResponse, '/v1/auth/session'),
  logout: () => request(null, '/v1/auth/logout', { method: 'POST' }),
  eligibility: () => request(EligibilityResponse, '/v1/eligibility'),
  attest: (statementVersion: string) => request(null, '/v1/eligibility/attestation', { method: 'POST', body: { statementVersion } }),
  // Catalog
  skus: (cursor?: string) => request(SkuListResponse, `/v1/catalog/skus?limit=100${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`),
  sku: (skuId: string) => request(SkuListing, `/v1/catalog/skus/${encodeURIComponent(skuId)}`),
  referencePrice: () => request(ReferencePriceResponse, '/v1/catalog/reference-price'),
  tokens: () => request(SkuTokens, '/v1/tokens'),
  gpi: () => request(GpiResponse, '/v1/gpi/me'),
  credit: () => request(CreditPositionResponse, '/v1/credit/position'),
  // Bounded: the checkout shows the credit option as "Checking" until this settles, so it must not hang.
  creditMarkets: () => request(CreditMarketsResponse, '/v1/credit/markets', { signal: AbortSignal.timeout(CREDIT_READ_TIMEOUT_MS) }),
  borrowPlan: (body: z.input<typeof BorrowPlanRequest>) => request(BorrowPlanResponse, '/v1/credit/borrow-plan', { method: 'POST', body }),
  // SSH keys
  sshKeys: () => request(SshKeyListResponse, '/v1/account/ssh-keys'),
  addSshKey: (name: string, publicKey: string, key: string) => request(SshKey, '/v1/account/ssh-keys', { method: 'PUT', body: { name, publicKey }, idempotencyKey: key }),
  // Quotes and orders
  quote: (body: z.input<typeof QuoteRequest>, key: string) => request(QuoteResponse, '/v1/quotes', { method: 'POST', body, idempotencyKey: key }),
  admit: (body: z.input<typeof CreateOrderRequest>, key: string) => request(OrderIntentResponse, '/v1/orders', { method: 'POST', body, idempotencyKey: key }),
  intent: (intentId: string) => request(OrderIntentResponse, `/v1/orders/intents/${encodeURIComponent(intentId)}`),
  abandonIntent: (intentId: string) => request(null, `/v1/orders/intents/${encodeURIComponent(intentId)}`, { method: 'DELETE' }),
  reportTx: (intentId: string, kind: 'approval' | 'order', txHash: string, key: string) =>
    request(ReportTxResponse, `/v1/orders/intents/${encodeURIComponent(intentId)}/transactions`, { method: 'POST', body: { kind, txHash }, idempotencyKey: key }),
  reportOrderTx: (orderId: string, kind: 'stop' | 'cancel' | 'dispute', txHash: string, key: string) =>
    request(ReportTxResponse, `/v1/orders/${encodeURIComponent(orderId)}/transactions`, { method: 'POST', body: { kind, txHash }, idempotencyKey: key }),
  orders: () => request(OrderListResponse, '/v1/orders?limit=50'),
  order: (orderId: string) => request(OrderDetail, `/v1/orders/${encodeURIComponent(orderId)}`),
  stopCall: (orderId: string) => request(StopCallResponse, `/v1/orders/${encodeURIComponent(orderId)}/stop-call`, { method: 'POST', body: {} }),
  cancelCall: (orderId: string) => request(CancelCallResponse, `/v1/orders/${encodeURIComponent(orderId)}/cancel-call`, { method: 'POST', body: {} }),
  dispute: (orderId: string, body: z.input<typeof DisputeRequest>, key: string) =>
    request(DisputeResponse, `/v1/orders/${encodeURIComponent(orderId)}/disputes`, { method: 'POST', body, idempotencyKey: key }),
  // Instances and history
  instances: () => request(InstanceListResponse, '/v1/instances?limit=50'),
  instance: (orderId: string) => request(InstanceSummary, `/v1/instances/${encodeURIComponent(orderId)}`),
  access: (orderId: string) => request(InstanceAccess, `/v1/instances/${encodeURIComponent(orderId)}/access`),
  history: (type: 'all' | 'order' | 'release' | 'refund' = 'all') => request(HistoryResponse, `/v1/history?type=${type}&limit=100`),
};
