import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

export const curatorsTable = pgTable("curators", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
