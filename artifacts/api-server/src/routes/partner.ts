import { Router, type Request, type Response } from "express";
import { db } from "@workspace/db";
import { partnerApplicationsTable } from "@workspace/db/schema";
import { eq, desc } from "drizzle-orm";
import { z } from "zod";
import { sendEmail, buildApplicationReceivedEmail, buildPartnerApprovalEmail } from "../lib/email";
import { logger } from "../lib/logger";

const router = Router();

const SubmitApplicationBody = z.object({
  orgName: z.string().min(2).max(128),
  orgType: z.enum(["museum", "gallery", "library", "archive", "university", "other"]),
  website: z.string().url().optional().nullable(),
  contactName: z.string().min(1).max(128),
  contactTitle: z.string().max(128).optional().nullable(),
  contactEmail: z.string().email(),
  contactPhone: z.string().max(64).optional().nullable(),
  description: z.string().min(10).max(2000),
  collectionSize: z.string().max(64).optional().nullable(),
});

function requireAdmin(req: Request, res: Response, next: () => void) {
  const key = req.headers["x-curator-key"] as string | undefined;
  const adminKey = process.env["CURATOR_API_KEY"];
  if (!adminKey || key !== adminKey) {
    res.status(401).json({ error: "Admin key required" });
    return;
  }
  next();
}

function getAppUrl(req: Request): string {
  const configured = process.env["APP_URL"];
  if (configured) return configured.replace(/\/$/, "");
  const proto = req.headers["x-forwarded-proto"] ?? req.protocol ?? "https";
  const host = req.headers["x-forwarded-host"] ?? req.headers["host"] ?? "localhost";
  return `${proto}://${host}`;
}

router.post("/partner/apply", async (req: Request, res: Response): Promise<void> => {
  const parsed = SubmitApplicationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation failed", issues: parsed.error.issues });
    return;
  }

  const data = parsed.data;

  try {
    const [app] = await db
      .insert(partnerApplicationsTable)
      .values({
        orgName: data.orgName,
        orgType: data.orgType,
        website: data.website ?? null,
        contactName: data.contactName,
        contactTitle: data.contactTitle ?? null,
        contactEmail: data.contactEmail,
        contactPhone: data.contactPhone ?? null,
        description: data.description,
        collectionSize: data.collectionSize ?? null,
      })
      .returning();

    logger.info({ id: app.id, org: data.orgName, email: data.contactEmail }, "Partner application submitted");

    await sendEmail(buildApplicationReceivedEmail({
      contactName: data.contactName,
      orgName: data.orgName,
      email: data.contactEmail,
    }));

    res.status(201).json({ id: app.id, status: "pending" });
  } catch (err) {
    logger.error({ err }, "Failed to save partner application");
    res.status(500).json({ error: "Failed to submit application" });
  }
});

router.get("/partner/applications", requireAdmin, async (_req: Request, res: Response): Promise<void> => {
  try {
    const apps = await db
      .select()
      .from(partnerApplicationsTable)
      .orderBy(desc(partnerApplicationsTable.createdAt));
    res.json({ applications: apps });
  } catch (err) {
    logger.error({ err }, "Failed to fetch partner applications");
    res.status(500).json({ error: "Failed to fetch applications" });
  }
});

router.post("/partner/applications/:id/approve", requireAdmin, async (req: Request, res: Response): Promise<void> => {
  const id = parseInt(String(req.params.id ?? ""), 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  try {
    const [app] = await db.select().from(partnerApplicationsTable).where(eq(partnerApplicationsTable.id, id)).limit(1);
    if (!app) { res.status(404).json({ error: "Application not found" }); return; }
    if (app.status !== "pending") { res.status(409).json({ error: `Application is already ${app.status}` }); return; }

    const [updated] = await db
      .update(partnerApplicationsTable)
      .set({ status: "approved", reviewedAt: new Date() })
      .where(eq(partnerApplicationsTable.id, id))
      .returning();

    const appUrl = getAppUrl(req);
    const emailSent = await sendEmail(buildPartnerApprovalEmail({
      contactName: app.contactName,
      orgName: app.orgName,
      email: app.contactEmail,
      appUrl,
    }));

    logger.info({ id, email: app.contactEmail, emailSent }, "Partner application approved");
    res.json({ id: updated.id, status: updated.status, emailSent });
  } catch (err) {
    logger.error({ err, id }, "Failed to approve partner application");
    res.status(500).json({ error: "Failed to approve application" });
  }
});

router.post("/partner/applications/:id/reject", requireAdmin, async (req: Request, res: Response): Promise<void> => {
  const id = parseInt(String(req.params.id ?? ""), 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const { notes } = z.object({ notes: z.string().max(500).optional() }).parse(req.body);

  try {
    const [app] = await db.select().from(partnerApplicationsTable).where(eq(partnerApplicationsTable.id, id)).limit(1);
    if (!app) { res.status(404).json({ error: "Application not found" }); return; }
    if (app.status !== "pending") { res.status(409).json({ error: `Application is already ${app.status}` }); return; }

    const [updated] = await db
      .update(partnerApplicationsTable)
      .set({ status: "rejected", adminNotes: notes ?? null, reviewedAt: new Date() })
      .where(eq(partnerApplicationsTable.id, id))
      .returning();

    logger.info({ id }, "Partner application rejected");
    res.json({ id: updated.id, status: updated.status });
  } catch (err) {
    logger.error({ err, id }, "Failed to reject partner application");
    res.status(500).json({ error: "Failed to reject application" });
  }
});

export default router;
