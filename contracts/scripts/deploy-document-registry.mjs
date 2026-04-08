/**
 * DocumentRegistry Deployment Script
 *
 * Usage:
 *   node --env-file=.env scripts/deploy-document-registry.mjs polygon_amoy
 *   node --env-file=.env scripts/deploy-document-registry.mjs polygon_mainnet
 *   node --env-file=.env scripts/deploy-document-registry.mjs hardhat   (local test)
 */

import hre from "hardhat";

async function main() {
  const network = hre.network.name;
  console.log(`\nDeploying DocumentRegistry to: ${network}\n`);

  const [deployer] = await hre.ethers.getSigners();
  const balance = await hre.ethers.provider.getBalance(deployer.address);

  console.log(`Deployer:  ${deployer.address}`);
  console.log(`Balance:   ${hre.ethers.formatEther(balance)} MATIC`);

  if (balance === 0n && network !== "hardhat") {
    throw new Error("Deployer wallet has no MATIC. Fund the wallet before deploying.");
  }

  const DocumentRegistry = await hre.ethers.getContractFactory("DocumentRegistry");
  console.log("\nDeploying contract...");
  const registry = await DocumentRegistry.deploy(deployer.address);
  await registry.waitForDeployment();

  const address = await registry.getAddress();

  console.log(`\n✅  DocumentRegistry deployed!`);
  console.log(`    Contract Address: ${address}`);
  console.log(`    Network:          ${network}`);
  console.log(`    Initial Admin:    ${deployer.address}`);
  console.log(`\n─── Next Steps ───────────────────────────────────────────────`);
  console.log(`1.  Add DOCUMENT_REGISTRY_ADDRESS=${address} to your API .env`);
  console.log(`2.  Verify on Polygonscan:`);
  console.log(`    npx hardhat verify --network ${network} ${address} "${deployer.address}"`);

  return address;
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
