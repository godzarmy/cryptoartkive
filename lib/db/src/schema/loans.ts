import { pgTable, serial, text, integer, boolean, timestamp, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { artifactsTable } from "./artifacts";
import { organizationsTable } from "./organizations";

export const loansTable = pgTable("loans", {
  id: serial("id").primaryKey(),
  orgId: integer("org_id").references(() => organizationsTable.id),
  artifactId: integer("artifact_id").notNull().references(() => artifactsTable.id),
  borrowerName: text("borrower_name").notNull(),
  borrowerAddress: text("borrower_address"),
  startDate: text("start_date").notNull(),
  endDate: text("end_date").notNull(),
  durationDays: integer("duration_days").notNull(),
  agreementCid: text("agreement_cid"),
  status: text("status").notNull().default("active"),
  notes: text("notes"),
  onChainTxHash: text("on_chain_tx_hash"),
  concludedAt: timestamp("concluded_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("loans_org_id_idx").on(table.orgId),
  index("loans_artifact_id_idx").on(table.artifactId),
  index("loans_status_idx").on(table.status),
]);

export const insertLoanSchema = createInsertSchema(loansTable).omit({ id: true, createdAt: true, status: true, concludedAt: true });
export type InsertLoan = z.infer<typeof insertLoanSchema>;
export type Loan = typeof loansTable.$inferSelect;
