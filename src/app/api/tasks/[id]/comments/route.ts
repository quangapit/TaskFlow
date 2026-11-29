import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { HttpError, ok, parseBody, requireUser, route } from "@/lib/api";
import {
  getComments,
  getProjectAccess,
  projectMemberIds,
} from "@/lib/data";
import { logActivity } from "@/lib/activity";
import { createNotification, emitToUsers } from "@/lib/notifications";
import { commentSchema } from "@/lib/validation";

type Ctx = { params: Promise<{ id: string }> };

async function loadTask(taskId: string) {
  const db = await getDb();
  const [task] = await db
    .select({
      id: schema.tasks.id,
      title: schema.tasks.title,
      projectId: schema.tasks.projectId,
      assigneeId: schema.tasks.assigneeId,
      createdById: schema.tasks.createdById,
    })
    .from(schema.tasks)
    .where(eq(schema.tasks.id, taskId))
    .limit(1);
  return task ?? null;
}

export const GET = route(async (_req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const task = await loadTask(id);
  if (!task) throw new HttpError(404, "Không tìm thấy công việc");
  const access = await getProjectAccess(task.projectId, user);
  if (!access) throw new HttpError(404, "Không tìm thấy công việc");
  return ok(await getComments(id));
});

export const POST = route(async (req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const task = await loadTask(id);
  if (!task) throw new HttpError(404, "Không tìm thấy công việc");
  const access = await getProjectAccess(task.projectId, user);
  if (!access) throw new HttpError(404, "Không tìm thấy công việc");

  const { body } = await parseBody(req, commentSchema);
  const db = await getDb();
  const [comment] = await db
    .insert(schema.comments)
    .values({ taskId: id, userId: user.id, body })
    .returning();

  const members = await db
    .select({
      id: schema.users.id,
      name: schema.users.name,
      email: schema.users.email,
    })
    .from(schema.projectMembers)
    .innerJoin(schema.users, eq(schema.users.id, schema.projectMembers.userId))
    .where(eq(schema.projectMembers.projectId, task.projectId));

  const mentionedEmails = new Set(
    [...body.matchAll(/@([\w.+-]+@[\w.-]+\.\w+)/g)].map((match) =>
      match[1].toLowerCase(),
    ),
  );
  const mentioned = new Set(
    members
      .filter(
        (member) =>
          member.id !== user.id && mentionedEmails.has(member.email.toLowerCase()),
      )
      .map((member) => member.id),
  );

  const recipients = new Set<string>(
    [task.assigneeId, task.createdById, access.project.ownerId, ...mentioned].filter(
      (value): value is string => Boolean(value) && value !== user.id,
    ),
  );
  for (const userId of recipients) {
    const isMention = mentioned.has(userId);
    await createNotification({
      userId,
      type: isMention ? "mention" : "comment",
      title: isMention ? "Bạn được nhắc đến trong bình luận" : "Bình luận mới",
      body: `${user.name} đã bình luận về "${task.title}": ${body.slice(0, 120)}`,
      link: `/projects/${task.projectId}?task=${task.id}`,
    });
  }

  await logActivity(
    task.projectId,
    user.id,
    "comment",
    `đã bình luận trong công việc “${task.title}”`,
  );
  emitToUsers(await projectMemberIds(task.projectId), "task:changed", {
    projectId: task.projectId,
    taskId: task.id,
  });

  return ok(
    {
      id: comment.id,
      body: comment.body,
      createdAt: comment.createdAt.toISOString(),
      user: { id: user.id, name: user.name, avatarUrl: user.avatarUrl },
    },
    201,
  );
});
