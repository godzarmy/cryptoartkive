import { Router, type IRouter, type Request, type Response } from "express";
import { db } from "@workspace/db";
import { fundraiserCampaignsTable, fundraiserPurchasesTable } from "@workspace/db/schema";
import { eq, sql, and } from "drizzle-orm";
import { logger } from "../lib/logger";
import { parseIntParam, handleRouteError } from "./utils";

const router: IRouter = Router();

function mapCampaign(r: typeof fundraiserCampaignsTable.$inferSelect) {
  const sold = r.soldCount ?? 0;
  return {
    id: r.id,
    title: r.title,
    description: r.description ?? null,
    imageCid: r.imageCid ?? null,
    imageUrl: r.imageUrl ?? null,
    metadataCid: r.metadataCid ?? null,
    editionSize: r.editionSize,
    soldCount: sold,
    remainingCount: Math.max(0, r.editionSize - sold),
    priceUsd: r.priceUsd ?? null,
    priceMatic: r.priceMatic ?? null,
    priceToken: r.priceToken ?? null,
    recipientWallet: r.recipientWallet ?? null,
    contractCampaignId: r.contractCampaignId ?? null,
    contractAddress: r.contractAddress ?? null,
    status: r.status,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  };
}

function mapPurchase(r: typeof fundraiserPurchasesTable.$inferSelect) {
  return {
    id: r.id,
    campaignId: r.campaignId,
    buyerWallet: r.buyerWallet ?? null,
    buyerEmail: r.buyerEmail ?? null,
    quantity: r.quantity,
    paymentMethod: r.paymentMethod,
    stripeSessionId: r.stripeSessionId ?? null,
    txHash: r.txHash ?? null,
    mintStatus: r.mintStatus,
    amountUsd: r.amountUsd ?? null,
    amountMatic: r.amountMatic ?? null,
    createdAt: r.createdAt.toISOString(),
  };
}

interface CreateCampaignBody {
  title: string;
  description?: string | null;
  imageCid?: string | null;
  imageUrl?: string | null;
  metadataCid?: string | null;
  editionSize: number;
  priceUsd?: string | null;
  priceMatic?: string | null;
  priceToken?: string | null;
  recipientWallet?: string | null;
}

interface RecordCryptoPurchaseBody {
  buyerWallet: string;
  txHash: string;
  quantity: number;
  amountMatic?: string;
}

interface StripeCheckoutBody {
  buyerWallet?: string | null;
  buyerEmail?: string | null;
  quantity: number;
}

function validateCreateCampaign(body: unknown): CreateCampaignBody {
  if (!body || typeof body !== "object") throw new Error("Invalid request body");
  const b = body as Record<string, unknown>;
  if (!b["title"] || typeof b["title"] !== "string") throw new Error("title is required");
  if (!b["editionSize"] || typeof b["editionSize"] !== "number" || b["editionSize"] < 1) {
    throw new Error("editionSize must be a positive number");
  }
  return b as unknown as CreateCampaignBody;
}

function validateRecordCryptoPurchase(body: unknown): RecordCryptoPurchaseBody {
  if (!body || typeof body !== "object") throw new Error("Invalid request body");
  const b = body as Record<string, unknown>;
  if (!b["buyerWallet"] || typeof b["buyerWallet"] !== "string") throw new Error("buyerWallet is required");
  if (!b["txHash"] || typeof b["txHash"] !== "string") throw new Error("txHash is required");
  if (!b["quantity"] || typeof b["quantity"] !== "number" || b["quantity"] < 1) {
    throw new Error("quantity must be a positive number");
  }
  return b as unknown as RecordCryptoPurchaseBody;
}

function validateStripeCheckout(body: unknown): StripeCheckoutBody {
  if (!body || typeof body !== "object") throw new Error("Invalid request body");
  const b = body as Record<string, unknown>;
  if (!b["quantity"] || typeof b["quantity"] !== "number" || b["quantity"] < 1) {
    throw new Error("quantity must be a positive number");
  }
  return b as unknown as StripeCheckoutBody;
}

// ─── GET /fundraisers ─────────────────────────────────────────────────────────
router.get("/fundraisers", async (req: Request, res: Response) => {
  try {
    const status = (req.query["status"] as string | undefined) ?? "active";
    const conditions = [];
    if (status !== "all") {
      conditions.push(eq(fundraiserCampaignsTable.status, status));
    }

    const rows = await db
      .select()
      .from(fundraiserCampaignsTable)
      .where(conditions.length ? conditions[0] : undefined)
      .orderBy(fundraiserCampaignsTable.createdAt);

    return res.json({ campaigns: rows.map(mapCampaign), total: rows.length });
  } catch (err) {
    return handleRouteError(err, res, req.log, "Error listing fundraisers");
  }
});

