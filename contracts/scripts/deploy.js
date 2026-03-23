/**
 * MuseumArchive Deployment Script
 *
 * Usage:
 *   npx hardhat run scripts/deploy.js --network polygon_amoy    # Testnet
 *   npx hardhat run scripts/deploy.js --network polygon_mainnet # Mainnet
 *
 * Prerequisites:
 *   1. Set DEPLOYER_PRIVATE_KEY in .env (without 0x prefix)
 *   2. Fund the deployer wallet with MATIC for gas
 *   3. Verify the trustedForwarder address from Biconomy docs before mainnet deploy
 *
 * After deployment:
 *   1. Note the CONTRACT_ADDRESS from this script's output
 *   2. Go to https://dashboard.biconomy.io
 *   3. Register the contract address + ABI
 *   4. Enable gasless for: archiveArtifact, updateMetadata, registerLoan, concludeLoan
 *   5. Top up the Gas Tank with MATIC
 */

const hre = require("hardhat");

async function main() {
  const network = hre.network.name;
  console.log(`\nDeploying MuseumArchive to: ${network}\n`);

  // ─── Trusted Forwarder Addresses ──────────────────────────────────────────
  // These are the Biconomy EIP-2771 forwarder contracts.
  // ALWAYS verify from https://legacy-docs.biconomy.io before deployment.
  const FORWARDER_ADDRESSES = {
    polygon_mainnet: "0x86C80a8aa58e0A3fa9F2E45f5d72Db69785e3978",
    polygon_amoy:    "0x69FB8Dca8067A5D38703b9e8b39cf2D51473E4b4", // Biconomy EIP-2771 forwarder
    hardhat:         "0x0000000000000000000000000000000000000001", // Placeholder for local
  };

  const trustedForwarder = FORWARDER_ADDRESSES[network] || FORWARDER_ADDRESSES.hardhat;
  console.log(`Trusted Forwarder: ${trustedForwarder}`);

  // ─── Deployer Setup ────────────────────────────────────────────────────────
  const [deployer] = await hre.ethers.getSigners();
  const balance = await hre.ethers.provider.getBalance(deployer.address);

  console.log(`Deployer:  ${deployer.address}`);
  console.log(`Balance:   ${hre.ethers.formatEther(balance)} MATIC`);

  if (balance === 0n && network !== "hardhat") {
    throw new Error("Deployer wallet has no MATIC. Fund the wallet before deploying.");
  }

  // ─── Deploy ────────────────────────────────────────────────────────────────
  const MuseumArchive = await hre.ethers.getContractFactory("MuseumArchive");

  console.log("\nDeploying contract...");
  const museum = await MuseumArchive.deploy(trustedForwarder, deployer.address);
  await museum.waitForDeployment();

  const address = await museum.getAddress();

  console.log(`\n✅ MuseumArchive deployed successfully!`);
  console.log(`   Contract Address: ${address}`);
  console.log(`   Network:          ${network}`);
  console.log(`   Trusted Forwarder: ${trustedForwarder}`);
  console.log(`   Initial Admin:    ${deployer.address}`);

  console.log(`\n─── Next Steps ───────────────────────────────────────────────`);
  console.log(`1. Add CONTRACT_ADDRESS=${address} to your .env`);
  console.log(`2. Verify on Polygonscan: npx hardhat verify --network ${network} ${address} "${trustedForwarder}" "${deployer.address}"`);
  console.log(`3. Register on Biconomy Dashboard: https://dashboard.biconomy.io`);
  console.log(`4. Upload the ABI from: artifacts/contracts/MuseumArchive.sol/MuseumArchive.json`);
  console.log(`5. Enable gasless for: archiveArtifact, updateMetadata, registerLoan, concludeLoan`);
  console.log(`6. Top up the DApp Gas Tank with MATIC\n`);

  return address;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
