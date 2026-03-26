# Crypto-Artkive Standard Operating Procedure

**Version 1.0 | Effective: March 2026**

---

## Overview

Crypto-Artkive is a blockchain-backed registry and fundraising platform for museums and cultural institutions. It provides an immutable, cryptographically verifiable record of artwork — from registration through transfers, loans, and on-chain minting as NFTs.

The platform serves two types of users:
- **Curators** — Museum staff who register, manage, and archive the collection
- **Visitors** — The public who browse and purchase NFT editions from the store

---

## Section 1 — Access & Roles

### 1.1 Curator Access
Curators log in by entering their Curator Key in the platform header. Once authenticated, all management tools become visible. Without a key, the platform operates in public visitor mode.

### 1.2 Visitor Access
No account required to browse the collection or store. To purchase NFT editions with crypto, visitors connect a Web3 wallet (MetaMask). To purchase via credit card, they use Stripe checkout.

---

## Section 2 — Registering an Artwork

**Who:** Curator only

### 2.1 Navigate to Register
Click "Register" in the navigation menu.

### 2.2 Complete Five Data Tabs

| Tab | What to Fill In |
|---|---|
| **Core** | Title, artist, date, classification, description, inventory number, visibility (public/private) |
| **Administrative** | Acquisition method, date, price, rights holder, copyright status, credit line |
| **Technical** | Dimensions, weight, medium, materials, condition, format details |
| **Installation** | Display requirements, spatial notes, equipment needed |
| **Preservation** | Conservation history, storage requirements, handling, obsolescence risk |

### 2.3 Upload Artwork Image (Optional but Recommended)
1. Click "Ingest Image"
2. System generates SHA-256 fingerprint (tamper-evident digital signature)
3. Image uploads to IPFS with a CID (Content Identifier)
4. Linked Art metadata record is created
5. Both CIDs are saved with the artifact

### 2.4 Submit
Click "Register Artwork" — the artifact is saved and appears in the collection.

---

## Section 3 — Minting an Artwork on the Blockchain

**Who:** Curator only | **When:** After artifact is registered and ingested

### 3.1 Open the Artifact
Go to Collection, find the artwork, click its card.

### 3.2 Mint to Blockchain
Click the "Mint" button on the artifact detail page. The system submits a gasless transaction to Polygon — no personal wallet funds required.

### 3.3 Verify
Once confirmed, the artifact displays a Token ID and transaction hash. The Provenance Timeline shows a new **MINTED** event. Click the hash to view it on the block explorer.

---

## Section 4 — Viewing & Managing Provenance

**Who:** Anyone can view; only curators can add notes

### 4.1 Access the Timeline
Open any artifact detail page and scroll to the Provenance Timeline.

### 4.2 Provenance Event Types

| Event | Meaning |
|---|---|
| **ARCHIVED** | Artifact was first registered |
| **MINTED** | Artwork was recorded on blockchain |
| **TRANSFERRED** | Ownership/custody transferred |
| **LOAN_INITIATED** | Loan to another institution started |
| **LOAN_CONCLUDED** | Artifact returned from loan |
| **METADATA_UPDATED** | Curatorial information changed |
| **NOTE** | Manual note added by curator |

### 4.3 Print a Certificate
From the artifact detail page, click "Print Certificate" for a printable provenance certificate.

---

## Section 5 — Managing Artwork Visibility

**Who:** Curator only

### 5.1 Set Visibility on Registration
In the Core tab of the Register form, set Visibility to **Public** or **Private**.

### 5.2 Toggle Visibility on Existing Artwork
Open the artifact detail page. Click the Eye icon in the header to toggle between Public/Private. Private artifacts are hidden from visitors but visible to curators (shown with "Private" badge).

---

## Section 6 — Bulk Importing Artwork Records

**Who:** Curator only | **When:** Onboarding large collections

### 6.1 Download CSV Template
On the Register page, switch to "Bulk Import" mode and download the template (covers all 36 metadata fields).

