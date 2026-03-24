import { Router, type IRouter } from "express";
import bcrypt from "bcryptjs";
import { db, curatorsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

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

router.post("/auth/verify", (req, res) => {
  const { key } = req.body as { key?: string };
  if (!CURATOR_API_KEY) {
    return res.json({ valid: true });
  }
  return res.json({ valid: key === CURATOR_API_KEY });
});

export default router;
