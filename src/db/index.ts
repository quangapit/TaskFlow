import path from "node:path";
import type { PgDatabase } from "drizzle-orm/pg-core";
import * as schema from "./schema";

export type DB = PgDatabase<any, typeof schema>;

async function init(): Promise<DB> {
  const url = process.env.DATABASE_URL?.trim();

  if (url) {
    const { Pool } = await import("pg");
    const { drizzle } = await import("drizzle-orm/node-postgres");
    const { migrate } = await import("drizzle-orm/node-postgres/migrator");
    const pool = new Pool({ connectionString: url, max: 10 });
    const db = drizzle(pool, { schema });
    await migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
    return db as unknown as DB;
  }

  // Zero-setup local mode: real PostgreSQL compiled to WASM, persisted on disk.
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const client = new PGlite(path.join(process.cwd(), ".data"));
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
  return db as unknown as DB;
}

export function getDb(): Promise<DB> {
  const g = globalThis as typeof globalThis & { __taskflowDb?: Promise<DB> };
  if (!g.__taskflowDb) {
    g.__taskflowDb = init().catch((err) => {
      g.__taskflowDb = undefined;
      throw err;
    });
  }
  return g.__taskflowDb;
}

export { schema };