### 6.2 Fill Out CSV
Complete one row per artwork. Required fields:
- Inventory Number
- Title
- Artist
- Classification

### 6.3 Upload and Validate
Upload the CSV file. The system validates every row server-side and shows a preview table. Rows with errors are highlighted. Fix errors and re-upload until all rows are valid.

### 6.4 Import
Click "Import" — this is all-or-nothing. All records insert simultaneously. If any record fails, none are imported.

---

## Section 7 — Managing Loans

**Who:** Curator only

### 7.1 Initiate a Loan
1. Navigate to Loans > "Initiate Loan"
2. Select the artifact
3. Enter borrowing institution, start date, end date, agreement notes
4. Submit — the loan is saved and a LOAN_INITIATED event is recorded

### 7.2 View Active Loans
The Loan Registry page lists all loans with status, borrowing institution, and duration. Filter by status.

### 7.3 Conclude a Loan
Find the loan in the registry and click "Conclude" — this records LOAN_CONCLUDED and marks the artifact as returned.

---

## Section 8 — Creating an NFT Fundraising Campaign

**Who:** Curator only

### 8.1 Navigate to Fundraising
Click "Fundraising" in navigation (curator view). Click "New Campaign".

### 8.2 Fill in Campaign Details
- Title and description
- Number of editions (total NFTs available)
- Price per edition in USD (for Stripe)
- Price per edition in MATIC (for crypto)
- Campaign image (uploaded to IPFS)
- Recipient wallet address (where proceeds go)

### 8.3 Submit & Register On-Chain
Save the campaign — it appears in the fundraising dashboard. Click "Register On-Chain" on the campaign card to deploy to Polygon. Once registered, it's purchasable in the public store.

### 8.4 Manage Campaigns
- Toggle campaigns Active/Paused anytime
- View editions sold and remaining
- Review full purchase history

---

## Section 9 — Purchasing from the NFT Store (Visitor)

**Who:** Anyone (public)

### 9.1 Browse the Store
Navigate to the Store page. Active campaigns are shown as cards with edition progress, price, and description.

### 9.2 Purchase with Cryptocurrency (MATIC)
1. Open a campaign
2. Connect your Web3 wallet (MetaMask)
3. Select quantity
4. Click "Buy with MATIC"
5. Confirm in your wallet
6. Once blockchain confirms, the NFT edition is minted to your wallet

### 9.3 Purchase with Credit Card (Stripe)
1. Open a campaign
2. Select quantity
3. Click "Buy with Card"
4. Complete Stripe checkout page
5. Provide a wallet address to receive the NFT
6. The system mints the edition once payment confirms

---

## Section 10 — Updating Artwork Metadata

**Who:** Curator only

### 10.1 Open the Artifact Detail Page
Go to Collection, find the artwork, click its card.

### 10.2 Edit Fields
Update fields on the detail page and save. A METADATA_UPDATED event is automatically recorded.

### 10.3 Re-Ingest (if file changed)
Click "Re-Ingest" to upload a new image version. A new IPFS CID and SHA-256 hash will be generated while the previous version remains in provenance history.

---

## Section 11 — Quick Reference

### 11.1 Who Can Do What

| Action | Curator | Visitor |
|---|---|---|
| Browse public collection | Yes | Yes |
| View artifact detail & provenance | Yes | Yes (public only) |
| Register / edit artwork | Yes | No |
| Upload image to IPFS | Yes | No |
| Mint artwork on blockchain | Yes | No |
| Bulk import via CSV | Yes | No |
| Manage artifact visibility | Yes | No |
| Initiate / conclude loans | Yes | No |
| Create fundraising campaigns | Yes | No |
| Purchase NFTs from store | Yes | Yes |
| Print provenance certificate | Yes | No |

### 11.2 Key Terms

