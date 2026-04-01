import { Router, type IRouter, type Request, type Response } from "express";
import { db } from "@workspace/db";
import { fundraiserCampaignsTable, fundraiserPurchasesTable } from "@workspace/db/schema";
import { eq, sql, and } from "drizzle-orm";
import { z } from "zod";
import { logger } from "../lib/logger";
import { parseIntParam, handleRouteError } from "./utils";
import { verifyOnChainMint } from "./verify-onchain";

const router: IRouter = Router();

const CreateFundraiserBody = z.object({
  title: z.string().min(1),
  description: z.string().nullish(),
  imageCid: z.string().nullish(),
  imageUrl: z.string().nullish(),
  metadataCid: z.string().nullish(),
  editionSize: z.number().int().min(1),
  priceUsd: z.string().nullish(),
  priceMatic: z.string().nullish(),
  priceToken: z.string().nullish(),
  recipientWallet: z.string().nullish(),
});

const RecordCryptoPurchaseBody = z.object({
  buyerWallet: z.string().min(1),
  txHash: z.string().min(1),
  quantity: z.number().int().min(1),
  amountMatic: z.string().optional(),
});

const RecordTokenPurchaseBody = z.object({
  buyerWallet: z.string().min(1),
  txHash: z.string().min(1),
  quantity: z.number().int().min(1),
  amountMatic: z.string().optional(),
});

const CreateStripeCheckoutBody = z.object({
  buyerWallet: z.string().nullish(),
  buyerEmail: z.string().nullish(),
  quantity: z.number().int().min(1),
});

const PatchFundraiserBody = z.object({
  title: z.string().min(1).optional(),
  description: z.string().nullish(),
  imageCid: z.string().nullish(),
  imageUrl: z.string().nullish(),
  metadataCid: z.string().nullish(),
  priceUsd: z.string().nullish(),
  priceMatic: z.string().nullish(),
  priceToken: z.string().nullish(),
  recipientWallet: z.string().nullish(),
  contractCampaignId: z.number().int().min(0).nullish(),
  contractAddress: z.string().nullish(),
  editionSize: z.number().int().min(1).optional(),
  status: z.enum(["active", "paused", "sold_out", "cancelled"]).optional(),
}).strict();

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

// ─── GET /fundraisers ─────────────────────────────────────────────────────────
router.get("/fundraisers", async (req: Request, res: Response) => {
  try {
    const status = (req.query["status"] as string | undefined) ?? "active";
    const conditions = [];
    if (req.org) conditions.push(eq(fundraiserCampaignsTable.orgId, req.org.id));
    if (status !== "all") {
      conditions.push(eq(fundraiserCampaignsTable.status, status));
    }

    const rows = await db
      .select()
      .from(fundraiserCampaignsTable)
      .where(conditions.length > 1 ? and(...conditions) : conditions[0])
      .orderBy(fundraiserCampaignsTable.createdAt);

    return res.json({ campaigns: rows.map(mapCampaign), total: rows.length });
  } catch (err) {
    return handleRouteError(err, res, req.log, "Error listing fundraisers");
  }
});

