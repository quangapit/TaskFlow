import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { HttpError, ok, parseBody, requireUser, route } from "@/lib/api";
import { logActivity } from "@/lib/activity";
import { getProjectAccess, getProjectDetail } from "@/lib/data";
import { deleteUpload } from "@/lib/uploads";
import { projectSchema } from "@/lib/validation";

type Ctx = { params: Promise<{ id: string }> };

export const GET = route(async (_req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const detail = await getProjectDetail(id, user);
  if (!detail) throw new HttpError(404, "Không tìm thấy dự án");
  return ok(detail);
});

export const PATCH = route(async (req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const access = await getProjectAccess(id, user);
  if (!access) throw new HttpError(404, "Không tìm thấy dự án");
  if (!access.canManage) throw new HttpError(403, "Bạn không có quyền sửa dự án này");

  const input = await parseBody(req, projectSchema.partial());
  const db = await getDb();

  const [updated] = await db
    .update(schema.projects)
    .set({
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.description !== undefined
        ? { description: input.description?.trim() || null }
        : {}),
      ...(input.color !== undefined ? { color: input.color } : {}),
      ...(input.deadline !== undefined ? { deadline: input.deadline || null } : {}),
      updatedAt: new Date(),
    })
    .where(eq(schema.projects.id, id))
    .returning();

  await logActivity(id, user.id, "project_updated", "đã cập nhật thông tin dự án");
  return ok({ id: updated.id, name: updated.name });
});

export const DELETE = route(async (_req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const access = await getProjectAccess(id, user);
  if (!access) throw new HttpError(404, "Không tìm thấy dự án");
  if (!access.canManage) throw new HttpError(403, "Bạn không có quyền xoá dự án này");

  const db = await getDb();
  const files = await db
    .select({ storedName: schema.attachments.storedName })
    .from(schema.attachments)
    .innerJoin(schema.tasks, eq(schema.tasks.id, schema.attachments.taskId))
    .where(eq(schema.tasks.projectId, id));

  await db.delete(schema.projects).where(eq(schema.projects.id, id));
  for (const file of files) await deleteUpload(file.storedName);
  return ok({ ok: true });
});
