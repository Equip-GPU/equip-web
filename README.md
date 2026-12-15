<p align="center">
  <img src=".github/assets/logo-equip.png" alt="EQUIP logo" width="112" height="112" />
</p>

<h1 align="center">equip-web</h1>

<p align="center">
  <b>AI equity in, GPU power out.</b><br />
  <i>The EQUIP web app: browse GPUs, pay with USDG, stock tokens or credit, and run your instance.</i>
</p>

<p align="center">
  <a href="https://equipgpu.com">Website</a> ·
  <a href="https://equipgpu.com/marketplace">Marketplace</a> ·
  <a href="https://equipgpu.com/docs">Docs</a> ·
  <a href="https://x.com/EquipGPU">X</a> ·
  <a href="https://github.com/Equip-GPU/equip-backend">equip-backend</a> ·
  <a href="https://github.com/Equip-GPU/equip-contracts">equip-contracts</a>
</p>

<p align="center">
  <img alt="Next.js" src="https://img.shields.io/badge/next.js-16-fbfbf9?style=flat-square&labelColor=091016" />
  <img alt="React" src="https://img.shields.io/badge/react-19-9fc5df?style=flat-square&labelColor=091016" />
  <img alt="wagmi" src="https://img.shields.io/badge/wagmi-3-b4c5d2?style=flat-square&labelColor=091016" />
  <img alt="Network" src="https://img.shields.io/badge/network-Robinhood%20Chain%204663-467aa2?style=flat-square&labelColor=091016" />
  <img alt="CI" src="https://github.com/Equip-GPU/equip-web/actions/workflows/ci.yml/badge.svg" />
</p>

> EQUIP is an independent project. It is not affiliated with any company whose shares are referenced by a stock token,
> and it does not issue securities or provide investment advice. $EQUIP has not launched and no token contract exists.

---

## Overview

EQUIP lets anyone rent GPU instances and pay with what they already hold on Robinhood Chain:

- **USDG** directly,
- **tokenized AI stocks**, sold for USDG inside the same payment transaction, or
- **credit**: USDG borrowed on Morpho against stock tokens, straight from the user's wallet.

Every order is paid into an on-chain escrow, not to a person. The provider is paid per hour of compute that was
actually delivered, and unused hours go back to the buyer in USDG. This repository is the site at
[equipgpu.com](https://equipgpu.com): landing page, marketplace, checkout, instances, dashboard, history and docs.

### What you can do

| | |
|---|---|
| **Browse** | Compare GPU listings with live availability, price per GPU-hour, VRAM, machine size and pre-installed software |
| **Pay** | Check out in USDG, with a stock token (swapped through 0x) or with USDG borrowed on Morpho |
| **Run** | Get direct SSH access to the instance with your own ed25519 key; EQUIP never sees the private key |
| **Stop** | End early at any time; you pay for started hours and the rest is refunded on-chain |
| **Track** | Follow orders, escrow releases, refunds and credit positions in the dashboard |
| **Check your GPI** | The GPU Power Index shows how many GPU-hours your stock tokens could pay for |

## How it works

```mermaid
flowchart LR
    A([Choose a GPU]) --> B{Pay with}
    B -->|USDG| E
    B -->|Stock token| S[PayRouter<br/>swap through 0x]
    B -->|Credit| M[Borrow USDG on Morpho<br/>from your wallet]
    S --> E[GpuEscrow<br/>holds the order]
    M --> E
    E --> P[Provider starts<br/>the instance]
    P --> R[Running<br/>SSH with your key]
    R -->|each hour| H[Hourly release<br/>to the provider]
    R -->|stop or expiry| X[Refund of unused<br/>hours in USDG]

    classDef chain fill:#122233,stroke:#467aa2,color:#dbe9f4;
    classDef user fill:#16202a,stroke:#9fc5df,color:#fbfbf9;
    class E,S,H,X chain;
    class A,B,M,P,R user;
```

### Payment paths

| Path | What happens | What you keep |
|---|---|---|
| **USDG** | Exact USDG approval, then the order transaction | Nothing changes hands except the order amount |
| **Stock token** | `PayRouter` pulls the token, swaps it to USDG through 0x within your slippage limit, escrows the order and returns any USDG surplus | The tokens you spend are sold |
| **Credit** | Step 1: supply stock tokens as collateral and borrow USDG on Morpho, from your own wallet. Step 2: pay the order in USDG | You keep the collateral, but owe the debt plus interest; collateral can be liquidated if its price falls |

EQUIP never holds collateral or debt and asks for no Morpho authorization. Every wallet call the API prepares is
re-encoded in the browser from a pinned list of reviewed markets and refused if a single byte differs.

## Architecture

```mermaid
flowchart LR
    U[Browser] --> W[equip-web<br/>Next.js on Vercel]
    W -- same-origin relay /api/v1 --> A[equip-backend API]
    U -- wallet signs --> C[Robinhood Chain<br/>GpuEscrow · PayRouter · Morpho]
```

- **Same-origin API relay.** The browser calls `/api/v1/*` on the site; a server route forwards to the API, so the
  `__Host-` session cookie stays first-party.
- **The wallet signs everything.** Payments, approvals and Morpho calls are signed in the user's wallet (EIP-6963
  browser wallets through wagmi and viem). Approvals are exact amounts, never unlimited.