// ─── POST /fundraisers (curator auth required via app.ts middleware) ───────────
router.post("/fundraisers", async (req: Request, res: Response) => {
  try {
    const body = validateCreateCampaign(req.body);
    const [campaign] = await db
      .insert(fundraiserCampaignsTable)
      .values({
        title: body.title,
        description: body.description ?? undefined,
        imageCid: body.imageCid ?? undefined,
        imageUrl: body.imageUrl ?? undefined,
        metadataCid: body.metadataCid ?? undefined,
        editionSize: body.editionSize,
        priceUsd: body.priceUsd ?? undefined,
        priceMatic: body.priceMatic ?? undefined,
        priceToken: body.priceToken ?? undefined,
        recipientWallet: body.recipientWallet ?? undefined,
        status: "active",
      })
      .returning();

    return res.status(201).json(mapCampaign(campaign!));
  } catch (err) {
    return handleRouteError(err, res, req.log, "Error creating fundraiser");
  }
});

// ─── GET /fundraisers/:id ──────────────────────────────────────────────────────
router.get("/fundraisers/:id", async (req: Request, res: Response) => {
  const id = parseIntParam(String(req.params["id"]), res);
  if (id === null) return;

  try {
    const [campaign] = await db
      .select()
      .from(fundraiserCampaignsTable)
      .where(eq(fundraiserCampaignsTable.id, id));

    if (!campaign) return res.status(404).json({ error: "Campaign not found" });

    return res.json(mapCampaign(campaign));
  } catch (err) {
    return handleRouteError(err, res, req.log, "Error fetching fundraiser");
  }
});

// ─── PATCH /fundraisers/:id ───────────────────────────────────────────────────
router.patch("/fundraisers/:id", async (req: Request, res: Response) => {
  const id = parseIntParam(String(req.params["id"]), res);
  if (id === null) return;

  try {
    const body = req.body as Record<string, unknown>;
    const updates: Partial<typeof fundraiserCampaignsTable.$inferInsert> = {};

    if ("title" in body && typeof body["title"] === "string") updates.title = body["title"];
    if ("description" in body) updates.description = body["description"] as string | null;
    if ("imageCid" in body) updates.imageCid = body["imageCid"] as string | null;
    if ("imageUrl" in body) updates.imageUrl = body["imageUrl"] as string | null;
    if ("metadataCid" in body) updates.metadataCid = body["metadataCid"] as string | null;
    if ("priceUsd" in body) updates.priceUsd = body["priceUsd"] as string | null;
    if ("priceMatic" in body) updates.priceMatic = body["priceMatic"] as string | null;
    if ("priceToken" in body) updates.priceToken = body["priceToken"] as string | null;
    if ("recipientWallet" in body) updates.recipientWallet = body["recipientWallet"] as string | null;
    if ("contractCampaignId" in body) {
      const val = body["contractCampaignId"];
      updates.contractCampaignId = val != null ? parseInt(String(val), 10) : null;
    }
    if ("contractAddress" in body) updates.contractAddress = body["contractAddress"] as string | null;
    // Status values aligned with OpenAPI spec and generated client:
    // active | paused | sold_out | cancelled
    const VALID_STATUSES = ["active", "paused", "sold_out", "cancelled"];
    if ("status" in body) {
      if (!VALID_STATUSES.includes(body["status"] as string)) {
        return res.status(400).json({ error: `Invalid status. Must be one of: ${VALID_STATUSES.join(", ")}` });
      }
      updates.status = body["status"] as string;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: "No valid fields to update" });
    }

    updates.updatedAt = new Date();

    const [updated] = await db
      .update(fundraiserCampaignsTable)
      .set(updates)
      .where(eq(fundraiserCampaignsTable.id, id))
      .returning();

    if (!updated) return res.status(404).json({ error: "Campaign not found" });

    return res.json(mapCampaign(updated));
  } catch (err) {
    return handleRouteError(err, res, req.log, "Error updating fundraiser");
  }
});

// ─── GET /fundraisers/:id/purchases ───────────────────────────────────────────
router.get("/fundraisers/:id/purchases", async (req: Request, res: Response) => {
  const id = parseIntParam(String(req.params["id"]), res);
  if (id === null) return;

  try {
    const purchases = await db
      .select()
      .from(fundraiserPurchasesTable)
      .where(eq(fundraiserPurchasesTable.campaignId, id));

    return res.json({ purchases: purchases.map(mapPurchase) });
  } catch (err) {
    return handleRouteError(err, res, req.log, "Error fetching purchases");
  }
});

