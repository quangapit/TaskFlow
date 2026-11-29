import { and, eq, isNull } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { ok, requireUser, route } from "@/lib/api";

export const POST = route(async () => {
  const user = await requireUser();
  const db = await getDb();
  await db
    .update(schema.notifications)
    .set({ readAt: new Date() })
    .where(and(eq(schema.notifications.userId, user.id), isNull(schema.notifications.readAt)));
  return ok({ ok: true });
});
