import { Router, type IRouter, type Request, type Response } from "express";
import { logger } from "../lib/logger";
import { handleRouteError } from "./utils";

const router: IRouter = Router();

interface MuseCheckoutBody {
  museAmount: number;
  buyerWallet: string;
  buyerEmail?: string | null;
}

interface MuseWebhookFulfillmentBody {
  sessionId: string;
  buyerWallet: string;
  museAmount: number;
}

function validateMuseCheckout(body: unknown): MuseCheckoutBody {
  if (!body || typeof body !== "object") throw new Error("Invalid request body");
  const b = body as Record<string, unknown>;
  if (!b["museAmount"] || typeof b["museAmount"] !== "number" || b["museAmount"] <= 0) {
    throw new Error("museAmount must be a positive number");
  }
  if (!b["buyerWallet"] || typeof b["buyerWallet"] !== "string") {
    throw new Error("buyerWallet is required");
  }
  return b as unknown as MuseCheckoutBody;
}

// ─── GET /muse/config ─────────────────────────────────────────────────────────
// Returns the current MUSE exchange rate and token sale address.
router.get("/muse/config", async (_req: Request, res: Response) => {
  const tokenSaleAddress = process.env["TOKEN_SALE_ADDRESS"] ?? null;
  const museTokenAddress = process.env["MUSEUM_TOKEN_ADDRESS"] ?? null;
  const ratePerMatic = parseFloat(process.env["MUSE_RATE_PER_MATIC"] ?? "100");
  const usdPerMuse = parseFloat(process.env["MUSE_USD_PRICE"] ?? "0.05");

  return res.json({
    tokenSaleAddress,
    museTokenAddress,
    ratePerMatic,
    usdPerMuse,
  });
});

// ─── POST /muse/stripe-checkout ───────────────────────────────────────────────
// Creates a Stripe Checkout Session for purchasing a specified MUSE amount.
// The buyer pays USD; upon webhook fulfillment the backend mints/transfers MUSE
// to their wallet via the MuseumToken.mint() or TokenSale.airdrop() function.
router.post("/muse/stripe-checkout", async (req: Request, res: Response) => {
  try {
    const body = validateMuseCheckout(req.body);

    const stripeSecretKey = process.env["STRIPE_SECRET_KEY"];
    if (!stripeSecretKey) {
      return res.status(503).json({ error: "Stripe is not configured" });
    }

    const usdPerMuse = parseFloat(process.env["MUSE_USD_PRICE"] ?? "0.05");
    const totalUsd = body.museAmount * usdPerMuse;
    const totalCents = Math.round(totalUsd * 100);

    if (totalCents < 50) {
      return res.status(400).json({ error: "Minimum purchase is $0.50" });
    }

    const { default: Stripe } = await import("stripe");
    const stripe = new Stripe(stripeSecretKey);

    const appUrl = process.env["APP_URL"] ?? `https://${process.env["REPLIT_DEV_DOMAIN"]}`;

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      mode: "payment",
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: `${body.museAmount} MUSE Tokens`,
              description: `Museum Token (MUSE) — delivered to ${body.buyerWallet.slice(0, 6)}…${body.buyerWallet.slice(-4)}`,
            },
            unit_amount: totalCents,
          },
          quantity: 1,
        },
      ],
      metadata: {
        type: "muse_purchase",
        buyerWallet: body.buyerWallet,
        museAmount: String(body.museAmount),
      },
      customer_email: body.buyerEmail ?? undefined,
      success_url: `${appUrl}/token?payment=success&amount=${body.museAmount}`,
      cancel_url: `${appUrl}/token?payment=cancelled`,
    });

    logger.info({ sessionId: session.id, buyerWallet: body.buyerWallet, museAmount: body.museAmount }, "MUSE Stripe checkout created");

    return res.json({ url: session.url!, sessionId: session.id });
  } catch (err) {
    return handleRouteError(err, res, req.log, "Error creating MUSE Stripe checkout");
  }
});

// ─── POST /muse/stripe-webhook ────────────────────────────────────────────────
// Handles Stripe webhook for MUSE purchases.
// express.raw({ type: "application/json" }) is applied to this path in app.ts.
// SECURITY: Webhook signature verification is required when STRIPE_MUSE_WEBHOOK_SECRET
// or STRIPE_WEBHOOK_SECRET is set. When neither is set in production, requests are
// rejected to prevent fraudulent MUSE minting. In development (NODE_ENV !== production)
// unsigned payloads are accepted for testing.
router.post("/muse/stripe-webhook", async (req: Request, res: Response) => {
  const stripeSecretKey = process.env["STRIPE_SECRET_KEY"];
  const webhookSecret = process.env["STRIPE_MUSE_WEBHOOK_SECRET"] ?? process.env["STRIPE_WEBHOOK_SECRET"];
  const isProduction = process.env["NODE_ENV"] === "production";

  if (!stripeSecretKey) {
    return res.status(503).json({ error: "Stripe not configured" });
  }

  // Fail-closed in production: require webhook secret
  if (isProduction && !webhookSecret) {
    logger.error("MUSE stripe webhook called without STRIPE_MUSE_WEBHOOK_SECRET in production — rejecting");
    return res.status(503).json({ error: "Webhook secret not configured" });
  }

  try {
    const { default: Stripe } = await import("stripe");
    const stripe = new Stripe(stripeSecretKey);

    let event: import("stripe").Stripe.Event;

    if (webhookSecret) {
      const sig = req.headers["stripe-signature"] as string | undefined;
      if (!sig) return res.status(400).json({ error: "Missing stripe-signature header" });
      if (!Buffer.isBuffer(req.body)) {
        return res.status(400).json({ error: "Webhook body must be raw bytes" });
      }
      try {
        event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
      } catch (err) {
        logger.warn({ err }, "MUSE Stripe webhook signature verification failed");
        return res.status(400).json({ error: "Invalid webhook signature" });
      }
    } else {
      // Development only (no webhook secret configured): parse JSON from the Buffer
      // This path is unreachable in production (guarded above).
      const body = Buffer.isBuffer(req.body)
        ? JSON.parse(req.body.toString("utf8"))
        : req.body;
      event = body as import("stripe").Stripe.Event;
    }

    if (event.type === "checkout.session.completed") {
      const session = event.data.object as import("stripe").Stripe.Checkout.Session;

      if (session.metadata?.["type"] !== "muse_purchase") {
        return res.json({ received: true, skipped: true });
      }

      const buyerWallet = session.metadata?.["buyerWallet"] ?? "";
      const museAmount = parseInt(session.metadata?.["museAmount"] ?? "0", 10);

      if (buyerWallet && museAmount > 0) {
        await fulfillMusePurchase(buyerWallet, museAmount, session.id);
      } else {
        logger.warn({ sessionId: session.id }, "MUSE webhook: missing wallet or amount");
      }
    }

    return res.json({ received: true });
  } catch (err) {
    return handleRouteError(err, res, req.log, "Error processing MUSE Stripe webhook");
  }
});

