import { pgTable, serial, text, integer, timestamp, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { organizationsTable } from "./organizations";

export const documentsTable = pgTable(
  "documents",
  {
    id: serial("id").primaryKey(),
    orgId: integer("org_id")
      .notNull()
      .references(() => organizationsTable.id),
    title: text("title").notNull(),
    documentType: text("document_type").notNull().default("other"),
    ipfsCid: text("ipfs_cid"),
    sha256Hash: text("sha256_hash"),
    txHash: text("tx_hash"),
    onChainDocId: integer("on_chain_doc_id"),
    fileSize: integer("file_size"),
    mimeType: text("mime_type"),
    uploadedBy: text("uploaded_by"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [
    index("documents_org_id_idx").on(t.orgId),
    index("documents_sha256_idx").on(t.sha256Hash),
  ]
);

export const insertDocumentSchema = createInsertSchema(documentsTable).omit({
  id: true,
  createdAt: true,
});
export type InsertDocument = z.infer<typeof insertDocumentSchema>;
export type Document = typeof documentsTable.$inferSelect;
