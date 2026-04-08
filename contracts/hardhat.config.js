require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

// Clean the private key: trim whitespace and strip 0x prefix.
// Replit secrets occasionally include trailing whitespace.
function cleanKey(raw) {
  if (!raw) return undefined;
  const k = raw.trim().replace(/^0x/i, "");
  if (k.length < 64) return undefined;
  return k.substring(0, 64); // truncate trailing garbage (e.g. extra char in Replit secret)
}

const deployerKey = cleanKey(process.env.DEPLOYER_PRIVATE_KEY);

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: {
    version: "0.8.28",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200,
      },
      evmVersion: "cancun",
    },
  },
  networks: {
    hardhat: {
      chainId: 31337,
    },
    polygon_amoy: {
      url: process.env.POLYGON_AMOY_RPC_URL || "https://rpc-amoy.polygon.technology/",
      accounts: deployerKey ? [`0x${deployerKey}`] : [],
      chainId: 80002,
    },
    polygon_mainnet: {
      url: process.env.POLYGON_MAINNET_RPC_URL || "https://polygon-rpc.com",
      accounts: deployerKey ? [`0x${deployerKey}`] : [],
      chainId: 137,
    },
  },
  etherscan: {
    apiKey: {
      polygon: process.env.POLYGONSCAN_API_KEY || "",
      polygonAmoy: process.env.POLYGONSCAN_API_KEY || "",
    },
  },
  paths: {
    sources: "./contracts",
    tests: "./test",
    cache: "./cache",
    artifacts: "./artifacts",
  },
};
