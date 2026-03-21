import { pgTable, serial, text, boolean, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const artifactsTable = pgTable("artifacts", {
  id: serial("id").primaryKey(),
  inventoryNumber: text("inventory_number").notNull().unique(),
  title: text("title").notNull(),
  artist: text("artist").notNull(),
  dateDisplay: text("date_display").notNull(),
  dateStart: text("date_start"),
  dateEnd: text("date_end"),
  classification: text("classification").notNull(),
  medium: text("medium"),
  dimensions: text("dimensions"),
  description: text("description"),
  sha256Hash: text("sha256_hash"),
  imageCid: text("image_cid"),
  metadataCid: text("metadata_cid"),
  tokenId: integer("token_id"),
  contractAddress: text("contract_address"),
  onLoan: boolean("on_loan").notNull().default(false),
  imageUrl: text("image_url"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertArtifactSchema = createInsertSchema(artifactsTable).omit({ id: true, createdAt: true, updatedAt: true, onLoan: true });
export type InsertArtifact = z.infer<typeof insertArtifactSchema>;
export type Artifact = typeof artifactsTable.$inferSelect;
