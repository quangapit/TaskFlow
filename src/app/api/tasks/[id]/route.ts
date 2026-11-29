import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { HttpError, ok, parseBody, requireUser, route } from "@/lib/api";
import {
  getAttachments,
  getChecklist,
  getComments,
  getProjectAccess,
  getTaskForUser,
  isProjectMember,
  projectMemberIds,
  replaceTaskTags,
  validateTaskTags,
} from "@/lib/data";
import { logActivity } from "@/lib/activity";
import { createNotification, emitToUsers } from "@/lib/notifications";
import { deleteUpload } from "@/lib/uploads";
import { STATUS_LABELS } from "@/lib/utils";
import { taskUpdateSchema } from "@/lib/validation";

type Ctx = { params: Promise<{ id: string }> };

export const GET = route(async (_req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const task = await getTaskForUser(id, user);
  if (!task) throw new HttpError(404, "Không tìm thấy công việc");
  return ok({
    task,
    comments: await getComments(id),
    checklist: await getChecklist(id),
    attachments: await getAttachments(id),
  });
});

export const PATCH = route(async (req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const db = await getDb();

  const [task] = await db
    .select()
    .from(schema.tasks)
    .where(eq(schema.tasks.id, id))
    .limit(1);
  if (!task) throw new HttpError(404, "Không tìm thấy công việc");

  const access = await getProjectAccess(task.projectId, user);
  if (!access) throw new HttpError(404, "Không tìm thấy công việc");

  const input = await parseBody(req, taskUpdateSchema);
  const assigneeId =
    input.assigneeId === undefined ? undefined : input.assigneeId || null;

  if (assigneeId && !(await isProjectMember(task.projectId, assigneeId))) {
    throw new HttpError(400, "Người được giao không phải thành viên dự án");
  }
  const tagIds =
    input.tagIds !== undefined
      ? await validateTaskTags(task.projectId, input.tagIds)
      : null;

  let completedAt = task.completedAt;
  if (input.status !== undefined && input.status !== task.status) {
    completedAt = input.status === "done" ? new Date() : null;
  }

  await db
    .update(schema.tasks)
    .set({
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined
        ? { description: input.description?.trim() || null }
        : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.priority !== undefined ? { priority: input.priority } : {}),
      ...(assigneeId !== undefined ? { assigneeId } : {}),
      ...(input.dueDate !== undefined ? { dueDate: input.dueDate || null } : {}),
      completedAt,
      updatedAt: new Date(),
    })
    .where(eq(schema.tasks.id, id));

  if (tagIds) await replaceTaskTags(id, tagIds);

  if (assigneeId && assigneeId !== task.assigneeId && assigneeId !== user.id) {
    await createNotification({
      userId: assigneeId,
      type: "assigned",
      title: "Bạn được giao một công việc",
      body: `${user.name} đã giao "${input.title ?? task.title}" trong dự án "${access.project.name}".`,
      link: `/projects/${task.projectId}?task=${task.id}`,
    });
  }

  const statusChanged = input.status !== undefined && input.status !== task.status;
  await logActivity(
    task.projectId,
    user.id,
    statusChanged ? "task_status" : "task_updated",
    statusChanged
      ? `đã chuyển “${task.title}” sang ${STATUS_LABELS[input.status!]}`
      : `đã cập nhật công việc “${task.title}”`,
  );

  emitToUsers(await projectMemberIds(task.projectId), "task:changed", {
    projectId: task.projectId,
    taskId: id,
  });

  const updated = await getTaskForUser(id, user);
  return ok(updated);
});

export const DELETE = route(async (_req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const db = await getDb();

  const [task] = await db
    .select({ projectId: schema.tasks.projectId, title: schema.tasks.title })
    .from(schema.tasks)
    .where(eq(schema.tasks.id, id))
    .limit(1);
  if (!task) throw new HttpError(404, "Không tìm thấy công việc");

  const access = await getProjectAccess(task.projectId, user);
  if (!access) throw new HttpError(404, "Không tìm thấy công việc");

  const files = await db
    .select({ storedName: schema.attachments.storedName })
    .from(schema.attachments)
    .where(eq(schema.attachments.taskId, id));

  await db.delete(schema.tasks).where(eq(schema.tasks.id, id));
  for (const file of files) await deleteUpload(file.storedName);
  await logActivity(task.projectId, user.id, "task_deleted", `đã xoá công việc “${task.title}”`);
  emitToUsers(await projectMemberIds(task.projectId), "task:changed", {
    projectId: task.projectId,
    taskId: id,
  });

  return ok({ ok: true });
});