| Term | Definition |
|---|---|
| **IPFS** | InterPlanetary File System — decentralized permanent file storage for artwork images and metadata |
| **CID** | Content Identifier — unique address of a file on IPFS; changes if file changes |
| **SHA-256** | Cryptographic fingerprint of a file; proves the file has not been altered |
| **NFT** | Non-Fungible Token — unique blockchain-based digital asset used for fundraising editions |
| **MATIC** | Native cryptocurrency of Polygon network, used for on-chain transactions |
| **MUSE** | ERC-20 Museum Token — native utility token accepted as payment for NFT edition purchases |
| **Gasless Transaction** | Blockchain transaction where the museum's backend pays the network fee, not the curator |
| **ERC-721** | Blockchain standard for unique artwork tokens in Crypto-Artkive |
| **ERC-1155** | Blockchain standard for fundraising edition tokens (supports multiple copies) |
| **Provenance** | Documented history of an artwork's ownership, location, and condition |
| **Linked Art** | International metadata standard (JSON-LD / CIDOC-CRM) used for museum records |

---

## Section 12 — Environment Variables Reference

The following environment variables must be configured for full platform functionality.

### 12.1 Backend (API Server)

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `CURATOR_KEY` | Yes | Secret password for curator authentication |
| `PINATA_JWT` | Yes | Pinata API JWT for IPFS uploads |
| `POLYGON_RPC_URL` | Yes | Polygon (or Amoy testnet) JSON-RPC endpoint |
| `SIGNER_PRIVATE_KEY` | Yes | Private key of the backend minter/signer wallet |
| `FUNDRAISER_CONTRACT_ADDRESS` | Yes | Deployed `FundraiserEdition` contract address on Polygon |
| `MUSEUM_TOKEN_ADDRESS` | Yes | Deployed `MuseumToken` (MUSE ERC-20) contract address on Polygon |
| `STRIPE_SECRET_KEY` | No | Stripe secret key for card payment processing |
| `STRIPE_WEBHOOK_SECRET` | No | Stripe webhook signing secret for payment confirmation |

### 12.2 Frontend (Web App)

| Variable | Required | Description |
|---|---|---|
| `VITE_API_BASE_URL` | No | Base URL of the API server (defaults to `/api`) |
| `VITE_FUNDRAISER_CONTRACT_ADDRESS` | Yes | Same `FundraiserEdition` contract address as backend |
| `VITE_MUSEUM_TOKEN_ADDRESS` | Yes | Same `MuseumToken` (MUSE ERC-20) contract address as backend |

> **Important:** `MUSEUM_TOKEN_ADDRESS` and `VITE_MUSEUM_TOKEN_ADDRESS` must be set to the same contract address. The backend uses it to verify on-chain MUSE token purchase transactions; the frontend uses it to read wallet MUSE balances and to submit ERC-20 approve + mintWithToken calls.

### 12.3 Smart Contract Addresses

After deploying the contracts, update both backend and frontend env vars with the deployed addresses. For Polygon Amoy testnet (development), use addresses from your local deployment. For Polygon mainnet (production), use addresses from the audited production deployment.

### 12.4 Deploying the Contracts

Always use the combined deploy script, which deploys `MuseumToken` first and then `FundraiserEdition` with the token address wired in the constructor:

```bash
cd contracts && npx hardhat run scripts/deploy-token.js --network amoy
```

The script outputs the four required env var values (`MUSEUM_TOKEN_ADDRESS`, `FUNDRAISER_CONTRACT_ADDRESS`, `VITE_MUSEUM_TOKEN_ADDRESS`, `VITE_FUNDRAISER_CONTRACT_ADDRESS`). Copy these into the API server and frontend `.env` files respectively. Do not use any single-contract deploy scripts — they will deploy `FundraiserEdition` without the token address.

> **Mainnet note:** The `MuseumToken` contract includes a public rate-limited `faucet()` function for testnet use only. Before any mainnet deployment, ensure the contract owner calls `setFaucetEnabled(false)` immediately after deploy, or deploy a production build with the faucet removed entirely.

---

**Document Version: 1.1 | Last Updated: March 2026**
