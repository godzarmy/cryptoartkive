import { pgTable, serial, integer, text, boolean, timestamp, unique } from "drizzle-orm/pg-core";
import { organizationsTable } from "./organizations";

export const orgUsersTable = pgTable(
  "org_users",
  {
    id: serial("id").primaryKey(),
    orgId: integer("org_id")
      .notNull()
      .references(() => organizationsTable.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    role: text("role").notNull().default("curator"),
    mustChangePassword: boolean("must_change_password").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [unique("org_users_org_email_unique").on(t.orgId, t.email)],
);

export type OrgUser = typeof orgUsersTable.$inferSelect;
export type InsertOrgUser = typeof orgUsersTable.$inferInsert;
