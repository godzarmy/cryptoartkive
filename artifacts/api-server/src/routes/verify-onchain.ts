export interface OnChainVerificationResult {
  verified: boolean;
  verifiedAmount: number;
  verifiedBuyer: string;
  error?: string;
}

interface VerifyMintParams {
  txHash: string;
  contractAddress: string;
  contractCampaignId: number | null;
  expectedBuyerWallet: string;
  expectedQuantity: number;
  paymentMethod: "crypto" | "token";
}

export async function verifyOnChainMint(params: VerifyMintParams): Promise<OnChainVerificationResult> {
  const { txHash, contractAddress, contractCampaignId, expectedBuyerWallet, expectedQuantity, paymentMethod } = params;

  const { createPublicClient, http, parseAbi, decodeEventLog } = await import("viem");
  const { polygon, polygonAmoy } = await import("viem/chains");
  const chain = process.env["NODE_ENV"] === "production" ? polygon : polygonAmoy;
  const publicClient = createPublicClient({ chain, transport: http() });

  const receipt = await publicClient.getTransactionReceipt({
    hash: txHash as `0x${string}`,
  });

  if (!receipt || receipt.status !== "success") {
    return { verified: false, verifiedAmount: 0, verifiedBuyer: "", error: "Transaction not found or failed on-chain" };
  }

  if (receipt.to && receipt.to.toLowerCase() !== contractAddress.toLowerCase()) {
    return { verified: false, verifiedAmount: 0, verifiedBuyer: "", error: "Transaction does not target the fundraiser contract" };
  }

  const expectedTokenId = contractCampaignId != null ? BigInt(contractCampaignId) : null;
  let verifiedAmount = 0;
  let verifiedBuyer = "";
  const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000";

  if (paymentMethod === "crypto") {
    const transferSingleAbi = parseAbi([
      "event TransferSingle(address indexed operator, address indexed from, address indexed to, uint256 id, uint256 value)",
    ]);
    const transferBatchAbi = parseAbi([
      "event TransferBatch(address indexed operator, address indexed from, address indexed to, uint256[] ids, uint256[] values)",
    ]);

    for (const log of receipt.logs) {
      if (log.address.toLowerCase() !== contractAddress.toLowerCase()) continue;
      try {
        const decoded = decodeEventLog({ abi: transferSingleAbi, data: log.data, topics: log.topics });
        if (
          decoded.eventName === "TransferSingle" &&
          (decoded.args.from as string).toLowerCase() === ZERO_ADDRESS &&
          (expectedTokenId === null || BigInt(decoded.args.id as bigint) === expectedTokenId)
        ) {
          verifiedAmount += Number(decoded.args.value);
          verifiedBuyer = (decoded.args.to as string).toLowerCase();
        }
      } catch { /* not this event */ }
      try {
        const decoded = decodeEventLog({ abi: transferBatchAbi, data: log.data, topics: log.topics });
        if (
          decoded.eventName === "TransferBatch" &&
          (decoded.args.from as string).toLowerCase() === ZERO_ADDRESS
        ) {
          const ids = decoded.args.ids as bigint[];
          const values = decoded.args.values as bigint[];
          ids.forEach((tokenId: bigint, i: number) => {
            if (expectedTokenId === null || tokenId === expectedTokenId) {
              verifiedAmount += Number(values[i]);
              verifiedBuyer = (decoded.args.to as string).toLowerCase();
            }
          });
        }
      } catch { /* not this event */ }
    }
  } else {
    const editionMintedAbi = parseAbi([
      "event EditionMinted(uint256 indexed campaignId, address indexed to, uint256 amount, bool paidOnChain, string paymentMethod)",
    ]);

    for (const log of receipt.logs) {
      if (log.address.toLowerCase() !== contractAddress.toLowerCase()) continue;
      try {
        const decoded = decodeEventLog({ abi: editionMintedAbi, data: log.data, topics: log.topics });
        if (
          decoded.eventName === "EditionMinted" &&
          String(decoded.args.paymentMethod) === "token" &&
          (expectedTokenId === null || BigInt(decoded.args.campaignId as bigint) === expectedTokenId)
        ) {
          verifiedAmount += Number(decoded.args.amount);
          verifiedBuyer = (decoded.args.to as string).toLowerCase();
        }
      } catch { /* not this event */ }
    }
  }

  if (expectedTokenId !== null && verifiedAmount === 0) {
    const kind = paymentMethod === "crypto" ? "mint" : "token mint";
    return { verified: false, verifiedAmount: 0, verifiedBuyer: "", error: `Transaction does not contain a ${kind} event for this campaign's token ID` };
  }

  if (verifiedAmount < expectedQuantity) {
    return { verified: false, verifiedAmount, verifiedBuyer, error: `Transaction minted ${verifiedAmount} editions, but ${expectedQuantity} were claimed` };
  }

  if (verifiedBuyer && expectedBuyerWallet.toLowerCase() !== verifiedBuyer) {
    return { verified: false, verifiedAmount, verifiedBuyer, error: "Transaction buyer address does not match claimed buyer wallet" };
  }

  return { verified: true, verifiedAmount, verifiedBuyer };
}
