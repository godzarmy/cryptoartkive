import { db } from "@workspace/db";
import { organizationsTable, artifactsTable, loansTable, fundraiserCampaignsTable } from "@workspace/db/schema";
import { sql, isNull, eq } from "drizzle-orm";
import { logger } from "./logger";
import { seedDemoContent } from "./seed-demo-content";

/**
 * On first boot (no orgs exist yet), create the default "demo" org and
 * backfill any records that still have a NULL orgId.
 * Then seed demo content if the org has no artifacts yet.
 */
export async function seedDefaultOrg(): Promise<void> {
  try {
    const [row] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(organizationsTable);

    let orgId: number;

    if ((row?.count ?? 0) === 0) {
      const curatorKey = process.env["CURATOR_API_KEY"];
      if (!curatorKey) {
        logger.warn("CURATOR_API_KEY not set — skipping default org seed");
        return;
      }

      logger.info("No organisations found — seeding default org");

      const [org] = await db
        .insert(organizationsTable)
        .values({
          slug: "demo",
          name: "CryptoArtkive Demo",
          logoUrl: null,
          curatorKey,
        })
        .returning({ id: organizationsTable.id });

      if (!org) {
        logger.error("Failed to insert default org");
        return;
      }

      orgId = org.id;

      // Backfill any records with null orgId
      await db.update(artifactsTable).set({ orgId }).where(isNull(artifactsTable.orgId));
      await db.update(loansTable).set({ orgId }).where(isNull(loansTable.orgId));
      await db.update(fundraiserCampaignsTable).set({ orgId }).where(isNull(fundraiserCampaignsTable.orgId));

      logger.info({ orgId, slug: "demo" }, "Default org seeded");
    } else {
      // Org already exists — find the demo org's ID
      const [demo] = await db
        .select({ id: organizationsTable.id })
        .from(organizationsTable)
        .where(eq(organizationsTable.slug, "demo"))
        .limit(1);

      if (!demo) return;
      orgId = demo.id;
    }

    // Seed demo content if the org has no artifacts yet
    await seedDemoContent(orgId);
  } catch (err) {
    logger.error({ err }, "Error during default org seed — continuing startup");
  }
}
