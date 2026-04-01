import { db } from "@workspace/db";
import { organizationsTable, artifactsTable, loansTable, fundraiserCampaignsTable } from "@workspace/db/schema";
import { sql, isNull, eq } from "drizzle-orm";
import { logger } from "./logger";
import { seedDemoContent } from "./seed-demo-content";

/**
 * Ensure the default "demo" org exists (atomic upsert — safe under concurrent startup).
 * Backfills null orgIds then seeds demo content if the org has no artifacts yet.
 */
export async function seedDefaultOrg(): Promise<void> {
  try {
    const curatorKey = process.env["CURATOR_API_KEY"];
    if (!curatorKey) {
      logger.warn("CURATOR_API_KEY not set — skipping default org seed");
      return;
    }

    // Atomic insert-or-ignore, then always select — eliminates TOCTOU race on
    // concurrent server starts when organizations.slug has a UNIQUE constraint.
    await db
      .insert(organizationsTable)
      .values({
        slug: "demo",
        name: "CryptoArtkive Demo",
        logoUrl: null,
        curatorKey,
      })
      .onConflictDoNothing();

    const [demo] = await db
      .select({ id: organizationsTable.id })
      .from(organizationsTable)
      .where(eq(organizationsTable.slug, "demo"))
      .limit(1);

    if (!demo) {
      logger.error("Demo org missing after upsert — unexpected");
      return;
    }

    const orgId = demo.id;

    // Backfill any records that still carry a NULL orgId (legacy rows)
    await Promise.all([
      db.update(artifactsTable).set({ orgId }).where(isNull(artifactsTable.orgId)),
      db.update(loansTable).set({ orgId }).where(isNull(loansTable.orgId)),
      db.update(fundraiserCampaignsTable).set({ orgId }).where(isNull(fundraiserCampaignsTable.orgId)),
    ]);

    logger.info({ orgId, slug: "demo" }, "Default org ready");

    // Seed demo content if the org has no artifacts yet
    await seedDemoContent(orgId);
  } catch (err) {
    logger.error({ err }, "Error during default org seed — continuing startup");
  }
}
