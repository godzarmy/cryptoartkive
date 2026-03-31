/**
 * Museum Token + FundraiserEdition + TokenSale Deployment Script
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
 *   1. Add the env vars printed below to your .env
 *   2. Fund TOKEN_SALE_ADDRESS with MUSE from the deployer wallet (treasury seed)
 *   3. Fund a BACKEND_SIGNER wallet with MATIC for relaying Stripe purchases
 */

const hre = require("hardhat");

/** How many MUSE to seed in the TokenSale contract as the initial treasury */
const TOKEN_SALE_SEED_MUSE = 1_000_000; // 1 million MUSE

async function main() {
  const network = hre.network.name;
  console.log(`\nDeploying MuseumToken + FundraiserEdition + TokenSale to: ${network}\n`);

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

  // Step 3: Deploy TokenSale with token address
  console.log("\nStep 3: Deploying TokenSale...");
  const TokenSale = await hre.ethers.getContractFactory("TokenSale");
  const tokenSale = await TokenSale.deploy(tokenAddress);
  await tokenSale.waitForDeployment();
  const tokenSaleAddress = await tokenSale.getAddress();
  console.log(`✅ TokenSale deployed: ${tokenSaleAddress}`);

  // Step 4: Seed TokenSale treasury with initial MUSE supply
  console.log(`\nStep 4: Seeding TokenSale with ${TOKEN_SALE_SEED_MUSE.toLocaleString()} MUSE...`);
  const seedAmount = hre.ethers.parseUnits(String(TOKEN_SALE_SEED_MUSE), 18);
  const seedTx = await museumToken.transfer(tokenSaleAddress, seedAmount);
  await seedTx.wait();
  console.log(`✅ TokenSale seeded with ${TOKEN_SALE_SEED_MUSE.toLocaleString()} MUSE`);

  // Final output
  console.log("\n✅ Deployment successful!");
  console.log(`\n─── Environment Variables ───────────────────────────────────`);
  console.log(`MUSEUM_TOKEN_ADDRESS=${tokenAddress}`);
  console.log(`FUNDRAISER_CONTRACT_ADDRESS=${fundraiserAddress}`);
  console.log(`TOKEN_SALE_ADDRESS=${tokenSaleAddress}`);
  console.log(`\n# Frontend env vars:`);
  console.log(`VITE_MUSEUM_TOKEN_ADDRESS=${tokenAddress}`);
  console.log(`VITE_FUNDRAISER_CONTRACT_ADDRESS=${fundraiserAddress}`);
  console.log(`VITE_TOKEN_SALE_ADDRESS=${tokenSaleAddress}`);
  console.log(`VITE_MUSE_RATE_PER_MATIC=100`);

  console.log(`\n─── Next Steps ───────────────────────────────────────────────`);
  console.log(`1. Add the env vars above to your .env file`);
  console.log(`2. Verify contracts on Polygonscan:`);
  console.log(`   npx hardhat verify --network ${network} ${tokenAddress}`);
  console.log(`   npx hardhat verify --network ${network} ${fundraiserAddress} ${tokenAddress}`);
  console.log(`   npx hardhat verify --network ${network} ${tokenSaleAddress} ${tokenAddress}`);
  console.log(`3. Fund a BACKEND_SIGNER wallet with MATIC for Stripe minting`);
  console.log(`4. (Optional) Seed Uniswap liquidity:`);
  console.log(`   npx hardhat run scripts/seed-liquidity.js --network ${network}\n`);

  return { tokenAddress, fundraiserAddress, tokenSaleAddress };
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
