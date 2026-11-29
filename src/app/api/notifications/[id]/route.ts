import { and, eq, isNull } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { HttpError, ok, requireUser, route } from "@/lib/api";

export const PATCH = route(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const db = await getDb();

  const [updated] = await db
    .update(schema.notifications)
    .set({ readAt: new Date() })
    .where(and(eq(schema.notifications.id, id), eq(schema.notifications.userId, user.id)))
    .returning({ id: schema.notifications.id });

  if (!updated) throw new HttpError(404, "Không tìm thấy thông báo");
  return ok({ ok: true });
});

export const DELETE = route(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const db = await getDb();
  await db
    .delete(schema.notifications)
    .where(and(eq(schema.notifications.id, id), eq(schema.notifications.userId, user.id)));
  return ok({ ok: true });
});
