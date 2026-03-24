/**
 * FundraiserEdition Deployment Script
 *
 * Usage:
 *   npx hardhat run scripts/deploy-fundraiser.js --network polygon_amoy    # Testnet
 *   npx hardhat run scripts/deploy-fundraiser.js --network polygon_mainnet # Mainnet
 *   npx hardhat run scripts/deploy-fundraiser.js --network hardhat         # Local
 *
 * Prerequisites:
 *   1. Set DEPLOYER_PRIVATE_KEY in .env
 *   2. Fund the deployer wallet with MATIC for gas
 *
 * After deployment:
 *   1. Add FUNDRAISER_CONTRACT_ADDRESS=<address> to your .env
 *   2. Set BACKEND_SIGNER_PRIVATE_KEY to a funded wallet for minting on behalf of card buyers
 */

const hre = require("hardhat");

async function main() {
  const network = hre.network.name;
  console.log(`\nDeploying FundraiserEdition to: ${network}\n`);

  const [deployer] = await hre.ethers.getSigners();
  const balance = await hre.ethers.provider.getBalance(deployer.address);

  console.log(`Deployer:  ${deployer.address}`);
  console.log(`Balance:   ${hre.ethers.formatEther(balance)} MATIC`);

  if (balance === 0n && network !== "hardhat") {
    throw new Error("Deployer wallet has no MATIC. Fund the wallet before deploying.");
  }

  const FundraiserEdition = await hre.ethers.getContractFactory("FundraiserEdition");

  console.log("\nDeploying contract...");
  const fundraiser = await FundraiserEdition.deploy();
  await fundraiser.waitForDeployment();

  const address = await fundraiser.getAddress();

  console.log(`\n✅ FundraiserEdition deployed successfully!`);
  console.log(`   Contract Address: ${address}`);
  console.log(`   Network:          ${network}`);
  console.log(`   Owner:            ${deployer.address}`);

  console.log(`\n─── Next Steps ───────────────────────────────────────────────`);
  console.log(`1. Add FUNDRAISER_CONTRACT_ADDRESS=${address} to your .env`);
  console.log(`2. Verify on Polygonscan: npx hardhat verify --network ${network} ${address}`);
  console.log(`3. Fund a BACKEND_SIGNER wallet with MATIC for minting on behalf of card buyers\n`);

  return address;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
