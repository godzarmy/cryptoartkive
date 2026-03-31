/**
 * Uniswap V2 MATIC/MUSE Liquidity Seeding Script
 *
 * This script creates a WMATIC/MUSE trading pair on Uniswap V2 (or a compatible
 * fork such as QuickSwap on Polygon Amoy testnet) and deposits an initial seed
 * amount to enable market-rate trading.
 *
 * Prerequisites:
 *   1. Deploy MuseumToken and note MUSEUM_TOKEN_ADDRESS
 *   2. Ensure DEPLOYER_PRIVATE_KEY is set in your .env (same wallet used for deploy)
 *   3. Fund the deployer wallet with MATIC and MUSE:
 *      - MATIC: used to seed liquidity and pay gas
 *      - MUSE: the deployer (owner) holds 10M MUSE from construction;
 *              transfer SEED_MUSE_AMOUNT to the deployer if needed
 *   4. Confirm the UNISWAP_V2_ROUTER address below is correct for your network:
 *      - Polygon Amoy testnet: No official Uniswap V2 router exists yet;
 *        use QuickSwap V2 or deploy your own for testing.
 *      - Polygon Mainnet (QuickSwap V2): 0xa5E0829CaCEd8fFDD4De3c43696c57F7D7A678ff
 *
 * Usage:
 *   npx hardhat run scripts/seed-liquidity.js --network polygon_amoy
 *   npx hardhat run scripts/seed-liquidity.js --network polygon_mainnet
 *
 * After running:
 *   - A WMATIC/MUSE pool is created (or liquidity is added to an existing one)
 *   - LP tokens are sent to the deployer address
 *   - Record the pair address printed at the end for your records
 */

const hre = require("hardhat");

// ─── Configuration ────────────────────────────────────────────────────────────

/**
 * QuickSwap V2 Router address on Polygon Mainnet.
 * For Polygon Amoy testnet, either deploy a mock router or skip this script
 * and note the address of the QuickSwap/Uniswap V2 fork on Amoy when available.
 */
const ROUTER_ADDRESS = {
  polygon_mainnet: "0xa5E0829CaCEd8fFDD4De3c43696c57F7D7A678ff",
  // Replace with the actual V2 router on Amoy when available:
  polygon_amoy: "0x0000000000000000000000000000000000000000",
  hardhat: "0x0000000000000000000000000000000000000000",
};

/** Amount of MUSE to seed (in token units, without 18 decimals) */
const SEED_MUSE_AMOUNT = 100_000; // 100,000 MUSE

/** Amount of MATIC to pair with the MUSE (in MATIC, without 18 decimals) */
const SEED_MATIC_AMOUNT = 1_000; // 1,000 MATIC → implied price: 100 MUSE/MATIC

// ─── Minimal ABIs ─────────────────────────────────────────────────────────────

const ROUTER_ABI = [
  "function addLiquidityETH(address token, uint amountTokenDesired, uint amountTokenMin, uint amountETHMin, address to, uint deadline) payable returns (uint amountToken, uint amountETH, uint liquidity)",
  "function factory() view returns (address)",
  "function WETH() view returns (address)",
];

const FACTORY_ABI = [
  "function getPair(address tokenA, address tokenB) view returns (address pair)",
  "function createPair(address tokenA, address tokenB) returns (address pair)",
];

const ERC20_ABI = [
  "function approve(address spender, uint256 amount) returns (bool)",
  "function balanceOf(address account) view returns (uint256)",
  "function allowance(address owner, address spender) view returns (uint256)",
];

// ─── Script ──────────────────────────────────────────────────────────────────

