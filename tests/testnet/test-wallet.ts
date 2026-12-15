/**
 * Injected EIP-1193 test wallet for Playwright (testnet-local project only). The page sees a
 * standard provider announced through EIP-6963; every request is forwarded from Node to a LOCAL
 * ANVIL node, which signs with its unlocked well-known development account #7 (public key material,
 * no value, chain 31337 only). No private key is handled by the test. Never point this at a public
 * network.
 */
import type { Page } from '@playwright/test';

/** Anvil default account #7 (unlocked development account). */
export const ANVIL_TEST_ADDRESS = '0x14dC79964da2C08b23698B3D3cc7Ca32193d9955' as const;

async function rpc(url: string, method: string, params: unknown[]): Promise<unknown> {
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) });
  const j = (await r.json()) as { result?: unknown; error?: { code: number; message: string } };
  if (j.error) throw new Error(`${j.error.code}: ${j.error.message}`);
  return j.result;
}

export async function injectTestWallet(page: Page, rpcUrl: string): Promise<`0x${string}`> {
  const chainId = await rpc(rpcUrl, 'eth_chainId', []);
  if (chainId !== '0x7a69') throw new Error('The injected test wallet only runs against a local Anvil chain (31337).');
  const address = ANVIL_TEST_ADDRESS;
  await page.exposeFunction('__equipTestWalletRpc', async (method: string, params: unknown[]): Promise<unknown> => {
    switch (method) {
      case 'eth_requestAccounts':
      case 'eth_accounts': return [address];
      case 'wallet_switchEthereumChain':
      case 'wallet_addEthereumChain': return null;
      case 'wallet_requestPermissions':
      case 'wallet_getPermissions': return [{ parentCapability: 'eth_accounts' }];
      case 'eth_sendTransaction': return rpc(rpcUrl, method, [{ ...(params[0] as object), from: address }]);
      default: return rpc(rpcUrl, method, params);
    }
  });
  await page.addInitScript(() => {
    type Listener = (...a: unknown[]) => void;
    const listeners = new Map<string, Set<Listener>>();
    const provider = {
      isEquipTestWallet: true,
      request: async ({ method, params }: { method: string; params?: unknown[] }) =>
        (window as unknown as { __equipTestWalletRpc: (m: string, p: unknown[]) => Promise<unknown> }).__equipTestWalletRpc(method, params ?? []),
      on: (e: string, l: Listener) => { if (!listeners.has(e)) listeners.set(e, new Set()); listeners.get(e)!.add(l); },
      removeListener: (e: string, l: Listener) => { listeners.get(e)?.delete(l); },
    };
    const info = { uuid: 'b3c1f2d4-0000-4000-8000-000000000007', name: 'EQUIP Test Wallet (Anvil)', icon: 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22/%3E', rdns: 'com.equipgpu.testwallet' };
    const announce = (): void => { window.dispatchEvent(new CustomEvent('eip6963:announceProvider', { detail: Object.freeze({ info, provider }) })); };
    window.addEventListener('eip6963:requestProvider', announce);
    announce();
  });
  return address;
}

/** Builds an OpenSSH ed25519 public key line from a fresh key pair (the private key is discarded). */
export async function freshSshPublicKey(): Promise<string> {
  const { generateKeyPairSync } = await import('node:crypto');
  const { publicKey } = generateKeyPairSync('ed25519');
  const raw = publicKey.export({ format: 'der', type: 'spki' }).subarray(-32);
  const enc = (b: Buffer) => { const l = Buffer.alloc(4); l.writeUInt32BE(b.length); return Buffer.concat([l, b]); };
  const blob = Buffer.concat([enc(Buffer.from('ssh-ed25519')), enc(raw)]);
  return `ssh-ed25519 ${blob.toString('base64')} equip-e2e`;
}

/**
 * Claims mock USDG for the test account from the MockUSDG faucet (TESTNET/LOCAL ONLY, enabled by
 * DeployLocal: 1,000 mUSDG per address per day). A cooldown revert is ignored when a balance exists.
 */
export async function fundTestWallet(rpcUrl: string, usdg: `0x${string}`): Promise<void> {
  const rpc = async (method: string, params: unknown[]) => {
    const r = await fetch(rpcUrl, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) });
    return (await r.json()) as { result?: string; error?: { message: string } };
  };
  await rpc('eth_sendTransaction', [{ from: ANVIL_TEST_ADDRESS, to: usdg, data: '0xde5f72fd' }]);
  await rpc('evm_mine', []);
}
