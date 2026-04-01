import { Router, type IRouter, type Request, type Response } from "express";
import { db } from "@workspace/db";
import { organizationsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

const CONTRACT_ADDRESS = process.env["MUSEUM_CONTRACT_ADDRESS"] ?? null;
const CURATOR_API_KEY = process.env["CURATOR_API_KEY"];
const NETWORK = "polygon_amoy";
const CHAIN_ID = 80002;
const EXPLORER_BASE = "https://amoy.polygonscan.com";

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

router.post("/auth/verify", async (req: Request, res: Response) => {
  const { key, orgSlug } = req.body as { key?: string; orgSlug?: string };
  if (!key) return res.json({ valid: false });

  if (orgSlug) {
    try {
      const [org] = await db
        .select({ curatorKey: organizationsTable.curatorKey })
        .from(organizationsTable)
        .where(eq(organizationsTable.slug, orgSlug))
        .limit(1);
      if (!org) return res.json({ valid: false });
      return res.json({ valid: key === org.curatorKey });
    } catch {
      return res.json({ valid: false });
    }
  }

  if (!CURATOR_API_KEY) return res.json({ valid: false });
  return res.json({ valid: key === CURATOR_API_KEY });
});

export default router;
