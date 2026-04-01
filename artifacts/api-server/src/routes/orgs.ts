import { Router, type Request, type Response } from "express";
import { db } from "@workspace/db";
import { organizationsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";

const router = Router();

const SAFE_COLS = {
  id: organizationsTable.id,
  slug: organizationsTable.slug,
  name: organizationsTable.name,
  logoUrl: organizationsTable.logoUrl,
  createdAt: organizationsTable.createdAt,
};

router.get("/orgs", async (_req: Request, res: Response) => {
  try {
    const orgs = await db
      .select(SAFE_COLS)
      .from(organizationsTable)
      .orderBy(organizationsTable.name);
    res.json({ orgs });
  } catch {
    res.status(500).json({ error: "Failed to list organizations" });
  }
});

router.get("/orgs/:slug", async (req: Request, res: Response) => {
  try {
    const [org] = await db
      .select(SAFE_COLS)
      .from(organizationsTable)
      .where(eq(organizationsTable.slug, req.params["slug"]!))
      .limit(1);
    if (!org) return res.status(404).json({ error: "Organization not found" });
    res.json(org);
  } catch {
    res.status(500).json({ error: "Failed to get organization" });
  }
});

router.post("/orgs", async (req: Request, res: Response) => {
  const masterKey = process.env["CURATOR_API_KEY"];
  const provided =
    (req.headers["x-curator-key"] as string | undefined) ??
    req.headers["authorization"]?.toString().replace(/^Bearer\s+/i, "");
  if (!masterKey || provided !== masterKey) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  const { slug, name, logoUrl, curatorKey } = req.body as {
    slug?: string;
    name?: string;
    logoUrl?: string;
    curatorKey?: string;
  };
  if (!slug || !name || !curatorKey) {
    return res.status(400).json({ error: "slug, name and curatorKey are required" });
  }
  const safeSlug = slug.toLowerCase().replace(/[^a-z0-9-]/g, "-");
  try {
    const [org] = await db
      .insert(organizationsTable)
      .values({ slug: safeSlug, name, logoUrl: logoUrl ?? null, curatorKey })
      .returning(SAFE_COLS);
    res.status(201).json(org);
  } catch (err: unknown) {
    const code = (err as { code?: string }).code;
    if (code === "23505") {
      return res.status(409).json({ error: "An organization with that slug already exists" });
    }
    res.status(500).json({ error: "Failed to create organization" });
  }
});

export default router;
