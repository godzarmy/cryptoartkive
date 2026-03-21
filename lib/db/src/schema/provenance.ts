import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { artifactsTable } from "./artifacts";

export const provenanceTable = pgTable("provenance_events", {
  id: serial("id").primaryKey(),
  artifactId: integer("artifact_id").notNull().references(() => artifactsTable.id),
  eventType: text("event_type").notNull(),
  description: text("description").notNull(),
  fromAddress: text("from_address"),
  toAddress: text("to_address"),
  txHash: text("tx_hash"),
  blockNumber: integer("block_number"),
  ipfsCid: text("ipfs_cid"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertProvenanceSchema = createInsertSchema(provenanceTable).omit({ id: true, createdAt: true });
export type InsertProvenance = z.infer<typeof insertProvenanceSchema>;
export type ProvenanceEvent = typeof provenanceTable.$inferSelect;
