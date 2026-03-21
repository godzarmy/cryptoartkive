# MuseumArchive Smart Contracts

ERC-721 NFT contracts for the Museum Archive blockchain provenance system with EIP-2771 gasless support.

## Setup

```bash
cd contracts
npm install
```

## Compile

```bash
npm run compile
```

## Test

```bash
npm test
```

## Deploy

### Testnet (Polygon Amoy)

1. Copy `.env.example` to `.env` and fill in your values:
   ```
   DEPLOYER_PRIVATE_KEY=your_private_key_without_0x
   POLYGON_AMOY_RPC_URL=https://rpc-amoy.polygon.technology/
   POLYGONSCAN_API_KEY=your_key
   ```

2. Fund your deployer wallet with test MATIC from the [Polygon Faucet](https://faucet.polygon.technology)

3. Deploy:
   ```bash
   npm run deploy:testnet
   ```

### Mainnet (Polygon)

```bash
npm run deploy:mainnet
```

## Post-Deployment (Biconomy Gasless Setup)

1. Go to [Biconomy Dashboard](https://dashboard.biconomy.io)
2. Register the contract address
3. Upload the ABI from `artifacts/contracts/MuseumArchive.sol/MuseumArchive.json`
4. Enable "Gasless" for these methods:
   - `archiveArtifact`
   - `updateMetadata`
   - `registerLoan`
   - `concludeLoan`
5. Deposit MATIC into the DApp's Gas Tank

## Contract Architecture

- `ERC-721` — Each artwork is a unique NFT token
- `ERC2771Context` — EIP-2771 meta-transaction support for gasless interaction
- `AccessControl` — Role-based: `CURATOR_ROLE`, `REGISTRAR_ROLE`, `DEFAULT_ADMIN_ROLE`
- `Pausable` — Emergency freeze capability
- Loan locking — `_update()` override prevents transfer while on loan
