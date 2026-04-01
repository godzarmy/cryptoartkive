import { pgTable, serial, text, boolean, integer, timestamp, uniqueIndex, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { organizationsTable } from "./organizations";

export const artifactsTable = pgTable("artifacts", {
  id: serial("id").primaryKey(),
  orgId: integer("org_id").references(() => organizationsTable.id),
  inventoryNumber: text("inventory_number").notNull(),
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
  visibility: text("visibility").notNull().default("public"),
  imageUrl: text("image_url"),

  // Administrative & Legal
  accessionDate: text("accession_date"),
  acquisitionMethod: text("acquisition_method"),
  donorSource: text("donor_source"),
  creditLine: text("credit_line"),
  copyrightStatus: text("copyright_status"),
  licensingAgreements: text("licensing_agreements"),

  // Technical Metadata
  masterFileFormat: text("master_file_format"),
  codecBitrate: text("codec_bitrate"),
  resolutionAspectRatio: text("resolution_aspect_ratio"),
  frameRate: text("frame_rate"),
  audioFormat: text("audio_format"),
  osRequirements: text("os_requirements"),
  softwareDependencies: text("software_dependencies"),
  hardwareSpecs: text("hardware_specs"),

  // Installation & Variable
  artistIntent: text("artist_intent"),
  installationRequirements: text("installation_requirements"),
  equipmentList: text("equipment_list"),
  interactivityDescription: text("interactivity_description"),
  spaceRequirements: text("space_requirements"),

  // Preservation & Lifecycle
  conditionReport: text("condition_report"),
  obsolescenceRisk: text("obsolescence_risk"),
  migrationHistory: text("migration_history"),
  emulationStrategy: text("emulation_strategy"),
  mediaLifeExpectancy: text("media_life_expectancy"),
  backupStorageLocation: text("backup_storage_location"),

  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => [
  uniqueIndex("artifacts_org_inventory_unique").on(table.orgId, table.inventoryNumber),
  index("artifacts_org_id_idx").on(table.orgId),
  index("artifacts_visibility_idx").on(table.visibility),
  index("artifacts_token_id_idx").on(table.tokenId),
  index("artifacts_on_loan_idx").on(table.onLoan),
]);

export const insertArtifactSchema = createInsertSchema(artifactsTable).omit({ id: true, createdAt: true, updatedAt: true, onLoan: true });
export type InsertArtifact = z.infer<typeof insertArtifactSchema>;
export type Artifact = typeof artifactsTable.$inferSelect;