async function fulfillMusePurchase(
  buyerWallet: string,
  museAmount: number,
  sessionId: string
) {
  const tokenAddress = process.env["MUSEUM_TOKEN_ADDRESS"];
  const signerKey = process.env["BACKEND_SIGNER_PRIVATE_KEY"];

  if (!tokenAddress || !signerKey) {
    logger.error({ sessionId }, "MUSE fulfillment: token address or signer key not configured");
    return;
  }

  try {
    const { createWalletClient, createPublicClient, http, parseAbi, parseUnits } = await import("viem");
    const { privateKeyToAccount } = await import("viem/accounts");
    const { polygon, polygonAmoy } = await import("viem/chains");

    const chain = process.env["NODE_ENV"] === "production" ? polygon : polygonAmoy;
    const account = privateKeyToAccount(signerKey as `0x${string}`);
    const publicClient = createPublicClient({ chain, transport: http() });
    const walletClient = createWalletClient({ account, chain, transport: http() });

    const abi = parseAbi([
      "function mint(address to, uint256 amount) external",
    ]);

    const amountWei = parseUnits(String(museAmount), 18);

    const hash = await walletClient.writeContract({
      address: tokenAddress as `0x${string}`,
      abi,
      functionName: "mint",
      args: [buyerWallet as `0x${string}`, amountWei],
    });

    await publicClient.waitForTransactionReceipt({ hash });

    logger.info({ sessionId, buyerWallet, museAmount, txHash: hash }, "MUSE delivered after Stripe payment");
  } catch (err) {
    logger.error({ err, sessionId, buyerWallet, museAmount }, "Failed to deliver MUSE after Stripe payment");
  }
}

// ─── POST /muse/airdrop ───────────────────────────────────────────────────────
// Curator-only: triggers an airdrop via the TokenSale contract.
// In practice the curator calls the contract directly from the frontend,
// but this endpoint provides a server-side path for backends that hold the key.
router.post("/muse/airdrop", async (req: Request, res: Response) => {
  try {
    const body = req.body as { recipients: string[]; amountEach: number };
    if (!Array.isArray(body.recipients) || body.recipients.length === 0) {
      return res.status(400).json({ error: "recipients must be a non-empty array" });
    }
    if (!body.amountEach || body.amountEach <= 0) {
      return res.status(400).json({ error: "amountEach must be a positive number" });
    }

    const tokenSaleAddress = process.env["TOKEN_SALE_ADDRESS"];
    const signerKey = process.env["BACKEND_SIGNER_PRIVATE_KEY"];

    if (!tokenSaleAddress || !signerKey) {
      return res.status(503).json({ error: "TokenSale contract not configured" });
    }

    const { createWalletClient, createPublicClient, http, parseAbi, parseUnits } = await import("viem");
    const { privateKeyToAccount } = await import("viem/accounts");
    const { polygon, polygonAmoy } = await import("viem/chains");

    const chain = process.env["NODE_ENV"] === "production" ? polygon : polygonAmoy;
    const account = privateKeyToAccount(signerKey as `0x${string}`);
    const publicClient = createPublicClient({ chain, transport: http() });
    const walletClient = createWalletClient({ account, chain, transport: http() });

    const abi = parseAbi([
      "function airdrop(address[] calldata recipients, uint256 amount) external",
    ]);

    const amountWei = parseUnits(String(body.amountEach), 18);

    const hash = await walletClient.writeContract({
      address: tokenSaleAddress as `0x${string}`,
      abi,
      functionName: "airdrop",
      args: [body.recipients as `0x${string}`[], amountWei],
    });

    await publicClient.waitForTransactionReceipt({ hash });

    logger.info({ recipients: body.recipients.length, amountEach: body.amountEach, txHash: hash }, "MUSE airdrop completed via API");

    return res.json({ txHash: hash, recipients: body.recipients, amountEach: body.amountEach });
  } catch (err) {
    return handleRouteError(err, res, req.log, "Error processing airdrop");
  }
});

export default router;