// ─── POST /fundraisers (curator auth required via app.ts middleware) ───────────
router.post("/fundraisers", async (req: Request, res: Response) => {
  try {
    const body = CreateFundraiserBody.parse(req.body);
    const [campaign] = await db
      .insert(fundraiserCampaignsTable)
      .values({
        orgId: req.org?.id ?? null,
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
    const campaignWhere = req.org
      ? and(eq(fundraiserCampaignsTable.id, id), eq(fundraiserCampaignsTable.orgId, req.org.id))
      : eq(fundraiserCampaignsTable.id, id);
    const [campaign] = await db
      .select()
      .from(fundraiserCampaignsTable)
      .where(campaignWhere);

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
    const body = PatchFundraiserBody.parse(req.body);
    const updates: Partial<typeof fundraiserCampaignsTable.$inferInsert> = {};

    if (body.title !== undefined) updates.title = body.title;
    if ("description" in body) updates.description = body.description ?? null;
    if ("imageCid" in body) updates.imageCid = body.imageCid ?? null;
    if ("imageUrl" in body) updates.imageUrl = body.imageUrl ?? null;
    if ("metadataCid" in body) updates.metadataCid = body.metadataCid ?? null;
    if ("priceUsd" in body) updates.priceUsd = body.priceUsd ?? null;
    if ("priceMatic" in body) updates.priceMatic = body.priceMatic ?? null;
    if ("priceToken" in body) updates.priceToken = body.priceToken ?? null;
    if ("recipientWallet" in body) updates.recipientWallet = body.recipientWallet ?? null;
    if ("contractCampaignId" in body) updates.contractCampaignId = body.contractCampaignId ?? null;
    if ("contractAddress" in body) updates.contractAddress = body.contractAddress ?? null;
    if (body.editionSize !== undefined) {
      const sizeCheckWhere = req.org
        ? and(eq(fundraiserCampaignsTable.id, id), eq(fundraiserCampaignsTable.orgId, req.org.id))
        : eq(fundraiserCampaignsTable.id, id);
      const [current] = await db
        .select({ soldCount: fundraiserCampaignsTable.soldCount })
        .from(fundraiserCampaignsTable)
        .where(sizeCheckWhere);
      if (current && body.editionSize < (current.soldCount ?? 0)) {
        return res.status(400).json({ error: `editionSize cannot be less than current soldCount (${current.soldCount ?? 0})` });
      }
      updates.editionSize = body.editionSize;
    }
    if (body.status !== undefined) updates.status = body.status;

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: "No valid fields to update" });
    }

    updates.updatedAt = new Date();

    const patchWhere = req.org
      ? and(eq(fundraiserCampaignsTable.id, id), eq(fundraiserCampaignsTable.orgId, req.org.id))
      : eq(fundraiserCampaignsTable.id, id);
    const [updated] = await db
      .update(fundraiserCampaignsTable)
      .set(updates)
      .where(patchWhere)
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
    const onchainWhere = req.org
      ? and(eq(fundraiserCampaignsTable.id, id), eq(fundraiserCampaignsTable.orgId, req.org.id))
      : eq(fundraiserCampaignsTable.id, id);
    const [campaign] = await db
      .select()
      .from(fundraiserCampaignsTable)
      .where(onchainWhere);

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
    const body = RecordCryptoPurchaseBody.parse(req.body);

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

    try {
      const result = await verifyOnChainMint({
        txHash: body.txHash,
        contractAddress,
        contractCampaignId: campaign.contractCampaignId,
        expectedBuyerWallet: body.buyerWallet,
        expectedQuantity: body.quantity,
        paymentMethod: "crypto",
      });
      if (!result.verified) {
        return res.status(400).json({ error: result.error });
      }
    } catch (verifyErr) {
      logger.warn({ verifyErr, txHash: body.txHash }, "On-chain verification failed");
      return res.status(400).json({ error: "Could not verify transaction on-chain" });
    }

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
    const body = RecordTokenPurchaseBody.parse(req.body);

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

    try {
      const result = await verifyOnChainMint({
        txHash: body.txHash,
        contractAddress,
        contractCampaignId: campaign.contractCampaignId,
        expectedBuyerWallet: body.buyerWallet,
        expectedQuantity: body.quantity,
        paymentMethod: "token",
      });
      if (!result.verified) {
        return res.status(400).json({ error: result.error });
      }
    } catch (verifyErr) {
      logger.warn({ verifyErr, txHash: body.txHash }, "On-chain token verification failed");
      return res.status(400).json({ error: "Could not verify token transaction on-chain" });
    }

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
    const body = CreateStripeCheckoutBody.parse(req.body);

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

    if (!webhookSecret) {
      return res.status(503).json({ error: "Stripe webhook secret not configured" });
    }

    const sig = req.headers["stripe-signature"] as string | undefined;
    if (!sig) return res.status(400).json({ error: "Missing stripe-signature header" });
    if (!Buffer.isBuffer(req.body)) {
      return res.status(400).json({ error: "Webhook body must be raw bytes" });
    }
    try {
      event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
    } catch (err) {
      logger.warn({ err }, "Stripe webhook signature verification failed");
      return res.status(400).json({ error: "Invalid webhook signature" });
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
