/**
 * Museum Token + FundraiserEdition Deployment Script
 *
 * Usage:
 *   npx hardhat run scripts/deploy-token.js --network polygon_amoy    # Testnet
 *   npx hardhat run scripts/deploy-token.js --network polygon_mainnet # Mainnet
 *
 * Prerequisites:
 *   1. Set DEPLOYER_PRIVATE_KEY in .env
 *   2. Fund the deployer wallet with MATIC for gas
 *
 * After deployment:
 *   1. Add MUSEUM_TOKEN_ADDRESS=<token_address> to your .env
 *   2. Add FUNDRAISER_CONTRACT_ADDRESS=<fundraiser_address> to your .env
 *   3. Add VITE_MUSEUM_TOKEN_ADDRESS=<token_address> to your .env (frontend)
 *   4. Fund a BACKEND_SIGNER wallet with MATIC for relaying Stripe purchases
 */

const hre = require("hardhat");

async function main() {
  const network = hre.network.name;
  console.log(`\nDeploying MuseumToken + FundraiserEdition to: ${network}\n`);

  const [deployer] = await hre.ethers.getSigners();
  const balance = await hre.ethers.provider.getBalance(deployer.address);

  console.log(`Deployer:  ${deployer.address}`);
  console.log(`Balance:   ${hre.ethers.formatEther(balance)} MATIC\n`);

  if (balance === 0n && network !== "hardhat") {
    throw new Error("Deployer wallet has no MATIC. Fund the wallet before deploying.");
  }

  // Step 1: Deploy MuseumToken
  console.log("Step 1: Deploying MuseumToken...");
  const MuseumToken = await hre.ethers.getContractFactory("MuseumToken");
  const museumToken = await MuseumToken.deploy();
  await museumToken.waitForDeployment();
  const tokenAddress = await museumToken.getAddress();
  console.log(`✅ MuseumToken deployed: ${tokenAddress}`);

  // Step 2: Deploy FundraiserEdition with token address
  console.log("\nStep 2: Deploying FundraiserEdition...");
  const FundraiserEdition = await hre.ethers.getContractFactory("FundraiserEdition");
  const fundraiser = await FundraiserEdition.deploy(tokenAddress);
  await fundraiser.waitForDeployment();
  const fundraiserAddress = await fundraiser.getAddress();
  console.log(`✅ FundraiserEdition deployed: ${fundraiserAddress}`);

  // Step 3: Verify deployment
  console.log("\n✅ Deployment successful!");
  console.log(`\n─── Environment Variables ───────────────────────────────────`);
  console.log(`MUSEUM_TOKEN_ADDRESS=${tokenAddress}`);
  console.log(`FUNDRAISER_CONTRACT_ADDRESS=${fundraiserAddress}`);
  console.log(`VITE_MUSEUM_TOKEN_ADDRESS=${tokenAddress} (frontend)\n`);

  console.log(`─── Next Steps ───────────────────────────────────────────────`);
  console.log(`1. Add the env vars above to your .env file`);
  console.log(`2. Verify contracts on Polygonscan:`);
  console.log(`   npx hardhat verify --network ${network} ${tokenAddress}`);
  console.log(`   npx hardhat verify --network ${network} ${fundraiserAddress} ${tokenAddress}`);
  console.log(`3. Fund a BACKEND_SIGNER wallet with MATIC for Stripe minting`);
  console.log(`4. Test the faucet on testnet:`);
  console.log(`   museumToken.faucet() - claims 100 MUSE tokens per 30 minutes\n`);

  return { tokenAddress, fundraiserAddress };
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
