/**
 * Direct ethers.js deployment — deploys MuseumToken (MUSE) then FundraiserEdition.
 * Bypasses Hardhat runtime to avoid the analytics consent prompt.
 */
import { ethers } from "ethers";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __dir = dirname(fileURLToPath(import.meta.url));

function loadArtifact(name) {
  const p = join(__dir, `../artifacts/contracts/${name}.sol/${name}.json`);
  return JSON.parse(readFileSync(p, "utf8"));
}

const museumTokenArtifact    = loadArtifact("MuseumToken");
const fundraiserArtifact     = loadArtifact("FundraiserEdition");

const RPC_URL    = process.env.POLYGON_AMOY_RPC_URL || "https://rpc-amoy.polygon.technology/";
const RAW_KEY    = process.env.DEPLOYER_PRIVATE_KEY || "";
const PRIVATE_KEY = RAW_KEY.trim().replace(/^0x/i, "");

if (PRIVATE_KEY.length !== 64) {
  console.error(`❌ DEPLOYER_PRIVATE_KEY invalid: expected 64 hex chars, got ${PRIVATE_KEY.length}`);
  process.exit(1);
}

const provider = new ethers.JsonRpcProvider(RPC_URL);
const wallet   = new ethers.Wallet(PRIVATE_KEY, provider);

console.log(`\nDeploying to Polygon Amoy\n`);
console.log(`Deployer: ${wallet.address}`);
const balance = await provider.getBalance(wallet.address);
console.log(`Balance:  ${ethers.formatEther(balance)} MATIC\n`);

if (balance === 0n) {
  console.error("❌ No MATIC. Fund the wallet first.");
  process.exit(1);
}

// ── 1. Deploy MuseumToken (MUSE) ───────────────────────────────────────────
console.log("1/2 Deploying MuseumToken (MUSE)…");
const museumTokenFactory = new ethers.ContractFactory(
  museumTokenArtifact.abi,
  museumTokenArtifact.bytecode,
  wallet
);
const museumToken = await museumTokenFactory.deploy();
await museumToken.waitForDeployment();
const museumTokenAddress = await museumToken.getAddress();
console.log(`    ✅ MuseumToken: ${museumTokenAddress}`);

// ── 2. Deploy FundraiserEdition ────────────────────────────────────────────
console.log("2/2 Deploying FundraiserEdition…");
const fundraiserFactory = new ethers.ContractFactory(
  fundraiserArtifact.abi,
  fundraiserArtifact.bytecode,
  wallet
);
const fundraiser = await fundraiserFactory.deploy(museumTokenAddress);
await fundraiser.waitForDeployment();
const fundraiserAddress = await fundraiser.getAddress();
console.log(`    ✅ FundraiserEdition: ${fundraiserAddress}`);

console.log(`
══════════════════════════════════════════════════════
 Deployment complete — add these to Replit Secrets:
══════════════════════════════════════════════════════
  MUSE_TOKEN_ADDRESS=${museumTokenAddress}
  FUNDRAISER_CONTRACT_ADDRESS=${fundraiserAddress}
══════════════════════════════════════════════════════
`);
