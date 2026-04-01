import { pgTable, serial, text, integer, numeric, timestamp, boolean, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { organizationsTable } from "./organizations";

export const fundraiserCampaignsTable = pgTable("fundraiser_campaigns", {
  id: serial("id").primaryKey(),
  orgId: integer("org_id").references(() => organizationsTable.id),
  title: text("title").notNull(),
  description: text("description"),
  imageCid: text("image_cid"),
  imageUrl: text("image_url"),
  metadataCid: text("metadata_cid"),
  editionSize: integer("edition_size").notNull(),
  soldCount: integer("sold_count").notNull().default(0),
  priceUsd: numeric("price_usd", { precision: 10, scale: 2 }),
  priceMatic: numeric("price_matic", { precision: 20, scale: 8 }),
  priceToken: numeric("price_token", { precision: 30, scale: 8 }),
  recipientWallet: text("recipient_wallet"),
  contractCampaignId: integer("contract_campaign_id"),
  contractAddress: text("contract_address"),
  status: text("status").notNull().default("active"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => [
  index("fundraiser_campaigns_org_id_idx").on(table.orgId),
  index("fundraiser_campaigns_status_idx").on(table.status),
]);

export const fundraiserPurchasesTable = pgTable("fundraiser_purchases", {
  id: serial("id").primaryKey(),
  campaignId: integer("campaign_id").notNull().references(() => fundraiserCampaignsTable.id),
  buyerWallet: text("buyer_wallet"),
  buyerEmail: text("buyer_email"),
  quantity: integer("quantity").notNull().default(1),
  paymentMethod: text("payment_method").notNull(),
  stripeSessionId: text("stripe_session_id"),
  stripePaymentIntentId: text("stripe_payment_intent_id"),
  txHash: text("tx_hash"),
  mintStatus: text("mint_status").notNull().default("pending"),
  amountUsd: numeric("amount_usd", { precision: 10, scale: 2 }),
  amountMatic: numeric("amount_matic", { precision: 20, scale: 8 }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertFundraiserCampaignSchema = createInsertSchema(fundraiserCampaignsTable).omit({
  id: true,
  soldCount: true,
  createdAt: true,
  updatedAt: true,
});

export const insertFundraiserPurchaseSchema = createInsertSchema(fundraiserPurchasesTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type FundraiserCampaign = typeof fundraiserCampaignsTable.$inferSelect;
export type InsertFundraiserCampaign = z.infer<typeof insertFundraiserCampaignSchema>;
export type FundraiserPurchase = typeof fundraiserPurchasesTable.$inferSelect;
export type InsertFundraiserPurchase = z.infer<typeof insertFundraiserPurchaseSchema>;