// ─── POST /fundraisers/:id/register-onchain ───────────────────────────────────
router.post("/fundraisers/:id/register-onchain", async (req: Request, res: Response) => {
  const id = parseIntParam(String(req.params["id"]), res);
  if (id === null) return;

  const contractAddress = process.env["FUNDRAISER_CONTRACT_ADDRESS"];
  const signerKey = process.env["BACKEND_SIGNER_PRIVATE_KEY"];

  if (!contractAddress || !signerKey) {
    return res.status(503).json({ error: "On-chain contract not configured (set FUNDRAISER_CONTRACT_ADDRESS and BACKEND_SIGNER_PRIVATE_KEY)" });
  }

  try {
    const [campaign] = await db
      .select()
      .from(fundraiserCampaignsTable)
      .where(eq(fundraiserCampaignsTable.id, id));

    if (!campaign) return res.status(404).json({ error: "Campaign not found" });
    if (campaign.contractCampaignId != null) {
      return res.status(400).json({ error: "Campaign already registered on-chain", contractCampaignId: campaign.contractCampaignId });
    }

    const { createWalletClient, createPublicClient, http, parseAbi } = await import("viem");
    const { privateKeyToAccount } = await import("viem/accounts");
    const { polygon, polygonAmoy } = await import("viem/chains");

    const chain = process.env["NODE_ENV"] === "production" ? polygon : polygonAmoy;
    const account = privateKeyToAccount(signerKey as `0x${string}`);
    const publicClient = createPublicClient({ chain, transport: http() });
    const walletClient = createWalletClient({ account, chain, transport: http() });

    // ABI matches FundraiserEdition.sol:
    //   createCampaign(string title, string metadataUri, uint256 maxSupply, uint256 priceWei, uint256 tokenPrice, address recipient)
    const abi = parseAbi([
      "function createCampaign(string title, string metadataUri, uint256 maxSupply, uint256 priceWei, uint256 tokenPrice, address recipient) external returns (uint256)",
      "event CampaignCreated(uint256 indexed campaignId, string title, string metadataUri, uint256 maxSupply, uint256 priceWei, address recipient)",
    ]);

    const recipientAddress = (campaign.recipientWallet || account.address) as `0x${string}`;

    // Build metadataUri from imageCid if available, otherwise empty
    const metadataUri = campaign.metadataCid
      ? `ipfs://${campaign.metadataCid}`
      : campaign.imageCid
        ? `ipfs://${campaign.imageCid}`
        : "";

    // Convert MATIC price to wei using viem's parseEther for exact precision
    // (avoids floating-point rounding errors with fractional MATIC values)
    const { parseEther, parseUnits } = await import("viem");
    const priceWei = campaign.priceMatic
      ? parseEther(campaign.priceMatic)
      : BigInt(0);

    // Convert MUSE token price to 18-decimal integer (MUSE has 18 decimals)
    const tokenPriceWei = campaign.priceToken
      ? parseUnits(campaign.priceToken, 18)
      : BigInt(0);

    const hash = await walletClient.writeContract({
      address: contractAddress as `0x${string}`,
      abi,
      functionName: "createCampaign",
      args: [campaign.title, metadataUri, BigInt(campaign.editionSize), priceWei, tokenPriceWei, recipientAddress],
    });

    const receipt = await publicClient.waitForTransactionReceipt({ hash });

    // Extract campaignId by decoding the CampaignCreated event
    const { decodeEventLog } = await import("viem");
    const campaignCreatedAbi = parseAbi([
      "event CampaignCreated(uint256 indexed campaignId, string title, string metadataUri, uint256 maxSupply, uint256 priceWei, address recipient)",
    ]);

    let onchainCampaignId: number | null = null;
    for (const log of receipt.logs) {
      if (log.address.toLowerCase() !== contractAddress.toLowerCase()) continue;
      try {
        const decoded = decodeEventLog({ abi: campaignCreatedAbi, data: log.data, topics: log.topics });
        if (decoded.eventName === "CampaignCreated") {
          onchainCampaignId = Number(decoded.args.campaignId);
          break;
        }
      } catch { /* not this event */ }
    }

    const [updated] = await db
      .update(fundraiserCampaignsTable)
      .set({
        contractCampaignId: onchainCampaignId,
        contractAddress: contractAddress,
        updatedAt: new Date(),
      })
      .where(eq(fundraiserCampaignsTable.id, id))
      .returning();

    logger.info({ campaignId: id, onchainCampaignId, txHash: hash }, "Campaign registered on-chain");

    return res.json({
      ...mapCampaign(updated!),
      txHash: hash,
      onchainCampaignId,
    });
  } catch (err) {
    return handleRouteError(err, res, req.log, "Error registering campaign on-chain");
  }
});

