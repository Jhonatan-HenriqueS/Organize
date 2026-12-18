import "server-only";
import { Pool } from "pg";

let pool: Pool | undefined;

export function db() {
  if (!process.env.DATABASE_URL) throw new Error("Missing Organize database configuration.");
  return pool ??= new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 3,
    connectionTimeoutMillis: 10000,
  });
}