- **Shared contracts with the backend.** API schemas, ABIs, contract registries and credit call encoding come from
  the `@equip-gpu/*` packages published by [`equip-backend`](https://github.com/Equip-GPU/equip-backend).
- **Static where possible.** Public pages are prerendered; private pages are authenticated and `noindex`.

### Tech stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack), React 19, TypeScript strict |
| Web3 | wagmi 3, viem 2, TanStack Query |
| Styling | Design tokens in CSS, Tailwind CSS 4 |
| Validation | Zod schemas shared with the API |
| Tests | Vitest and Testing Library, Playwright (e2e desktop and mobile, SEO, accessibility with axe), Lighthouse |

## Repository layout

| Path | Contents |
|---|---|
| `src/app` | Routes: landing, marketplace, checkout, instances, dashboard, history, docs, legal pages, API relay, OG images, sitemap and robots |
| `src/components` | Brand, layout, landing sections, app views and primitives |
| `src/live` | Live data layer: session, wallet, API client, checkout and credit flows |
| `src/content` | Copy, docs content and public contract addresses |
| `src/styles` | Design tokens and component styles |
| `tests` | Playwright suites |
| `scripts` | Lighthouse runner |

## Getting started

Requires Node.js 24 (`.nvmrc`), pnpm through Corepack, and a GitHub token (classic) with only `read:packages`
to install the `@equip-gpu/*` packages. pnpm reads registry credentials only from user-level config, so add the
token reference to `~/.npmrc` once and keep the token itself in your shell:

```bash
echo '//npm.pkg.github.com/:_authToken=${NPM_TOKEN}' >> ~/.npmrc
export NPM_TOKEN=<token with read:packages>
corepack enable pnpm
pnpm install
cp .env.example .env.local
pnpm dev                 # http://localhost:3000 with labeled demo data, no wallet or chain needed
```

```bash
pnpm lint
pnpm typecheck
pnpm test                # unit and component tests
pnpm build
pnpm test:browser        # Playwright suites against the production build (run pnpm build first)
pnpm perf:lighthouse     # lab Lighthouse runs, written to .lighthouse/
```

To use real data, run [`equip-backend`](https://github.com/Equip-GPU/equip-backend) locally and set
`NEXT_PUBLIC_DATA_MODE`, `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_CHAIN_ID` (see `.env.example`).

## Design principles

1. **The escrow pays for delivered compute only.** Billing starts when the instance is reachable, not when you pay.
2. **No silent approvals.** Token approvals are exact amounts; EQUIP never asks for unlimited allowance or Morpho authorization.
3. **The buyer's SSH key stays the buyer's.** EQUIP stores only the public key and never sets a password.
4. **Mock data is always labeled.** Demo listings say so; live listings come from the API.
5. **No claims the data cannot support.** No promised returns, no investment language, no fake activity.
6. **Accessible and fast.** Keyboard and screen reader support are tested on every public page.

## Related repositories

| Repository | Contents |
|---|---|
| [`equip-backend`](https://github.com/Equip-GPU/equip-backend) | API, worker, indexer and the shared `@equip-gpu/*` packages |
| [`equip-contracts`](https://github.com/Equip-GPU/equip-contracts) | `GpuEscrow`, `PayRouter`, `ProviderRegistry`, deployments |

## Risk

**Mainnet uses real funds.** The contracts passed an internal security review and have not been independently
audited. Paying with a stock token sells it. Borrowing on Morpho costs interest, and collateral can be liquidated if
its price falls. GPU providers can fail; failed starts are refunded, but no uptime is guaranteed. Read the
[risk disclosure](https://equipgpu.com/risk-disclosure) before using EQUIP. Nothing here is investment, legal or tax
advice.

Report vulnerabilities privately as described in [SECURITY.md](SECURITY.md).
