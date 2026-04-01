# Museum Archive — Blockchain Provenance & Loan Management System

## Overview

A full-stack system for gasless artwork provenance and loan management on EVM blockchains, built for the GLAM (Galleries, Libraries, Archives, and Museums) sector.

## Architecture

```text
museum-archive/
├── artifacts/
│   ├── api-server/         # Express 5 API server
│   └── museum-archive/     # React + Vite Curator's Dashboard
├── contracts/              # Hardhat + Solidity smart contracts (ERC-721 + EIP-2771)
├── ingestion/              # Python ingestion pipeline (SHA-256 + IPFS + Linked Art)
├── lib/
│   ├── api-spec/           # OpenAPI 3.1 spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
└── scripts/                # Utility scripts
```

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (zod/v4), drizzle-zod
- **API codegen**: Orval (from OpenAPI spec)
- **Frontend**: React + Vite + Tailwind CSS + shadcn/ui
- **Blockchain**: Solidity 0.8.20 + ERC-721 + EIP-2771 (Hardhat)
- **IPFS**: Pinata pinning service integration
- **Metadata standard**: Linked Art / CIDOC-CRM JSON-LD

## Database Schema

- `artifacts` — Artwork records (inventory number, title, artist, classification, IPFS CIDs, token ID)
- `provenance_events` — Immutable event log (ARCHIVED, MINTED, TRANSFERRED, LOAN_INITIATED, LOAN_CONCLUDED, METADATA_UPDATED, NOTE)
- `loans` — Loan agreements (borrower, dates, status, agreement CID)

## Bulk CSV Import (Task #2 — Complete)

- `POST /api/artifacts/validate-csv` — Server-side CSV parse + per-row validation (required fields, classification enum, within-batch duplicates, DB duplicate check). Returns `{ rows, validCount, invalidCount, hasErrors }`.
- `POST /api/artifacts/bulk` — Atomic all-or-nothing import via `db.transaction()`. Pre-validates for inventory number conflicts (batch + DB), then inserts all rows + provenance events in a single transaction. Returns 409 if any conflict detected.
- Frontend: Bulk Import mode on Register page. File upload → server-side validation preview table → Import button (disabled if any row has errors). CSV template covers 36 fields (all artifact schema fields). Import uses server-validated rows directly — no client-side re-parse.
- API client: `useValidateCsv` + `useBulkCreateArtifacts` hooks in `lib/api-client-react`.

## API Schema Fix (Task #10 — Complete)

- `CreateArtifactRequest` OpenAPI spec expanded to include all 29 extended fields (`sha256Hash`, `imageCid`, `metadataCid`, `visibility`, `accessionDate`, and all 24 preservation metadata fields). Regenerated Zod + React Query schemas via Orval.
- `handleRouteError` now detects PostgreSQL unique constraint violations (code `23505`) and returns a user-friendly `409 Conflict` with message "An artifact with this inventory number already exists." instead of a generic 500.

## Landing Page & Navigation

- **Landing page** at `/` — Full-screen marketing page (no sidebar) with hero section, feature cards, "How It Works" steps, and CTA. Uses framer-motion scroll animations.
- **Collection** moved from `/` to `/collection` — All internal links updated (sidebar nav, register redirect, reset-password redirect).
- **Sidebar logo** links back to landing page (`/`).
- **Routes**: `/` (Landing), `/collection` (Collection), `/register`, `/artifact/:id`, `/artifact/:id/certificate`, `/loans`, `/loans/new`, `/fundraising`, `/fundraising/new`, `/store`, `/store/:id`, `/reset-password`.

## Private Artifact Mode (Task #5 — Complete)

- `artifacts.visibility` column (text, default `"public"`) added to DB schema via Drizzle push
- `GET /api/artifacts` — filters out `visibility = 'private'` records when no valid curator key header (`x-curator-key` or `Authorization: Bearer`) is present; curators see all artifacts
- `POST /api/artifacts` — accepts `visibility: "public" | "private"` (default `"public"`)
- `PUT /api/artifacts/:id` — accepts `visibility: "public" | "private"` to toggle
- Frontend collection (`/`): Private artifact cards show a "Private" badge (EyeOff icon, slate styling) — visible to curators only
- Frontend artifact detail (`/artifact/:id`): Toggle button in header showing "Public"/"Private" with Eye/EyeOff icon — curator-only, fires PATCH to update visibility
- Register form (`/register`): "Visibility" SelectField in Core tab, options `["public", "private"]`, default `"public"`