// ─── POST /fundraisers/:id/record-crypto-purchase ─────────────────────────────
router.post("/fundraisers/:id/record-crypto-purchase", async (req: Request, res: Response) => {
  const id = parseIntParam(String(req.params["id"]), res);
  if (id === null) return;

  try {
    const body = validateRecordCryptoPurchase(req.body);

    const [campaign] = await db
      .select()
      .from(fundraiserCampaignsTable)
      .where(eq(fundraiserCampaignsTable.id, id));

    if (!campaign) return res.status(404).json({ error: "Campaign not found" });
    if (campaign.status !== "active") {
      return res.status(400).json({ error: "Campaign is not active" });
    }

    // ── Idempotency: reject duplicate txHash ─────────────────────────────────
    const [existingPurchase] = await db
      .select({ id: fundraiserPurchasesTable.id })
      .from(fundraiserPurchasesTable)
      .where(eq(fundraiserPurchasesTable.txHash, body.txHash));
    if (existingPurchase) {
      return res.status(409).json({ error: "Transaction has already been recorded" });
    }
    // ── End idempotency check ────────────────────────────────────────────────

    // ── On-chain verification (mandatory) ────────────────────────────────────
    // record-crypto-purchase is only valid for on-chain purchases.
    // Both contractAddress AND contractCampaignId must be set so we can verify
    // the correct token ID was minted. Without them we cannot trust the txHash.
    const contractAddress = campaign.contractAddress ?? process.env["FUNDRAISER_CONTRACT_ADDRESS"];

    if (!contractAddress) {
      return res.status(400).json({
        error: "Campaign does not have a contract address. On-chain purchases are not available.",
      });
    }

    if (campaign.contractCampaignId === null || campaign.contractCampaignId === undefined) {
      return res.status(400).json({
        error: "Campaign has not been registered on-chain yet. Purchases cannot be verified.",
      });
    }

    {
      try {
        const { createPublicClient, http, parseAbi, decodeEventLog } = await import("viem");
        const { polygon, polygonAmoy } = await import("viem/chains");
        const chain = process.env["NODE_ENV"] === "production" ? polygon : polygonAmoy;
        const publicClient = createPublicClient({ chain, transport: http() });

        const receipt = await publicClient.getTransactionReceipt({
          hash: body.txHash as `0x${string}`,
        });

        if (!receipt || receipt.status !== "success") {
          return res.status(400).json({ error: "Transaction not found or failed on-chain" });
        }

        if (receipt.to?.toLowerCase() !== contractAddress.toLowerCase()) {
          return res.status(400).json({ error: "Transaction does not target the fundraiser contract" });
        }

        // ERC-1155 uses TransferSingle and TransferBatch events for minting
        // TransferSingle(address indexed operator, address indexed from, address indexed to, uint256 id, uint256 value)
        // A mint has `from` == address(0)
        const transferSingleAbi = parseAbi([
          "event TransferSingle(address indexed operator, address indexed from, address indexed to, uint256 id, uint256 value)",
        ]);
        const transferBatchAbi = parseAbi([
          "event TransferBatch(address indexed operator, address indexed from, address indexed to, uint256[] ids, uint256[] values)",
        ]);

        let verifiedAmount = 0;
        let verifiedBuyer = "";
        const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000";

        // The on-chain campaign/token ID — only enforce if we know it
        const expectedTokenId = campaign.contractCampaignId !== null && campaign.contractCampaignId !== undefined
          ? BigInt(campaign.contractCampaignId)
          : null;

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
          } catch { /* try TransferBatch */ }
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

        // If contractCampaignId is set, the transaction MUST have verified events
        if (expectedTokenId !== null && verifiedAmount === 0) {
          return res.status(400).json({
            error: "Transaction does not contain a mint event for this campaign's token ID",
          });
        }

        if (verifiedAmount < body.quantity) {
          return res.status(400).json({
            error: `Transaction minted ${verifiedAmount} editions, but ${body.quantity} were claimed`,
          });
        }

        if (verifiedBuyer && body.buyerWallet.toLowerCase() !== verifiedBuyer) {
          return res.status(400).json({
            error: "Transaction buyer address does not match claimed buyer wallet",
          });
        }
      } catch (verifyErr) {
        logger.warn({ verifyErr, txHash: body.txHash }, "On-chain verification failed");
        return res.status(400).json({ error: "Could not verify transaction on-chain" });
      }
    }
    // ── End on-chain verification ────────────────────────────────────────────

    const purchase = await db.transaction(async (tx) => {
      const [updated] = await tx
        .update(fundraiserCampaignsTable)
        .set({
          soldCount: sql`LEAST(${fundraiserCampaignsTable.editionSize}, COALESCE(${fundraiserCampaignsTable.soldCount}, 0) + ${body.quantity})`,
          status: sql`CASE WHEN COALESCE(${fundraiserCampaignsTable.soldCount}, 0) + ${body.quantity} >= ${fundraiserCampaignsTable.editionSize} THEN 'sold_out' ELSE 'active' END`,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(fundraiserCampaignsTable.id, id),
            sql`COALESCE(${fundraiserCampaignsTable.soldCount}, 0) + ${body.quantity} <= ${fundraiserCampaignsTable.editionSize}`
          )
        )
        .returning();

      if (!updated) {
        throw new Error("EDITION_EXCEEDED");
      }

      const [p] = await tx
        .insert(fundraiserPurchasesTable)
        .values({
          campaignId: id,
          buyerWallet: body.buyerWallet,
          quantity: body.quantity,
          paymentMethod: "crypto",
          txHash: body.txHash,
          mintStatus: "minted",
          amountMatic: body.amountMatic ?? undefined,
        })
        .returning();

      return p!;
    });

    return res.status(201).json(mapPurchase(purchase));
  } catch (err) {
    if (err instanceof Error && err.message === "EDITION_EXCEEDED") {
      return res.status(400).json({ error: "Exceeds campaign edition size" });
    }
    return handleRouteError(err, res, req.log, "Error recording crypto purchase");
  }
});