async function main() {
  const network = hre.network.name;
  const routerAddress = ROUTER_ADDRESS[network];

  console.log(`\nSeeding WMATIC/MUSE liquidity on: ${network}\n`);

  if (!routerAddress || routerAddress === "0x0000000000000000000000000000000000000000") {
    console.warn(`⚠️  No Uniswap V2 Router configured for network "${network}".`);
    console.warn(`   Update ROUTER_ADDRESS in this script with the correct address before running.`);
    console.warn(`   For Polygon Mainnet (QuickSwap V2): 0xa5E0829CaCEd8fFDD4De3c43696c57F7D7A678ff`);
    process.exit(0);
  }

  const museumTokenAddress = process.env.MUSEUM_TOKEN_ADDRESS;
  if (!museumTokenAddress) {
    throw new Error("MUSEUM_TOKEN_ADDRESS env variable is required. Deploy MuseumToken first.");
  }

  const [deployer] = await hre.ethers.getSigners();
  const balance = await hre.ethers.provider.getBalance(deployer.address);
  console.log(`Deployer:     ${deployer.address}`);
  console.log(`MATIC balance: ${hre.ethers.formatEther(balance)} MATIC`);

  const router = new hre.ethers.Contract(routerAddress, ROUTER_ABI, deployer);
  const factoryAddress = await router.factory();
  const factory = new hre.ethers.Contract(factoryAddress, FACTORY_ABI, deployer);
  const wethAddress = await router.WETH();

  console.log(`\nRouter:  ${routerAddress}`);
  console.log(`Factory: ${factoryAddress}`);
  console.log(`WMATIC:  ${wethAddress}`);
  console.log(`MUSE:    ${museumTokenAddress}\n`);

  // Check or create the pair
  let pairAddress = await factory.getPair(wethAddress, museumTokenAddress);
  if (pairAddress === "0x0000000000000000000000000000000000000000") {
    console.log("Pair does not exist yet — creating pair...");
    const createTx = await factory.createPair(wethAddress, museumTokenAddress);
    const receipt = await createTx.wait();
    pairAddress = await factory.getPair(wethAddress, museumTokenAddress);
    console.log(`✅ Pair created: ${pairAddress} (tx: ${receipt.hash})`);
  } else {
    console.log(`Pair already exists: ${pairAddress}`);
  }

  const museToken = new hre.ethers.Contract(museumTokenAddress, ERC20_ABI, deployer);
  const museBalance = await museToken.balanceOf(deployer.address);
  console.log(`Deployer MUSE balance: ${hre.ethers.formatUnits(museBalance, 18)} MUSE`);

  const seedMuse = hre.ethers.parseUnits(String(SEED_MUSE_AMOUNT), 18);
  const seedMatic = hre.ethers.parseEther(String(SEED_MATIC_AMOUNT));

  if (museBalance < seedMuse) {
    throw new Error(
      `Insufficient MUSE. Need ${SEED_MUSE_AMOUNT} MUSE but only have ${hre.ethers.formatUnits(museBalance, 18)}.`
    );
  }

  if (balance < seedMatic) {
    throw new Error(
      `Insufficient MATIC. Need ${SEED_MATIC_AMOUNT} MATIC but only have ${hre.ethers.formatEther(balance)}.`
    );
  }

  // Approve router to spend MUSE
  console.log(`\nApproving router to spend ${SEED_MUSE_AMOUNT} MUSE...`);
  const approveTx = await museToken.approve(routerAddress, seedMuse);
  await approveTx.wait();
  console.log(`✅ Approval confirmed`);

  // Add liquidity — slippage: 1% minimum accepted
  const amountMuseMin = (seedMuse * 99n) / 100n;
  const amountMaticMin = (seedMatic * 99n) / 100n;
  const deadline = Math.floor(Date.now() / 1000) + 60 * 20; // 20 minutes from now

  console.log(`\nAdding liquidity:`);
  console.log(`  MUSE: ${SEED_MUSE_AMOUNT} (min: ${hre.ethers.formatUnits(amountMuseMin, 18)})`);
  console.log(`  MATIC: ${SEED_MATIC_AMOUNT} (min: ${hre.ethers.formatEther(amountMaticMin)})`);

  const addLiqTx = await router.addLiquidityETH(
    museumTokenAddress,
    seedMuse,
    amountMuseMin,
    amountMaticMin,
    deployer.address,
    deadline,
    { value: seedMatic }
  );

  const liqReceipt = await addLiqTx.wait();
  console.log(`\n✅ Liquidity added! tx: ${liqReceipt.hash}`);

  console.log(`\n─── Summary ──────────────────────────────────────────────────`);
  console.log(`Pair address:   ${pairAddress}`);
  console.log(`Liquidity tx:   ${liqReceipt.hash}`);
  console.log(`Exchange rate:  1 MATIC = ${SEED_MUSE_AMOUNT / SEED_MATIC_AMOUNT} MUSE`);
  console.log(`\nAdd to your .env:`);
  console.log(`MUSE_POOL_ADDRESS=${pairAddress}`);
  console.log(`VITE_MUSE_POOL_ADDRESS=${pairAddress}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