## API Routes (`/api`) — Security Notes

- **Authentication**: `requireApiKey` middleware fails closed (503) when `CURATOR_API_KEY` env var is missing. Accepts key via `Authorization: Bearer <key>` or `x-curator-key` header.
- **Auth flow**: Frontend prompts user for curator key, verifies via `POST /api/auth/verify`, stores locally. No server-side token endpoint (removed for security).
- **CORS**: Origins validated via strict subdomain regex for `*.replit.dev` and `*.replit.app` (not loose `includes()` matching).
- **Purchase atomicity**: All purchase routes (`record-crypto-purchase`, `record-token-purchase`, Stripe fulfillment) use `db.transaction()` with SQL-level atomic increment (`COALESCE(sold_count, 0) + quantity`) and conditional WHERE clause to prevent overselling under concurrent requests.
- **Stripe idempotency**: Webhook fulfillment marks purchase as `minting` before on-chain mint to prevent duplicate processing from concurrent webhook deliveries.
- `POST /api/artifacts/:id/provenance` — Validated: `eventType` must be from the allowed enum; `txHash` must match `0x[0-9a-fA-F]{64}`; `description` max 1000 chars
- `GET /api/artifacts` — SQL-level WHERE clause (no full-table JS scan)
- `GET /api/loans` — SQL-level WHERE clause (no full-table JS scan)
- `PUT /api/artifacts/:id` — METADATA_UPDATED provenance event only fires when curatorial fields change, not for blockchain-only updates (tokenId, contractAddress)

## NFT Fundraising (Task #6 — Complete)

- **Smart contract**: `contracts/contracts/FundraiserEdition.sol` — ERC-1155, OpenZeppelin, deploy script targets Polygon Amoy testnet
- **DB schema**: `fundraiser_campaigns` + `fundraiser_purchases` tables in `lib/db/src/schema/fundraisers.ts`
- **API routes** (all prefixed `/api/fundraisers`):
  - `GET /` — List active campaigns (public)
  - `POST /` — Create campaign (curator-gated)
  - `GET /:id` — Get campaign detail (public)
  - `PATCH /:id` — Update campaign status/fields (curator-gated)
  - `GET /:id/purchases` — List purchases for a campaign (curator-gated)
  - `POST /:id/record-crypto-purchase` — Record a MATIC wallet purchase + on-chain mint
  - `POST /:id/stripe-checkout` — Create Stripe checkout session for credit card payment
  - `POST /stripe-webhook` — Handle Stripe webhook events (raw body required for signature verification)
- **Frontend pages**:
  - `/fundraising` — Curator dashboard: stats (active, sold, total editions) + campaign card grid
  - `/fundraising/new` — Create campaign form: title, description, edition size, prices, IPFS image upload, recipient wallet
  - `/store` — Public NFT Store: active campaign grid with edition progress
  - `/store/:id` — Campaign detail: dual purchase flow (crypto wallet via wagmi + Stripe credit card)
