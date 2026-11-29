import { and, eq, gte, lte, ne, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import type { NotificationDTO } from "@/lib/types";
import { addDaysISO, formatDate, todayISO } from "@/lib/utils";

export function emitToUser(userId: string, event: string, payload: unknown) {
  const io = (globalThis as typeof globalThis & { __io?: any }).__io;
  io?.to(`user:${userId}`).emit(event, payload);
}

export function emitToUsers(userIds: string[], event: string, payload: unknown) {
  for (const id of new Set(userIds)) emitToUser(id, event, payload);
}

export function serializeNotification(n: typeof schema.notifications.$inferSelect): NotificationDTO {
  return {
    id: n.id,
    type: n.type,
    title: n.title,
    body: n.body,
    link: n.link,
    readAt: n.readAt ? n.readAt.toISOString() : null,
    createdAt: n.createdAt.toISOString(),
  };
}

type NewNotification = {
  userId: string;
  type: NotificationDTO["type"];
  title: string;
  body?: string | null;
  link?: string | null;
};

export async function createNotification(input: NewNotification) {
  const db = await getDb();
  const [row] = await db.insert(schema.notifications).values(input).returning();
  const dto = serializeNotification(row);
  emitToUser(input.userId, "notification", dto);
  return dto;
}

/** Creates at most one "due soon" notification per task every 12 hours. */
export async function ensureDeadlineNotifications(userId: string) {
  const db = await getDb();
  const now = new Date();
  const today = todayISO();
  const in48h = addDaysISO(today, 2);

  const due = await db
    .select({
      id: schema.tasks.id,
      title: schema.tasks.title,
      projectId: schema.tasks.projectId,
      dueDate: schema.tasks.dueDate,
      projectName: schema.projects.name,
    })
    .from(schema.tasks)
    .innerJoin(schema.projects, eq(schema.projects.id, schema.tasks.projectId))
    .where(
      and(
        eq(schema.tasks.assigneeId, userId),
        ne(schema.tasks.status, "done"),
        gte(schema.tasks.dueDate, today),
        lte(schema.tasks.dueDate, in48h),
      ),
    );

  for (const task of due) {
    const link = `/projects/${task.projectId}?task=${task.id}`;
    const [existing] = await db
      .select({ id: schema.notifications.id })
      .from(schema.notifications)
      .where(
        and(
          eq(schema.notifications.userId, userId),
          eq(schema.notifications.type, "deadline"),
          eq(schema.notifications.link, link),
          gte(schema.notifications.createdAt, new Date(now.getTime() - 12 * 3600 * 1000)),
        ),
      )
      .limit(1);
    if (existing) continue;

    const [row] = await db
      .insert(schema.notifications)
      .values({
        userId,
        type: "deadline",
        title: "Công việc sắp đến hạn",
        body:
          task.dueDate === today
            ? `"${task.title}" (${task.projectName}) đến hạn hôm nay.`
            : `"${task.title}" (${task.projectName}) sẽ đến hạn vào ${formatDate(task.dueDate)}.`,
        link,
      })
      .returning();
    emitToUser(userId, "notification", serializeNotification(row));
  }
}

export async function unreadCount(userId: string) {
  const db = await getDb();
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(schema.notifications)
    .where(and(eq(schema.notifications.userId, userId), sql`${schema.notifications.readAt} is null`));
  return Number(row?.n ?? 0);
}