// ─── POST /fundraisers/:id/record-token-purchase ───────────────────────────────
router.post("/fundraisers/:id/record-token-purchase", async (req: Request, res: Response) => {
  const id = parseIntParam(String(req.params["id"]), res);
  if (id === null) return;

  try {
    const body = validateRecordCryptoPurchase(req.body);

    const [campaign] = await db
      .select()
      .from(fundraiserCampaignsTable)
      .where(eq(fundraiserCampaignsTable.id, id));

    if (!campaign) return res.status(404).json({ error: "Campaign not found" });
    if (campaign.status !== "active") {
      return res.status(400).json({ error: "Campaign is not active" });
    }

    // ── Idempotency: reject duplicate txHash ─────────────────────────────────
    const [existingPurchase] = await db
      .select({ id: fundraiserPurchasesTable.id })
      .from(fundraiserPurchasesTable)
      .where(eq(fundraiserPurchasesTable.txHash, body.txHash));
    if (existingPurchase) {
      return res.status(409).json({ error: "Transaction has already been recorded" });
    }
    // ── End idempotency check ────────────────────────────────────────────────

    // ── On-chain verification (same as crypto purchase) ──────────────────────
    const contractAddress = campaign.contractAddress ?? process.env["FUNDRAISER_CONTRACT_ADDRESS"];

    if (!contractAddress) {
      return res.status(400).json({
        error: "Campaign does not have a contract address. Token purchases are not available.",
      });
    }

    if (campaign.contractCampaignId === null || campaign.contractCampaignId === undefined) {
      return res.status(400).json({
        error: "Campaign has not been registered on-chain yet. Purchases cannot be verified.",
      });
    }

    {
      try {
        const { createPublicClient, http, parseAbi, decodeEventLog } = await import("viem");
        const { polygon, polygonAmoy } = await import("viem/chains");
        const chain = process.env["NODE_ENV"] === "production" ? polygon : polygonAmoy;
        const publicClient = createPublicClient({ chain, transport: http() });

        const receipt = await publicClient.getTransactionReceipt({
          hash: body.txHash as `0x${string}`,
        });

        if (!receipt) {
          return res.status(400).json({ error: "Transaction not found on-chain" });
        }

        // Require successful transaction
        if (receipt.status !== "success") {
          return res.status(400).json({ error: "Transaction failed on-chain (reverted)" });
        }

        // Verify the transaction was sent to the expected fundraiser contract
        if (receipt.to && receipt.to.toLowerCase() !== contractAddress.toLowerCase()) {
          return res.status(400).json({ error: "Transaction target does not match the fundraiser contract address" });
        }

        const expectedTokenId = campaign.contractCampaignId;

        // Decode EditionMinted events — only from the fundraiser contract address
        let verifiedAmount = 0;
        let verifiedBuyer: string | null = null;

        if (receipt.logs && receipt.logs.length > 0) {
          try {
            const abi = parseAbi([
              "event EditionMinted(uint256 indexed campaignId, address indexed to, uint256 amount, bool paidOnChain, string paymentMethod)",
            ]);

            const values = receipt.logs
              .filter((log) => log.address.toLowerCase() === contractAddress.toLowerCase())
              .map((log) => {
                try {
                  const decoded = decodeEventLog({ abi, data: log.data, topics: log.topics });
                  return decoded;
                } catch {
                  return null;
                }
              })
              .filter((v) => v !== null);

            values.forEach((decoded) => {
              if (
                decoded &&
                decoded.eventName === "EditionMinted" &&
                String(decoded.args.paymentMethod) === "token"
              ) {
                const tokenId = Number(decoded.args.campaignId);
                const amount = Number(decoded.args.amount);
                if (expectedTokenId === null || tokenId === expectedTokenId) {
                  verifiedAmount += amount;
                  verifiedBuyer = (decoded.args.to as string).toLowerCase();
                }
              }
            });
          } catch { /* not this event */ }
        }

        // If contractCampaignId is set, the transaction MUST have verified events
        if (expectedTokenId !== null && verifiedAmount === 0) {
          return res.status(400).json({
            error: "Transaction does not contain a token mint event for this campaign's token ID",
          });
        }

        if (verifiedAmount < body.quantity) {
          return res.status(400).json({
            error: `Transaction minted ${verifiedAmount} editions, but ${body.quantity} were claimed`,
          });
        }

        if (verifiedBuyer && body.buyerWallet.toLowerCase() !== verifiedBuyer) {
          return res.status(400).json({
            error: "Transaction buyer address does not match claimed buyer wallet",
          });
        }
      } catch (verifyErr) {
        logger.warn({ verifyErr, txHash: body.txHash }, "On-chain token verification failed");
        return res.status(400).json({ error: "Could not verify token transaction on-chain" });
      }
    }
    // ── End on-chain verification ────────────────────────────────────────────

    const purchase = await db.transaction(async (tx) => {
      const [updated] = await tx
        .update(fundraiserCampaignsTable)
        .set({
          soldCount: sql`LEAST(${fundraiserCampaignsTable.editionSize}, COALESCE(${fundraiserCampaignsTable.soldCount}, 0) + ${body.quantity})`,
          status: sql`CASE WHEN COALESCE(${fundraiserCampaignsTable.soldCount}, 0) + ${body.quantity} >= ${fundraiserCampaignsTable.editionSize} THEN 'sold_out' ELSE 'active' END`,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(fundraiserCampaignsTable.id, id),
            sql`COALESCE(${fundraiserCampaignsTable.soldCount}, 0) + ${body.quantity} <= ${fundraiserCampaignsTable.editionSize}`
          )
        )
        .returning();

      if (!updated) {
        throw new Error("EDITION_EXCEEDED");
      }

      const [p] = await tx
        .insert(fundraiserPurchasesTable)
        .values({
          campaignId: id,
          buyerWallet: body.buyerWallet,
          quantity: body.quantity,
          paymentMethod: "token",
          txHash: body.txHash,
          mintStatus: "minted",
        })
        .returning();

      return p!;
    });

    return res.status(201).json(mapPurchase(purchase));
  } catch (err) {
    if (err instanceof Error && err.message === "EDITION_EXCEEDED") {
      return res.status(400).json({ error: "Exceeds campaign edition size" });
    }
    return handleRouteError(err, res, req.log, "Error recording token purchase");
  }
});

