import { sql } from "drizzle-orm";
import { getDb } from "@/db";
import { ok, route } from "@/lib/api";

export const GET = route(async () => {
  const db = await getDb();
  await db.execute(sql`select 1`);
  return ok({ status: "ok" });
});
