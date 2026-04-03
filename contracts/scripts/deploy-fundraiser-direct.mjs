/**
 * Direct ethers.js deployment — bypasses Hardhat runtime to avoid analytics prompt.
 * Uses the pre-compiled artifact from artifacts/contracts/FundraiserEdition.sol/
 */
import { ethers } from "ethers";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __dir = dirname(fileURLToPath(import.meta.url));
const artifactPath = join(__dir, "../artifacts/contracts/FundraiserEdition.sol/FundraiserEdition.json");
const artifact = JSON.parse(readFileSync(artifactPath, "utf8"));

const RPC_URL = process.env.POLYGON_AMOY_RPC_URL || "https://rpc-amoy.polygon.technology/";
const RAW_KEY = process.env.DEPLOYER_PRIVATE_KEY || "";
const PRIVATE_KEY = RAW_KEY.trim().replace(/^0x/i, "");

if (PRIVATE_KEY.length !== 64) {
  console.error(`❌ DEPLOYER_PRIVATE_KEY invalid: expected 64 hex chars, got ${PRIVATE_KEY.length}`);
  process.exit(1);
}

const provider = new ethers.JsonRpcProvider(RPC_URL);
const wallet = new ethers.Wallet(PRIVATE_KEY, provider);

console.log(`\nDeploying FundraiserEdition to Polygon Amoy\n`);
console.log(`Deployer: ${wallet.address}`);

const balance = await provider.getBalance(wallet.address);
console.log(`Balance:  ${ethers.formatEther(balance)} MATIC`);

if (balance === 0n) {
  console.error("❌ Deployer wallet has no MATIC. Fund it first.");
  process.exit(1);
}

const factory = new ethers.ContractFactory(artifact.abi, artifact.bytecode, wallet);
console.log("\nDeploying contract…");

const contract = await factory.deploy();
await contract.waitForDeployment();

const address = await contract.getAddress();

console.log(`\n✅ FundraiserEdition deployed!`);
console.log(`   Contract Address: ${address}`);
console.log(`   Network:          polygon_amoy (chainId 80002)`);
console.log(`   Owner:            ${wallet.address}`);
console.log(`\nSet this in your environment:`);
console.log(`  FUNDRAISER_CONTRACT_ADDRESS=${address}\n`);
