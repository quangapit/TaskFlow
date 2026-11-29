import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { HttpError, ok, parseBody, requireUser, route } from "@/lib/api";
import { getProjectAccess } from "@/lib/data";
import { tagSchema } from "@/lib/validation";

type Ctx = { params: Promise<{ id: string }> };

export const POST = route(async (req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const access = await getProjectAccess(id, user);
  if (!access) throw new HttpError(404, "Không tìm thấy dự án");

  const input = await parseBody(req, tagSchema);
  const db = await getDb();
  const [existing] = await db
    .select({ id: schema.tags.id })
    .from(schema.tags)
    .where(and(eq(schema.tags.projectId, id), eq(schema.tags.name, input.name)))
    .limit(1);
  if (existing) throw new HttpError(409, "Nhãn này đã tồn tại trong dự án");

  const [tag] = await db
    .insert(schema.tags)
    .values({ projectId: id, name: input.name, color: input.color ?? "#6366f1" })
    .returning();

  return ok({ id: tag.id, name: tag.name, color: tag.color }, 201);
});
