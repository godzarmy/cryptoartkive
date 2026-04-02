import { Router, type Request, type Response } from "express";
import { db } from "@workspace/db";
import { organizationsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";

const router = Router();

const SAFE_COLS = {
  id: organizationsTable.id,
  slug: organizationsTable.slug,
  name: organizationsTable.name,
  logoUrl: organizationsTable.logoUrl,
  createdAt: organizationsTable.createdAt,
};

router.get("/orgs", async (_req: Request, res: Response): Promise<void> => {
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

router.get("/orgs/:slug", async (req: Request, res: Response): Promise<void> => {
  try {
    const slug = req.params["slug"] as string;
    const [org] = await db
      .select(SAFE_COLS)
      .from(organizationsTable)
      .where(eq(organizationsTable.slug, slug))
      .limit(1);
    if (!org) return void res.status(404).json({ error: "Organization not found" });
    res.json(org);
  } catch {
    res.status(500).json({ error: "Failed to get organization" });
  }
});

const CreateOrgBody = z.object({
  slug: z.string().min(1).max(64).regex(/^[a-z0-9-]+$/, "slug must be lowercase alphanumeric with hyphens"),
  name: z.string().min(1).max(128),
  logoUrl: z.string().url().optional().nullable(),
  curatorKey: z.string().min(8),
});

router.post("/orgs", async (req: Request, res: Response): Promise<void> => {
  const masterKey = process.env["CURATOR_API_KEY"];
  const xKey = req.headers["x-curator-key"];
  const provided = (typeof xKey === "string" && xKey.length > 0)
    ? xKey
    : req.headers["authorization"]?.toString().replace(/^Bearer\s+/i, "");
  if (!masterKey || provided !== masterKey) {
    return void res.status(401).json({ error: "Unauthorized" });
  }
  const parsed = CreateOrgBody.safeParse(req.body);
  if (!parsed.success) {
    return void res.status(400).json({ error: "Validation failed", issues: parsed.error.issues });
  }
  const { slug, name, logoUrl, curatorKey } = parsed.data;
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
      return void res.status(409).json({ error: "An organization with that slug already exists" });
    }
    res.status(500).json({ error: "Failed to create organization" });
  }
});

export default router;