// ─── POST /fundraisers/:id/stripe-checkout ────────────────────────────────────
router.post("/fundraisers/:id/stripe-checkout", async (req: Request, res: Response) => {
  const id = parseIntParam(String(req.params["id"]), res);
  if (id === null) return;

  try {
    const body = validateStripeCheckout(req.body);

    const [campaign] = await db
      .select()
      .from(fundraiserCampaignsTable)
      .where(eq(fundraiserCampaignsTable.id, id));

    if (!campaign) return res.status(404).json({ error: "Campaign not found" });
    if (campaign.status !== "active") {
      return res.status(400).json({ error: "Campaign is not active" });
    }

    const remaining = campaign.editionSize - (campaign.soldCount ?? 0);
    if (body.quantity > remaining) {
      return res.status(400).json({ error: `Only ${remaining} editions remaining` });
    }

    const stripeSecretKey = process.env["STRIPE_SECRET_KEY"];
    if (!stripeSecretKey) {
      return res.status(503).json({ error: "Stripe is not configured" });
    }

    const { default: Stripe } = await import("stripe");
    const stripe = new Stripe(stripeSecretKey);

    const priceInCents = campaign.priceUsd
      ? Math.round(parseFloat(campaign.priceUsd) * 100 * body.quantity)
      : null;

    if (!priceInCents || priceInCents <= 0) {
      return res.status(400).json({ error: "Campaign does not have a USD price set" });
    }

    const appUrl = process.env["APP_URL"] ?? `https://${process.env["REPLIT_DEV_DOMAIN"]}`;

    const imagePreview = campaign.imageCid
      ? `https://gateway.pinata.cloud/ipfs/${campaign.imageCid}`
      : campaign.imageUrl ?? undefined;

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      mode: "payment",
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: `${campaign.title} — NFT Edition`,
              description: campaign.description ?? `Limited edition NFT fundraiser (${body.quantity} × edition)`,
              ...(imagePreview ? { images: [imagePreview] } : {}),
            },
            unit_amount: Math.round(parseFloat(campaign.priceUsd ?? "0") * 100),
          },
          quantity: body.quantity,
        },
      ],
      metadata: {
        campaignId: String(id),
        buyerWallet: body.buyerWallet ?? "",
        quantity: String(body.quantity),
      },
      customer_email: body.buyerEmail ?? undefined,
      success_url: `${appUrl}/store/${id}?payment=success`,
      cancel_url: `${appUrl}/store/${id}?payment=cancelled`,
    });

    // Create a pending purchase record
    await db.insert(fundraiserPurchasesTable).values({
      campaignId: id,
      buyerWallet: body.buyerWallet ?? undefined,
      buyerEmail: body.buyerEmail ?? undefined,
      quantity: body.quantity,
      paymentMethod: "stripe",
      stripeSessionId: session.id,
      mintStatus: "pending",
      amountUsd: campaign.priceUsd
        ? String(parseFloat(campaign.priceUsd) * body.quantity)
        : undefined,
    });

    return res.json({ url: session.url!, sessionId: session.id });
  } catch (err) {
    return handleRouteError(err, res, req.log, "Error creating Stripe checkout");
  }
});

