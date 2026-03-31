# CryptoArtkive — Technology Stack

## Overview
Full-stack blockchain provenance and loan management system for the GLAM sector (Galleries, Libraries, Archives, Museums).

---

## Frontend

| Technology | Purpose |
|-----------|---------|
| **React 19** | UI framework |
| **Vite 7** | Build tool & dev server |
| **TypeScript** | Type safety |
| **Tailwind CSS** | Styling |
| **Framer Motion** | Animations |
| **Wouter** | Client-side routing |
| **Lucide React** | Icon library |
| **React Query** | Data fetching & caching |
| **Zod** | Schema validation |
| **React Hook Form** | Form state management |

---

## Backend

| Technology | Purpose |
|-----------|---------|
| **Express 5** | HTTP server framework |
| **Node.js** | JavaScript runtime |
| **TypeScript** | Type safety |
| **Pino** | Structured logging |
| **CORS** | Cross-origin request handling |
| **Rate Limiting** | Request throttling |
| **Zod** | Request/response validation |

---

## Database

| Technology | Purpose |
|-----------|---------|
| **PostgreSQL** | Relational database |
| **Drizzle ORM** | Type-safe database queries |
| **pg-connection-string** | Connection URL parsing |
| **node-postgres** | PostgreSQL driver |

---

## Blockchain & Web3

| Technology | Purpose |
|-----------|---------|
| **Polygon Amoy** | Testnet for ERC-721 NFTs |
| **ethers.js** | Blockchain interaction library |
| **Web3.js alternative** | Wallet & transaction handling |
| **Smart Contracts** | ERC-721 (Museum & Fundraiser), ERC-20 (MUSE token) |
| **Gasless Relay** | Server-signed transactions (no user gas fees) |

---

## Distributed Storage

| Technology | Purpose |
|-----------|---------|
| **IPFS** | Immutable file storage for artifact metadata & images |
| **CID** | Content-addressed identifiers |

---

## Security & Cryptography

| Technology | Purpose |
|-----------|---------|
| **SHA-256** | Artifact content hashing |
| **secp256k1** | ECDSA signatures for blockchain |
| **bcryptjs** | Password hashing |
| **Bearer Token Auth** | API key authentication |

---

## Payment Processing

| Technology | Purpose |
|-----------|---------|
| **Stripe** | MUSE token & fundraiser payments |
| **Stripe Webhooks** | Real-time transaction verification |

---

## Development & DevOps

| Technology | Purpose |
|-----------|---------|
| **pnpm** | Package manager & monorepo |
| **Monorepo Workspaces** | Shared packages (api-client-react, api-zod, db) |
| **Esbuild** | API bundling |
| **OpenAPI/Swagger** | API specification |
| **Railway** | Production deployment platform |

---

## Data Models

### Artifacts
- Inventory tracking
- Provenance history (blockchain-backed)
- Loan status & dates
- Metadata (artist, dimensions, condition, etc.)
- IPFS CID references (images, metadata)
- SHA-256 content hashes

### Loans
- Artifact rental periods
- Borrower tracking
- Return status

### Fundraising
- NFT campaign creation
- Stripe-based MUSE token sales
- Campaign tracking

### MUSE Token
- ERC-20 on Polygon Amoy
- Airdrop distribution
- Exchange rate tracking
- Wallet integration

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Frontend (React/Vite)                │
│  Landing → Collection → Artifact Detail → Registration  │
└────────────────────────┬────────────────────────────────┘
                         │ HTTPS/REST
┌────────────────────────▼────────────────────────────────┐
│              API Server (Express 5)                      │
│  /api/artifacts, /api/loans, /api/fundraisers, /api/muse│
└────────────────────────┬────────────────────────────────┘
       │                 │                 │
   ┌───▼────┐    ┌──────▼──────┐    ┌─────▼──────┐
   │PostgreSQL   │ Polygon Amoy │    │    IPFS    │
   │(Drizzle)   │  (Blockchain) │    │  (Storage) │
   └──────────┘   └──────────────┘    └────────────┘
       │ Drizzle       │ ethers.js
       │ Provenance    │ Smart Contracts
       │               │ Gasless Relay
```

---

## Environment Configuration

**Required Secrets:**
- `CURATOR_API_KEY` — Authentication for curator endpoints
- `DEPLOYER_PRIVATE_KEY` — Contract deployment signer
- `BACKEND_SIGNER_PRIVATE_KEY` — Gasless relay signer
- `VITE_FUNDRAISER_CONTRACT_ADDRESS` — Frontend reference to fundraiser contract
- `FUNDRAISER_CONTRACT_ADDRESS` — Backend contract address
- `POLYGON_AMOY_RPC` — Amoy testnet RPC endpoint

**Required Environment Variables:**
- `DATABASE_URL` — PostgreSQL connection string
- `ALLOWED_ORIGINS` — CORS whitelist (production: cryptoartkive.com)
- `PORT` — HTTP server port
- `BASE_PATH` — Frontend routing base path (default: `/`)
- `NODE_ENV` — development | production

---

## Performance & Scale

- **Database:** PostgreSQL with indexed provenance & loan queries
- **Caching:** React Query client-side, no server cache layer (stateless)
- **Rate Limiting:** 10 requests/second per curator (write operations)
- **Static Files:** Frontend built as SPA, IPFS for media
- **API Response:** ~100-500ms per request (database dependent)

---

## Security Considerations

✅ **Implemented:**
- Curator API key authentication
- CORS strict origin checking (exact match, not prefix)
- Drizzle ORM parameterized queries (SQL injection prevention)
- Gasless relay with server-side signing
- Bearer token validation

⚠️ **To Address:**
- Rate limiting bypass via distributed requests
- IPFS pinning retention (depends on provider)
- Private key rotation strategy

---

## License
Proprietary — © 2026 Erie Art Company & Brad Ford
