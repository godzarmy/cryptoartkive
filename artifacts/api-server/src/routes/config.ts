import { Router, type IRouter } from "express";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import { db, curatorsTable, passwordResetTokensTable } from "@workspace/db";
import { eq, lt } from "drizzle-orm";
import { sendPasswordResetEmail } from "../lib/mailer";

const router: IRouter = Router();

const CONTRACT_ADDRESS = process.env["MUSEUM_CONTRACT_ADDRESS"] ?? null;
const CURATOR_API_KEY = process.env["CURATOR_API_KEY"];
const NETWORK = "polygon_amoy";
const CHAIN_ID = 80002;
const EXPLORER_BASE = "https://amoy.polygonscan.com";

async function seedInitialCurator() {
  const email = process.env["CURATOR_EMAIL"];
  const password = process.env["CURATOR_PASSWORD"];
  if (!email || !password) return;
  const existing = await db.select().from(curatorsTable).limit(1);
  if (existing.length > 0) return;
  const passwordHash = await bcrypt.hash(password, 12);
  await db.insert(curatorsTable).values({ email, passwordHash });
}

seedInitialCurator().catch(() => {});

router.get("/config", (_req, res) => {
  res.json({
    contractAddress: CONTRACT_ADDRESS,
    network: NETWORK,
    chainId: CHAIN_ID,
    explorerBase: EXPLORER_BASE,
    explorerContractUrl: CONTRACT_ADDRESS
      ? `${EXPLORER_BASE}/address/${CONTRACT_ADDRESS}`
      : null,
  });
});

router.post("/auth/login", async (req, res) => {
  const { email, password } = req.body as { email?: string; password?: string };
  if (!email || !password) {
    return res.status(400).json({ success: false, error: "Email and password are required." });
  }
  const [curator] = await db
    .select()
    .from(curatorsTable)
    .where(eq(curatorsTable.email, email.toLowerCase().trim()))
    .limit(1);
  if (!curator) {
    return res.json({ success: false, error: "Invalid email or password." });
  }
  const valid = await bcrypt.compare(password, curator.passwordHash);
  if (!valid) {
    return res.json({ success: false, error: "Invalid email or password." });
  }
  return res.json({ success: true, token: CURATOR_API_KEY ?? "curator" });
});

router.post("/auth/forgot-password", async (req, res) => {
  const { email } = req.body as { email?: string };
  if (!email) {
    return res.status(400).json({ success: false, error: "Email is required." });
  }

  const normalizedEmail = email.toLowerCase().trim();
  const [curator] = await db
    .select()
    .from(curatorsTable)
    .where(eq(curatorsTable.email, normalizedEmail))
    .limit(1);

  if (!curator) {
    return res.json({ success: true });
  }

  await db
    .delete(passwordResetTokensTable)
    .where(eq(passwordResetTokensTable.email, normalizedEmail));

  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

  await db.insert(passwordResetTokensTable).values({ email: normalizedEmail, token, expiresAt });

  const appUrl = process.env["APP_URL"] ?? `https://${process.env["REPLIT_DOMAINS"]?.split(",")[0]}`;
  const resetUrl = `${appUrl}/reset-password?token=${token}`;

  const sent = await sendPasswordResetEmail(normalizedEmail, resetUrl);

  if (!sent) {
    return res.json({
      success: true,
      resetUrl,
      emailSent: false,
    });
  }

  return res.json({ success: true, emailSent: true });
});

router.post("/auth/reset-password", async (req, res) => {
  const { token, password } = req.body as { token?: string; password?: string };
  if (!token || !password) {
    return res.status(400).json({ success: false, error: "Token and new password are required." });
  }
  if (password.length < 8) {
    return res.status(400).json({ success: false, error: "Password must be at least 8 characters." });
  }

  const now = new Date();
  await db.delete(passwordResetTokensTable).where(lt(passwordResetTokensTable.expiresAt, now));

  const [resetEntry] = await db
    .select()
    .from(passwordResetTokensTable)
    .where(eq(passwordResetTokensTable.token, token))
    .limit(1);

  if (!resetEntry) {
    return res.json({ success: false, error: "This reset link is invalid or has expired." });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await db
    .update(curatorsTable)
    .set({ passwordHash })
    .where(eq(curatorsTable.email, resetEntry.email));

  await db
    .delete(passwordResetTokensTable)
    .where(eq(passwordResetTokensTable.token, token));

  return res.json({ success: true });
});

router.post("/auth/verify", (req, res) => {
  const { key } = req.body as { key?: string };
  if (!CURATOR_API_KEY) {
    return res.json({ valid: true });
  }
  return res.json({ valid: key === CURATOR_API_KEY });
});

export default router;
