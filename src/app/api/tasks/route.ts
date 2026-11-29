import { z } from "zod";
import { getDb, schema } from "@/db";
import { HttpError, ok, parseBody, requireUser, route } from "@/lib/api";
import {
  getProjectAccess,
  isProjectMember,
  projectMemberIds,
  replaceTaskTags,
  searchTasks,
  validateTaskTags,
} from "@/lib/data";
import { logActivity } from "@/lib/activity";
import { createNotification, emitToUsers } from "@/lib/notifications";
import { taskCreateSchema } from "@/lib/validation";

const filterSchema = z.object({
  projectId: z.string().uuid().optional(),
  status: z.enum(["todo", "in_progress", "review", "done"]).optional(),
  priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
  assigneeId: z.string().uuid().optional(),
  search: z.string().max(200).optional(),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export const GET = route(async (req: Request) => {
  const user = await requireUser();
  const raw = Object.fromEntries(new URL(req.url).searchParams);
  const filters = filterSchema.parse(
    Object.fromEntries(Object.entries(raw).filter(([, value]) => value !== "")),
  );
  return ok(await searchTasks(user, filters));
});

export const POST = route(async (req: Request) => {
  const user = await requireUser();
  const input = await parseBody(req, taskCreateSchema);
  const access = await getProjectAccess(input.projectId, user);
  if (!access) throw new HttpError(404, "Không tìm thấy dự án");

  const assigneeId = input.assigneeId || null;
  if (assigneeId && !(await isProjectMember(input.projectId, assigneeId))) {
    throw new HttpError(400, "Người được giao không phải thành viên dự án");
  }
  const tagIds = input.tagIds ? await validateTaskTags(input.projectId, input.tagIds) : [];

  const db = await getDb();
  const [task] = await db
    .insert(schema.tasks)
    .values({
      projectId: input.projectId,
      title: input.title,
      description: input.description?.trim() || null,
      status: input.status ?? "todo",
      priority: input.priority ?? "medium",
      assigneeId,
      createdById: user.id,
      dueDate: input.dueDate || null,
      completedAt: input.status === "done" ? new Date() : null,
    })
    .returning();

  if (tagIds.length) await replaceTaskTags(task.id, tagIds);

  if (assigneeId && assigneeId !== user.id) {
    await createNotification({
      userId: assigneeId,
      type: "assigned",
      title: "Bạn được giao một công việc mới",
      body: `${user.name} đã giao "${task.title}" trong dự án "${access.project.name}".`,
      link: `/projects/${task.projectId}?task=${task.id}`,
    });
  }

  await logActivity(task.projectId, user.id, "task_created", `đã tạo công việc “${task.title}”`);
  emitToUsers(await projectMemberIds(task.projectId), "task:changed", {
    projectId: task.projectId,
    taskId: task.id,
  });

  return ok({ id: task.id }, 201);
});
