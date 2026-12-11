import pg from "pg";
import { config } from "dotenv";
import { fileURLToPath } from "node:url";

if (!process.env.VERCEL && process.env.NODE_ENV !== "production") {
  config({ path: fileURLToPath(new URL("../.env", import.meta.url)), quiet: true });
}

export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: 3,
  idleTimeoutMillis: 10_000,
  connectionTimeoutMillis: 5_000,
  query_timeout: 15_000,
});

pool.on("error", (error) => console.error("Idle PostgreSQL connection failed", error.code));

export function database() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");
  return pool;
}

export async function transaction(work) {
  const client = await database().connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}
