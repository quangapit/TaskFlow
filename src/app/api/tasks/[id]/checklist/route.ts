import { getDb, schema } from "@/db";
import { HttpError, ok, parseBody, requireUser, route } from "@/lib/api";
import {
  getTaskForUser,
  projectMemberIds,
} from "@/lib/data";
import { emitToUsers } from "@/lib/notifications";
import { checklistCreateSchema } from "@/lib/validation";

type Ctx = { params: Promise<{ id: string }> };

export const POST = route(async (req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const task = await getTaskForUser(id, user);
  if (!task) throw new HttpError(404, "Không tìm thấy công việc");

  const { title } = await parseBody(req, checklistCreateSchema);
  const db = await getDb();
  const [item] = await db
    .insert(schema.checklistItems)
    .values({ taskId: id, title })
    .returning();

  emitToUsers(await projectMemberIds(task.projectId), "task:changed", {
    projectId: task.projectId,
    taskId: id,
  });

  return ok({ id: item.id, title: item.title, done: item.done }, 201);
});
