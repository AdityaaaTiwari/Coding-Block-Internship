import { readdir, readFile } from "node:fs/promises";
import { database, pool, transaction } from "./config/db.js";

const directory = new URL("./migrations/", import.meta.url);
try {
  database();
  await transaction(async (client) => {
    await client.query("SELECT pg_advisory_xact_lock(880201)");
    await client.query("CREATE TABLE IF NOT EXISTS marketplace_migrations (name text PRIMARY KEY)");
    const applied = await client.query("SELECT name FROM marketplace_migrations");
    for (const name of (await readdir(directory)).filter((file) => file.endsWith(".sql")).sort()) {
      if (applied.rows.some((row) => row.name === name)) continue;
      await client.query(await readFile(new URL(name, directory), "utf8"));
      await client.query("INSERT INTO marketplace_migrations (name) VALUES ($1)", [name]);
      console.log(`Applied ${name}`);
    }
  });
  console.log("PostgreSQL schema is up to date");
} catch (error) {
  console.error("Migration failed:", error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
