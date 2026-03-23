export const CONTRACT_ADDRESS =
  "0x5F03fF6625e805774cAa2991d4ecE13A9fD72b56" as const;

export const CONTRACT_ABI = [
  {
    name: "archiveArtifact",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "ipfsTokenURI", type: "string" },
      { name: "inventoryNumber", type: "string" },
    ],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    name: "ArtifactArchived",
    type: "event",
    inputs: [
      { name: "tokenId", type: "uint256", indexed: true },
      { name: "inventoryNumber", type: "string", indexed: false },
      { name: "tokenURI", type: "string", indexed: false },
      { name: "archivist", type: "address", indexed: true },
    ],
  },
  {
    name: "totalSupply",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
  },
] as const;

export const POLYGON_AMOY_CHAIN_ID = 80002;
export const POLYGONSCAN_BASE = "https://amoy.polygonscan.com";
