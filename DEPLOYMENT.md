# Deployment Guide — CryptoArchive

This document covers everything needed to deploy CryptoArchive to Railway.

---

## Architecture Overview

In production, **one Railway service** runs everything:

- The Express API server handles all `/api/*` routes
- The same process serves the compiled React frontend as static files
- PostgreSQL is provisioned as a separate Railway database service

---

## Railway Setup Steps

### 1. Create a Railway project

1. Go to [railway.app](https://railway.app) and create a new project
2. Connect your GitHub repository
3. Railway will detect the `railway.toml` at the repo root automatically

### 2. Add a PostgreSQL database

1. In your Railway project, click **+ New** → **Database** → **PostgreSQL**
2. Railway will automatically set `DATABASE_URL` in your service's environment

### 3. Run database migrations

After the first successful deploy, open a Railway shell and run:

```bash
pnpm --filter @workspace/db run push
```

### 4. Set environment variables

Copy every variable from the table below into your Railway service's **Variables** tab.

### 5. Set your custom domain

In Railway → your service → **Settings** → **Networking**, add your domain and Railway will provision TLS automatically.

---

## Environment Variables

Set all of these in Railway's **Variables** tab before the first deploy.

> **Note on naming:** Some variable names in earlier planning docs differ from the names the server code actually reads. Where names differ, a note is included. Always use the exact names in the **Variable** column — those are what the running code looks for.

### Core (Required)

| Variable | Description | How to get it |
|---|---|---|
| `NODE_ENV` | Must be set to `production` | Set to: `production` |
| `DATABASE_URL` | PostgreSQL connection string | Auto-set by Railway when you add a Postgres database |
| `PORT` | Port the server listens on | Auto-set by Railway — do not override |

### Curator Authentication (Required)

| Variable | Description | How to get it |
|---|---|---|
| `CURATOR_API_KEY` | Secret token used to authenticate curator dashboard requests | Generate a strong random string, e.g. `openssl rand -hex 32` |
| `CURATOR_EMAIL` | Email address for curator login | Set to your curator's email address |
| `CURATOR_PASSWORD` | Password for curator login | Set a strong password |

### Application URL & CORS (Required)

| Variable | Description | Example |
|---|---|---|
| `APP_URL` | Full public URL of the deployed app (no trailing slash) | `https://your-domain.com` |
| `ALLOWED_ORIGINS` | Comma-separated list of allowed CORS origins | `https://your-domain.com` |

### Blockchain — MUSE Token (Required for NFT features)

| Variable | Description | How to get it |
|---|---|---|
| `DEPLOYER_PRIVATE_KEY` | Private key of the wallet used for MUSE token relay signing | Export from the wallet used to deploy the MUSE contract. *(Also referred to as `SIGNER_PRIVATE_KEY` in earlier docs — the code uses `DEPLOYER_PRIVATE_KEY`.)* |
| `POLYGON_AMOY_RPC` | RPC endpoint for Polygon Amoy testnet | Default: `https://rpc-amoy.polygon.technology` — use Alchemy/Infura for production reliability. *(Also referred to as `POLYGON_RPC_URL` in earlier docs — the code uses `POLYGON_AMOY_RPC`.)* |
| `MUSEUM_CONTRACT_ADDRESS` | Deployed address of the MUSE ERC-20 token contract | Address of the deployed contract on Polygon Amoy. *(Also referred to as `MUSEUM_TOKEN_ADDRESS` in earlier docs — the code uses `MUSEUM_CONTRACT_ADDRESS`.)* |

### Blockchain — Fundraiser (Required for fundraiser features)

| Variable | Description | How to get it |
|---|---|---|
| `BACKEND_SIGNER_PRIVATE_KEY` | Private key of the backend wallet that signs fundraiser mint transactions | Export from the backend signer wallet. *(Also referred to as `SIGNER_PRIVATE_KEY` in earlier docs — the code uses `BACKEND_SIGNER_PRIVATE_KEY`.)* |
| `FUNDRAISER_CONTRACT_ADDRESS` | Deployed address of the ERC-1155 fundraiser contract | Address of the deployed contract on Polygon Amoy |

### IPFS / Pinata (Required for artwork image & metadata storage)

| Variable | Description | How to get it |
|---|---|---|
| `PINATA_API_KEY` | Pinata API key for pinning files to IPFS | [app.pinata.cloud](https://app.pinata.cloud) → API Keys → New Key |
| `PINATA_SECRET_API_KEY` | Pinata secret API key | Same as above — shown once on creation |

> **Note on Pinata credentials:** Earlier docs referred to a single `PINATA_JWT` variable. The server uses the v1 API key pair (`PINATA_API_KEY` + `PINATA_SECRET_API_KEY`), not a JWT. Set both of these, not a JWT.

### Stripe (Required for credit card NFT purchases)

| Variable | Description | How to get it |
|---|---|---|
| `STRIPE_SECRET_KEY` | Stripe secret key | [dashboard.stripe.com](https://dashboard.stripe.com) → Developers → API keys |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook signing secret | Stripe Dashboard → Developers → Webhooks → your endpoint → Signing secret |

> **Stripe webhook URL**: Register `https://your-domain.com/api/stripe/webhook` as a webhook endpoint in the Stripe Dashboard. Listen for `checkout.session.completed` and `payment_intent.succeeded`.

### Email / SMTP (Required for purchase confirmation emails)

| Variable | Description | Example |
|---|---|---|
| `SMTP_HOST` | SMTP server hostname | `smtp.sendgrid.net` |
| `SMTP_PORT` | SMTP port | `587` |
| `SMTP_USER` | SMTP username | `apikey` (SendGrid) or your email |
| `SMTP_PASS` | SMTP password or API key | Your SMTP password or SendGrid API key |
| `SMTP_FROM` | From address used in outgoing emails | `noreply@your-domain.com` |

### Frontend Build-Time Variables (Required — set before deploying)

These are baked into the React bundle at **build time**. They must be set in Railway before the build runs, not just at runtime.

| Variable | Description | How to get it |
|---|---|---|
| `VITE_FUNDRAISER_CONTRACT_ADDRESS` | ERC-1155 fundraiser contract address shown in the frontend | Same value as `FUNDRAISER_CONTRACT_ADDRESS` |
| `VITE_MUSEUM_TOKEN_ADDRESS` | MUSE token contract address shown in the frontend | Same value as `MUSEUM_CONTRACT_ADDRESS` |

---

## Build & Start Commands

These are already configured in `railway.toml` at the repo root. No manual setup required.

| Step | Command |
|---|---|
| Build | `bash scripts/build-production.sh` |
| Start | `node --enable-source-maps artifacts/api-server/dist/index.mjs` |
| Health check | `GET /api/healthz` |

The build script:
1. Installs all dependencies with `pnpm install --frozen-lockfile`
2. Compiles the API server (TypeScript → ESM bundle via esbuild)
3. Compiles the React frontend (Vite production build)

The compiled frontend is output to `artifacts/museum-archive/dist/public` and served automatically by the API server in production.

Railway will automatically trigger a new build and deploy whenever changes are pushed to files under:
`artifacts/api-server/`, `artifacts/museum-archive/`, `lib/`, `scripts/`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, or `package.json`.

---

## Post-Deploy Checklist

- [ ] `GET https://your-domain.com/api/healthz` returns `200 OK`
- [ ] The curator dashboard loads at `https://your-domain.com`
- [ ] Curator login works with `CURATOR_EMAIL` / `CURATOR_PASSWORD`
- [ ] A test artwork can be viewed in the public gallery
- [ ] Stripe webhook is registered and the signing secret matches `STRIPE_WEBHOOK_SECRET`