// ─── POST /fundraisers/stripe-webhook ─────────────────────────────────────────
// express.raw({ type: "application/json" }) is applied to this path in app.ts,
// so req.body is a Buffer here — required for Stripe signature verification.
router.post("/fundraisers/stripe-webhook", async (req: Request, res: Response) => {
  const stripeSecretKey = process.env["STRIPE_SECRET_KEY"];
  const webhookSecret = process.env["STRIPE_WEBHOOK_SECRET"];

  if (!stripeSecretKey) {
    return res.status(503).json({ error: "Stripe not configured" });
  }

  try {
    const { default: Stripe } = await import("stripe");
    const stripe = new Stripe(stripeSecretKey);

    let event: import("stripe").Stripe.Event;

    if (webhookSecret) {
      const sig = req.headers["stripe-signature"] as string | undefined;
      if (!sig) return res.status(400).json({ error: "Missing stripe-signature header" });
      // req.body is a Buffer here because of the express.raw() middleware applied above
      if (!Buffer.isBuffer(req.body)) {
        return res.status(400).json({ error: "Webhook body must be raw bytes" });
      }
      try {
        event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
      } catch (err) {
        logger.warn({ err }, "Stripe webhook signature verification failed");
        return res.status(400).json({ error: "Invalid webhook signature" });
      }
    } else {
      // No webhook secret configured (dev/testing): parse JSON from the Buffer
      const body = Buffer.isBuffer(req.body)
        ? JSON.parse(req.body.toString("utf8"))
        : req.body;
      event = body as import("stripe").Stripe.Event;
    }

    if (event.type === "checkout.session.completed") {
      const session = event.data.object as import("stripe").Stripe.Checkout.Session;
      const campaignId = parseInt(session.metadata?.["campaignId"] ?? "", 10);
      const buyerWallet = session.metadata?.["buyerWallet"] ?? "";
      const quantity = parseInt(session.metadata?.["quantity"] ?? "1", 10);

      if (!Number.isNaN(campaignId) && quantity > 0) {
        await fulfillStripePurchase(campaignId, session.id, buyerWallet, quantity, stripe);
      }
    }

    return res.json({ received: true });
  } catch (err) {
    return handleRouteError(err, res, req.log, "Error processing Stripe webhook");
  }
});

