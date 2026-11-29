import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { HttpError, ok, requireUser, route } from "@/lib/api";
import { getProjectAccess } from "@/lib/data";

type Ctx = { params: Promise<{ id: string; tagId: string }> };

export const DELETE = route(async (_req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const { id, tagId } = await ctx.params;
  const access = await getProjectAccess(id, user);
  if (!access) throw new HttpError(404, "Không tìm thấy dự án");

  const db = await getDb();
  const deleted = await db
    .delete(schema.tags)
    .where(and(eq(schema.tags.id, tagId), eq(schema.tags.projectId, id)))
    .returning({ id: schema.tags.id });

  if (!deleted.length) throw new HttpError(404, "Không tìm thấy nhãn");
  return ok({ ok: true });
});
