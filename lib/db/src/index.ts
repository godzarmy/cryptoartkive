import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

// Explicitly set ssl.rejectUnauthorized to silence the pg-connection-string
// deprecation warning about sslmode='require'/'prefer' semantics changing in v9.
// Current and future behavior: full certificate validation (verify-full equivalent).
export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: true },
});
export const db = drizzle(pool, { schema });

export * from "./schema";