async function fulfillStripePurchase(
  campaignId: number,
  sessionId: string,
  buyerWallet: string,
  quantity: number,
  stripe: import("stripe").Stripe
) {
  const [campaign] = await db
    .select()
    .from(fundraiserCampaignsTable)
    .where(eq(fundraiserCampaignsTable.id, campaignId));

  if (!campaign) {
    logger.error({ campaignId }, "Stripe webhook: campaign not found");
    return;
  }

  const [existingFulfilled] = await db
    .select({ id: fundraiserPurchasesTable.id, mintStatus: fundraiserPurchasesTable.mintStatus })
    .from(fundraiserPurchasesTable)
    .where(eq(fundraiserPurchasesTable.stripeSessionId, sessionId));

  if (existingFulfilled?.mintStatus === "minted" || existingFulfilled?.mintStatus === "minting") {
    logger.info({ sessionId, campaignId, mintStatus: existingFulfilled.mintStatus }, "Stripe webhook: session already fulfilled or in progress, skipping");
    return;
  }

  if (existingFulfilled) {
    await db
      .update(fundraiserPurchasesTable)
      .set({ mintStatus: "minting", updatedAt: new Date() })
      .where(eq(fundraiserPurchasesTable.stripeSessionId, sessionId));
  }

  let txHash: string | null = null;
  const contractAddress = campaign.contractAddress ?? process.env["FUNDRAISER_CONTRACT_ADDRESS"];
  const signerKey = process.env["BACKEND_SIGNER_PRIVATE_KEY"];

  if (!campaign.contractCampaignId) {
    logger.warn({ campaignId }, "Stripe payment received but campaign not yet registered on-chain — marking as pending_mint");
  } else if (contractAddress && signerKey && buyerWallet) {
    try {
      const { createWalletClient, createPublicClient, http, parseAbi } = await import("viem");
      const { privateKeyToAccount } = await import("viem/accounts");
      const { polygon, polygonAmoy } = await import("viem/chains");

      const chain = process.env["NODE_ENV"] === "production" ? polygon : polygonAmoy;
      const account = privateKeyToAccount(signerKey as `0x${string}`);
      const publicClient = createPublicClient({ chain, transport: http() });
      const walletClient = createWalletClient({ account, chain, transport: http() });

      const abi = parseAbi([
        "function mintForBuyer(uint256 campaignId, address to, uint256 amount) external",
      ]);

      const hash = await walletClient.writeContract({
        address: contractAddress as `0x${string}`,
        abi,
        functionName: "mintForBuyer",
        // Use the actual on-chain campaign ID — never fall back to DB id
        args: [BigInt(campaign.contractCampaignId), buyerWallet as `0x${string}`, BigInt(quantity)],
      });

      await publicClient.waitForTransactionReceipt({ hash });
      txHash = hash;
      logger.info({ campaignId, buyerWallet, txHash }, "Backend minted NFT for Stripe buyer");
    } catch (mintErr) {
      logger.error({ mintErr, campaignId, buyerWallet }, "Backend minting failed after Stripe payment — marking as pending_mint");
    }
  }

  await db.transaction(async (tx) => {
    if (txHash) {
      await tx
        .update(fundraiserCampaignsTable)
        .set({
          soldCount: sql`LEAST(${fundraiserCampaignsTable.editionSize}, COALESCE(${fundraiserCampaignsTable.soldCount}, 0) + ${quantity})`,
          status: sql`CASE WHEN COALESCE(${fundraiserCampaignsTable.soldCount}, 0) + ${quantity} >= ${fundraiserCampaignsTable.editionSize} THEN 'sold_out' ELSE 'active' END`,
          updatedAt: new Date(),
        })
        .where(eq(fundraiserCampaignsTable.id, campaignId));
    }

    await tx
      .update(fundraiserPurchasesTable)
      .set({
        mintStatus: txHash ? "minted" : "pending_mint",
        txHash: txHash ?? undefined,
        updatedAt: new Date(),
      })
      .where(eq(fundraiserPurchasesTable.stripeSessionId, sessionId));
  });

  logger.info({ campaignId, sessionId, buyerWallet, txHash }, "Stripe purchase fulfilled");
}

export default router;