- **OpenAPI spec**: `BulkCreateArtifactsBody`, `ValidateCsvBody`, and related schemas added to `lib/api-spec/openapi.yaml` with `/artifacts/validate-csv` + `/artifacts/bulk` endpoints so they are properly code-generated
- **MUSE Token Payment (Task #7 — Complete)**:
  - New `priceToken` field in DB (`price_token NUMERIC(30,8)`) — stores MUSE token price per edition
  - `TokenPurchase.tsx`: real on-chain MUSE balance via `useReadContract` (balanceOf), real allowance check before approve step (skips approve if allowance already sufficient), uses `campaign.priceToken` (not `priceUsd`)
  - `record-token-purchase` route hardened: checks `receipt.status === "success"`, validates `receipt.to` matches fundraiser contract, filters log events by contract address before decoding
  - `register-onchain` ABI updated to 6-arg signature (adds `tokenPrice` as `parseUnits(priceToken, 18)`)
  - Create campaign form adds "Price (MUSE)" input; fundraising/store/store-detail pages display MUSE price in amber
  - SOP Section 12 added: full environment variable reference table for backend + frontend
- **Environment variables needed for full on-chain support**: `FUNDRAISER_CONTRACT_ADDRESS`, `BACKEND_SIGNER_PRIVATE_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `VITE_FUNDRAISER_CONTRACT_ADDRESS` (frontend), `MUSEUM_TOKEN_ADDRESS` (backend MUSE token), `VITE_MUSEUM_TOKEN_ADDRESS` (frontend MUSE token)

## Analytics Dashboard

- **Route**: `/dashboard` — Real-time overview of the registry
- **API endpoint**: `GET /api/stats/dashboard` — Aggregated stats (public-only, no auth required)
  - Artifact counts (total, public, minted, on-loan, unminted)
  - Provenance event totals (scoped to public artifacts)
  - Loan stats (total, active, concluded)
  - Fundraising stats (campaigns, editions sold, purchases)
  - Classification breakdown (group-by with counts)
  - Recent provenance activity (last 10 events, public artifacts only)
- All 7 DB queries run in parallel via `Promise.all` for performance
- Sidebar nav updated: Dashboard link added for both public and curator views

## API Routes (`/api`)

- `GET /api/healthz` — Health check
- `GET /api/artifacts` — List artworks (filter by status, classification)
- `POST /api/artifacts` — Register new artwork
- `GET /api/artifacts/:id` — Get artwork detail
- `PUT /api/artifacts/:id` — Update artwork metadata
- `GET /api/artifacts/:id/provenance` — Get provenance event timeline
- `POST /api/artifacts/ingest` — SHA-256 + IPFS upload + Linked Art JSON-LD generation
- `POST /api/artifacts/validate-csv` — Server-side CSV validation
- `POST /api/artifacts/bulk` — Bulk artifact import
- `GET /api/loans` — List loans (filter by status)
- `POST /api/loans` — Register a new loan
- `GET /api/loans/:id` — Get loan detail
- `POST /api/loans/:id/conclude` — Conclude active loan

## Smart Contracts (`/contracts`)

- `contracts/MuseumArchive.sol` — ERC-721 + EIP-2771 gasless museum archive contract
  - `CURATOR_ROLE` — Can mint (archiveArtifact) and update metadata
  - `REGISTRAR_ROLE` — Can initiate and conclude loans
  - `DEFAULT_ADMIN_ROLE` — Can pause contract and manage roles
  - Loan locking via `_update()` override
- Deploy to Polygon with Hardhat: `cd contracts && npm run deploy:testnet`
- Gasless setup: Register on Biconomy Dashboard after deployment

## Python Ingestion Pipeline (`/ingestion`)

- `ingest.py` — Full SHA-256 + IPFS + Linked Art JSON-LD pipeline
- Single artwork: `python ingest.py --file ./scans/artwork.jpg`
- Batch CSV: `python ingest.py --batch artworks_sample.csv`
- Requires: `PINATA_API_KEY`, `PINATA_SECRET_API_KEY` env vars

## Security Hardening (Task #14 — Complete)

- **Secrets removed from `.env` files**: Deployer private key, Pinata API key/secret/JWT moved to Replit Secrets. `.env` files now contain only non-sensitive RPC URLs. `.gitignore` updated to exclude `.env` files.
- **Stripe webhook hardened**: Webhook handler now rejects with 503 when `STRIPE_WEBHOOK_SECRET` is not set, preventing unsigned payloads from triggering fulfillment.
- **CORS tightened**: In production (`NODE_ENV=production`), requests are rejected if `ALLOWED_ORIGINS` is empty — an explicit allowlist is required.
- **FundraiserEdition.sol**: `mint()` uses `call` instead of `transfer` (avoids 2300 gas stipend issue); `toggleCampaign` validates campaign exists; `withdraw()` uses `call`; `receive() external payable` removed to prevent accidental deposits.
- **MuseumArchive.sol**: `updateMetadata` existence check uses counter-based validation (`tokenId <= _tokenIdCounter`) instead of `ownerOf` which reverts with a confusing ERC-721 error.
- **MuseumToken.sol**: `getTimeUntilNextClaim` uses `unchecked` block for subtraction since underflow is guarded by the preceding `if`.
- **PATCH /fundraisers/:id**: `editionSize` cannot be reduced below current `soldCount`; `contractCampaignId` validates as non-negative integer via Zod `z.number().int().min(0)`.
- **Zod schemas added to fundraiser routes**: All fundraiser endpoints (create, record-crypto-purchase, record-token-purchase, stripe-checkout, PATCH) now use Zod schemas for runtime input validation, matching the pattern used in artifact routes.
- **On-chain verification deduplicated**: `record-crypto-purchase` and `record-token-purchase` now share a single `verifyOnChainMint()` utility in `verify-onchain.ts`.

## Environment Variables Required

- `DATABASE_URL` — Auto-provided by Replit
- `PINATA_API_KEY` — Pinata API key for IPFS uploads (optional; pipeline runs in demo mode without)
- `PINATA_SECRET_API_KEY` — Pinata secret key
- For contracts deployment: `DEPLOYER_PRIVATE_KEY`, `POLYGON_AMOY_RPC_URL`

## Multi-Tenant SaaS Architecture (Tasks T001–T003 — Complete)

### Overview
The system now supports fully isolated multi-tenant data using path-based routing (`/:orgSlug/`). Each museum/institution has its own organisation with isolated artifacts, loans, and fundraiser campaigns.

### Database Changes
- `organisations` table: `id`, `slug`, `name`, `logoUrl`, `curatorKey` (SHA-256 hash), `createdAt`
- `artifacts.orgId` — nullable FK to `organisations.id` (nullable for backward compat)
- `loans.orgId` — nullable FK to `organisations.id`
- `fundraiser_campaigns.orgId` — nullable FK to `organisations.id`
- Uniqueness constraint changed from `inventoryNumber` → `(orgId, inventoryNumber)` composite
- Seeded default org: `slug=demo`, `name=CryptoArtkive Demo`, curatorKey = SHA-256 of the global CURATOR_API_KEY
- All 12 existing artifacts backfilled to `orgId = 1` (demo org)

### API Changes
- `resolveOrg` middleware: reads `X-Org-Slug` header → attaches `req.org` (id, slug, curatorKey) to all requests
- `requireApiKey` middleware: checks `req.org.curatorKey` first (per-org), falls back to global `CURATOR_API_KEY`
- `POST /api/auth/verify` accepts `{ key, orgSlug? }` — validates against org's curatorKey when orgSlug provided
- All artifact, loan, and fundraiser routes filter/insert with `orgId` from `req.org`
- New routes: `GET /api/orgs`, `GET /api/orgs/:slug`, `POST /api/orgs` (admin-gated via global curator key)

### Frontend Changes
- **Routing**: `/` → OrgSelector; `/:orgSlug/*` → org-scoped app (nested wouter router with `base="/${orgSlug}"`)
- **OrgContext** (`contexts/org-context.tsx`): resolves org from API, sets `X-Org-Slug` header getter synchronously on render for all API client calls
- **AuthContext** (`contexts/auth-context.tsx`): per-org localStorage keys (`curator_role_${slug}`, `curator_key_${slug}`) and per-org key verification
- **OrgSelector** (`pages/org-selector.tsx`): lists all orgs at `/`, links to `/:slug/dashboard`
- **Admin page** (`pages/admin.tsx`): create new orgs at `/admin` (requires global curator key)
- **Layout**: shows org name below logo; "All Organisations" link navigates back to `/`
- **API client** (`lib/api-client-react/custom-fetch.ts`): added `setOrgSlugGetter` — injects `X-Org-Slug` header on every request

## Root Scripts

- `pnpm run build` — typecheck + build all packages
- `pnpm run typecheck` — typecheck all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API client + Zod schemas
- `pnpm --filter @workspace/db run push` — push DB schema changes
