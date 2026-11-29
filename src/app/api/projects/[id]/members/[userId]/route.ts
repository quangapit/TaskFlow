import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { HttpError, ok, requireUser, route } from "@/lib/api";
import { logActivity } from "@/lib/activity";
import { getProjectAccess } from "@/lib/data";

type Ctx = { params: Promise<{ id: string; userId: string }> };

export const DELETE = route(async (_req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const { id, userId } = await ctx.params;
  const access = await getProjectAccess(id, user);
  if (!access) throw new HttpError(404, "Không tìm thấy dự án");
  if (!access.canManage) throw new HttpError(403, "Bạn không có quyền xoá thành viên");
  if (access.project.ownerId === userId) {
    throw new HttpError(400, "Không thể xoá chủ sở hữu khỏi dự án");
  }

  const db = await getDb();
  const [memberUser] = await db
    .select({ name: schema.users.name })
    .from(schema.users)
    .where(eq(schema.users.id, userId))
    .limit(1);

  const deleted = await db
    .delete(schema.projectMembers)
    .where(
      and(eq(schema.projectMembers.projectId, id), eq(schema.projectMembers.userId, userId)),
    )
    .returning();

  if (!deleted.length) throw new HttpError(404, "Thành viên không tồn tại trong dự án");

  // Keep the board consistent: tasks of a removed member become unassigned.
  await db
    .update(schema.tasks)
    .set({ assigneeId: null, updatedAt: new Date() })
    .where(and(eq(schema.tasks.projectId, id), eq(schema.tasks.assigneeId, userId)));

  await logActivity(
    id,
    user.id,
    "member_removed",
    `đã xoá ${memberUser?.name ?? "một thành viên"} khỏi dự án`,
  );

  return ok({ ok: true });
});
