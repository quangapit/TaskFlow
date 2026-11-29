import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { HttpError, ok, parseBody, requireUser, route } from "@/lib/api";
import { getTaskForUser, projectMemberIds } from "@/lib/data";
import { emitToUsers } from "@/lib/notifications";
import { checklistUpdateSchema } from "@/lib/validation";

type Ctx = { params: Promise<{ id: string; itemId: string }> };

async function guard(id: string, itemId: string, user: Awaited<ReturnType<typeof requireUser>>) {
  const task = await getTaskForUser(id, user);
  if (!task) throw new HttpError(404, "Không tìm thấy công việc");
  const db = await getDb();
  const [item] = await db
    .select()
    .from(schema.checklistItems)
    .where(
      and(eq(schema.checklistItems.id, itemId), eq(schema.checklistItems.taskId, id)),
    )
    .limit(1);
  if (!item) throw new HttpError(404, "Không tìm thấy mục checklist");
  return { task, db, item };
}

export const PATCH = route(async (req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const { id, itemId } = await ctx.params;
  const { task, db } = await guard(id, itemId, user);
  const input = await parseBody(req, checklistUpdateSchema);

  const [updated] = await db
    .update(schema.checklistItems)
    .set({
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.done !== undefined ? { done: input.done } : {}),
    })
    .where(eq(schema.checklistItems.id, itemId))
    .returning();

  emitToUsers(await projectMemberIds(task.projectId), "task:changed", {
    projectId: task.projectId,
    taskId: id,
  });

  return ok({ id: updated.id, title: updated.title, done: updated.done });
});

export const DELETE = route(async (_req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const { id, itemId } = await ctx.params;
  const { task, db } = await guard(id, itemId, user);

  await db.delete(schema.checklistItems).where(eq(schema.checklistItems.id, itemId));
  emitToUsers(await projectMemberIds(task.projectId), "task:changed", {
    projectId: task.projectId,
    taskId: id,
  });

  return ok({ ok: true });
});
