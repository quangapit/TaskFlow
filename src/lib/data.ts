import { and, asc, desc, eq, gte, ilike, inArray, lte, ne, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { getDb, schema } from "@/db";
import type { DB } from "@/db";
import {
  ensureDeadlineNotifications,
  serializeNotification,
} from "@/lib/notifications";
import { HttpError } from "@/lib/api";
import { addDaysISO, isoDay, todayISO } from "@/lib/utils";
import type {
  AdminOverviewDTO,
  CommentDTO,
  DashboardDTO,
  MemberDTO,
  NotificationDTO,
  ProjectDTO,
  SafeUser,
  TagDTO,
  TaskDTO,
} from "@/lib/types";

const assignee = alias(schema.users, "assignee");

const taskFields = {
  id: schema.tasks.id,
  projectId: schema.tasks.projectId,
  title: schema.tasks.title,
  description: schema.tasks.description,
  status: schema.tasks.status,
  priority: schema.tasks.priority,
  assigneeId: schema.tasks.assigneeId,
  assigneeName: assignee.name,
  assigneeAvatarUrl: assignee.avatarUrl,
  dueDate: schema.tasks.dueDate,
  completedAt: schema.tasks.completedAt,
  createdAt: schema.tasks.createdAt,
  updatedAt: schema.tasks.updatedAt,
  commentCount: sql<number>`(select count(*) from ${schema.comments} where ${schema.comments.taskId} = ${schema.tasks.id})`,
  attachmentCount: sql<number>`(select count(*) from ${schema.attachments} where ${schema.attachments.taskId} = ${schema.tasks.id})`,
  checklistTotal: sql<number>`(select count(*) from ${schema.checklistItems} where ${schema.checklistItems.taskId} = ${schema.tasks.id})`,
  checklistDone: sql<number>`(select count(*) from ${schema.checklistItems} where ${schema.checklistItems.taskId} = ${schema.tasks.id} and ${schema.checklistItems.done} = true)`,
};

type TaskRow = {
  id: string;
  projectId: string;
  projectName?: string | null;
  projectColor?: string | null;
  title: string;
  description: string | null;
  status: TaskDTO["status"];
  priority: TaskDTO["priority"];
  assigneeId: string | null;
  assigneeName: string | null;
  assigneeAvatarUrl: string | null;
  dueDate: string | null;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  commentCount: number | string;
  attachmentCount: number | string;
  checklistTotal: number | string;
  checklistDone: number | string;
};

function mapTask(row: TaskRow): TaskDTO {
  return {
    id: row.id,
    projectId: row.projectId,
    projectName: row.projectName ?? undefined,
    projectColor: row.projectColor ?? undefined,
    title: row.title,
    description: row.description,
    status: row.status,
    priority: row.priority,
    assigneeId: row.assigneeId,
    assigneeName: row.assigneeName,
    assigneeAvatarUrl: row.assigneeAvatarUrl,
    dueDate: row.dueDate,
    completedAt: row.completedAt ? row.completedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    commentCount: Number(row.commentCount ?? 0),
    attachmentCount: Number(row.attachmentCount ?? 0),
    checklistTotal: Number(row.checklistTotal ?? 0),
    checklistDone: Number(row.checklistDone ?? 0),
    tags: [],
  };
}

async function attachTags(db: DB, tasks: TaskDTO[]) {
  if (!tasks.length) return tasks;
  const rows = await db
    .select({
      taskId: schema.taskTags.taskId,
      id: schema.tags.id,
      name: schema.tags.name,
      color: schema.tags.color,
    })
    .from(schema.taskTags)
    .innerJoin(schema.tags, eq(schema.tags.id, schema.taskTags.tagId))
    .where(inArray(schema.taskTags.taskId, tasks.map((task) => task.id)));

  const byTask = new Map<string, TagDTO[]>();
  for (const row of rows) {
    const list = byTask.get(row.taskId) ?? [];
    list.push({ id: row.id, name: row.name, color: row.color });
    byTask.set(row.taskId, list);
  }
  for (const task of tasks) task.tags = byTask.get(task.id) ?? [];
  return tasks;
}

export async function getChecklist(taskId: string) {
  const db = await getDb();
  const rows = await db
    .select({
      id: schema.checklistItems.id,
      title: schema.checklistItems.title,
      done: schema.checklistItems.done,
    })
    .from(schema.checklistItems)
    .where(eq(schema.checklistItems.taskId, taskId))
    .orderBy(asc(schema.checklistItems.createdAt));
  return rows;
}

export async function getAttachments(taskId: string) {
  const db = await getDb();
  const rows = await db
    .select({
      id: schema.attachments.id,
      filename: schema.attachments.filename,
      storedName: schema.attachments.storedName,
      mimeType: schema.attachments.mimeType,
      size: schema.attachments.size,
      createdAt: schema.attachments.createdAt,
      userId: schema.users.id,
      userName: schema.users.name,
      userAvatarUrl: schema.users.avatarUrl,
    })
    .from(schema.attachments)
    .innerJoin(schema.users, eq(schema.users.id, schema.attachments.userId))
    .where(eq(schema.attachments.taskId, taskId))
    .orderBy(desc(schema.attachments.createdAt));

  return rows.map((row) => ({
    id: row.id,
    filename: row.filename,
    mimeType: row.mimeType,
    size: row.size,
    url: `/api/files/${row.storedName}`,
    createdAt: row.createdAt.toISOString(),
    user: { id: row.userId, name: row.userName, avatarUrl: row.userAvatarUrl },
  }));
}

export async function getProjectActivities(projectId: string, limit = 15) {
  const db = await getDb();
  const rows = await db
    .select({
      id: schema.activities.id,
      type: schema.activities.type,
      message: schema.activities.message,
      createdAt: schema.activities.createdAt,
      userId: schema.users.id,
      userName: schema.users.name,
      userAvatarUrl: schema.users.avatarUrl,
    })
    .from(schema.activities)
    .leftJoin(schema.users, eq(schema.users.id, schema.activities.userId))
    .where(eq(schema.activities.projectId, projectId))
    .orderBy(desc(schema.activities.createdAt))
    .limit(limit);

  return rows.map((row) => ({
    id: row.id,
    type: row.type,
    message: row.message,
    createdAt: row.createdAt.toISOString(),
    user: row.userId
      ? { id: row.userId, name: row.userName ?? "", avatarUrl: row.userAvatarUrl }
      : null,
  }));
}

export async function accessibleProjectIds(db: DB, user: SafeUser) {
  if (user.role === "admin") {
    const rows = await db.select({ id: schema.projects.id }).from(schema.projects);
    return rows.map((r) => r.id);
  }
  const rows = await db
    .select({ id: schema.projectMembers.projectId })
    .from(schema.projectMembers)
    .where(eq(schema.projectMembers.userId, user.id));
  return rows.map((r) => r.id);
}

async function membersFor(db: DB, projectIds: string[]) {
  const map = new Map<string, MemberDTO[]>();
  if (!projectIds.length) return map;
  const rows = await db
    .select({
      projectId: schema.projectMembers.projectId,
      id: schema.users.id,
      name: schema.users.name,
      email: schema.users.email,
      avatarUrl: schema.users.avatarUrl,
      role: schema.projectMembers.role,
    })
    .from(schema.projectMembers)
    .innerJoin(schema.users, eq(schema.users.id, schema.projectMembers.userId))
    .where(inArray(schema.projectMembers.projectId, projectIds))
    .orderBy(asc(schema.projectMembers.createdAt));

  for (const row of rows) {
    const list = map.get(row.projectId) ?? [];
    list.push({
      id: row.id,
      name: row.name,
      email: row.email,
      avatarUrl: row.avatarUrl,
      role: row.role,
    });
    map.set(row.projectId, list);
  }
  return map;
}

async function projectTaskCounts(db: DB, projectIds: string[]) {
  const map = new Map<string, { total: number; done: number }>();
  if (!projectIds.length) return map;
  const rows = await db
    .select({ projectId: schema.tasks.projectId, status: schema.tasks.status })
    .from(schema.tasks)
    .where(inArray(schema.tasks.projectId, projectIds));
  for (const row of rows) {
    const entry = map.get(row.projectId) ?? { total: 0, done: 0 };
    entry.total += 1;
    if (row.status === "done") entry.done += 1;
    map.set(row.projectId, entry);
  }
  return map;
}

export async function getProjectsForUser(user: SafeUser, search?: string): Promise<ProjectDTO[]> {
  const db = await getDb();
  const ids = await accessibleProjectIds(db, user);
  if (!ids.length) return [];

  const filters = [inArray(schema.projects.id, ids)];
  if (search?.trim()) {
    const q = `%${search.trim()}%`;
    const match = or(ilike(schema.projects.name, q), ilike(schema.projects.description, q));
    if (match) filters.push(match);
  }

  const rows = await db
    .select()
    .from(schema.projects)
    .where(and(...filters))
    .orderBy(desc(schema.projects.updatedAt));

  const projectIds = rows.map((r) => r.id);
  const members = await membersFor(db, projectIds);
  const counts = await projectTaskCounts(db, projectIds);

  return rows.map((project) => {
    const projectMembers = members.get(project.id) ?? [];
    const count = counts.get(project.id) ?? { total: 0, done: 0 };
    const me = projectMembers.find((m) => m.id === user.id);
    return {
      id: project.id,
      name: project.name,
      description: project.description,
      color: project.color,
      ownerId: project.ownerId,
      deadline: project.deadline,
      createdAt: project.createdAt.toISOString(),
      updatedAt: project.updatedAt.toISOString(),
      taskCount: count.total,
      doneCount: count.done,
      memberCount: projectMembers.length,
      members: projectMembers,
      role: project.ownerId === user.id ? "owner" : me?.role ?? (user.role === "admin" ? "admin" : "member"),
    };
  });
}

export async function getProjectAccess(projectId: string, user: SafeUser) {
  const db = await getDb();
  const [project] = await db
    .select()
    .from(schema.projects)
    .where(eq(schema.projects.id, projectId))
    .limit(1);
  if (!project) return null;
  if (user.role === "admin" || project.ownerId === user.id) {
    return {
      project,
      isOwner: true,
      canManage: true,
    };
  }
  const [member] = await db
    .select({ role: schema.projectMembers.role })
    .from(schema.projectMembers)
    .where(
      and(
        eq(schema.projectMembers.projectId, projectId),
        eq(schema.projectMembers.userId, user.id),
      ),
    )
    .limit(1);
  if (!member) return null;
  return { project, isOwner: false, canManage: false };
}

export async function getProjectDetail(projectId: string, user: SafeUser) {
  const db = await getDb();
  const access = await getProjectAccess(projectId, user);
  if (!access) return null;

  const members = (await membersFor(db, [projectId])).get(projectId) ?? [];
  const rows = await db
    .select(taskFields)
    .from(schema.tasks)
    .leftJoin(assignee, eq(assignee.id, schema.tasks.assigneeId))
    .where(eq(schema.tasks.projectId, projectId))
    .orderBy(asc(schema.tasks.createdAt));
  const tasks = await attachTags(db, rows.map(mapTask));
  const done = tasks.filter((t) => t.status === "done").length;

  const projectTags = await db
    .select({ id: schema.tags.id, name: schema.tags.name, color: schema.tags.color })
    .from(schema.tags)
    .where(eq(schema.tags.projectId, projectId))
    .orderBy(asc(schema.tags.name));

  const project: ProjectDTO = {
    id: access.project.id,
    name: access.project.name,
    description: access.project.description,
    color: access.project.color,
    ownerId: access.project.ownerId,
    deadline: access.project.deadline,
    createdAt: access.project.createdAt.toISOString(),
    updatedAt: access.project.updatedAt.toISOString(),
    taskCount: tasks.length,
    doneCount: done,
    memberCount: members.length,
    members,
    role: access.project.ownerId === user.id ? "owner" : user.role === "admin" ? "admin" : "member",
  };

  return {
    project,
    tasks,
    canManage: access.canManage,
    members,
    tags: projectTags,
    activities: await getProjectActivities(projectId),
  };
}

export async function getTaskForUser(taskId: string, user: SafeUser) {
  const db = await getDb();
  const [row] = await db
    .select(taskFields)
    .from(schema.tasks)
    .leftJoin(assignee, eq(assignee.id, schema.tasks.assigneeId))
    .where(eq(schema.tasks.id, taskId))
    .limit(1);
  if (!row) return null;
  const access = await getProjectAccess(row.projectId, user);
  if (!access) return null;
  return (await attachTags(db, [mapTask(row)]))[0];
}

export async function getComments(taskId: string): Promise<CommentDTO[]> {
  const db = await getDb();
  const rows = await db
    .select({
      id: schema.comments.id,
      body: schema.comments.body,
      createdAt: schema.comments.createdAt,
      userId: schema.users.id,
      userName: schema.users.name,
      userAvatarUrl: schema.users.avatarUrl,
    })
    .from(schema.comments)
    .innerJoin(schema.users, eq(schema.users.id, schema.comments.userId))
    .where(eq(schema.comments.taskId, taskId))
    .orderBy(asc(schema.comments.createdAt));
  return rows.map((r) => ({
    id: r.id,
    body: r.body,
    createdAt: r.createdAt.toISOString(),
    user: { id: r.userId, name: r.userName, avatarUrl: r.userAvatarUrl },
  }));
}

export async function getDashboard(user: SafeUser): Promise<DashboardDTO> {
  const db = await getDb();
  const projects = await getProjectsForUser(user);
  const ids = projects.map((p) => p.id);
  const empty: DashboardDTO = {
    stats: { projects: 0, tasks: 0, done: 0, active: 0, overdue: 0, todo: 0 },
    trend: [],
    byStatus: [],
    byPriority: [],
    upcoming: [],
    myTasks: [],
    recentProjects: [],
  };
  if (!ids.length) return empty;

  const rows = await db
    .select({
      ...taskFields,
      projectName: schema.projects.name,
      projectColor: schema.projects.color,
    })
    .from(schema.tasks)
    .innerJoin(schema.projects, eq(schema.projects.id, schema.tasks.projectId))
    .leftJoin(assignee, eq(assignee.id, schema.tasks.assigneeId))
    .where(inArray(schema.tasks.projectId, ids))
    .orderBy(asc(schema.tasks.dueDate));

  const tasks = await attachTags(db, rows.map(mapTask));
  const today = todayISO();

  const statusOrder: TaskDTO["status"][] = ["todo", "in_progress", "review", "done"];
  const priorityOrder: TaskDTO["priority"][] = ["low", "medium", "high", "urgent"];

  const trend = Array.from({ length: 7 }, (_, i) => {
    const key = addDaysISO(today, i - 6);
    return {
      date: key,
      completed: tasks.filter((t) => t.completedAt && isoDay(t.completedAt) === key).length,
      created: tasks.filter((t) => isoDay(t.createdAt) === key).length,
    };
  });

  const myOpen = tasks
    .filter((t) => t.assigneeId === user.id && t.status !== "done")
    .sort((a, b) => (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999"));

  return {
    stats: {
      projects: projects.length,
      tasks: tasks.length,
      done: tasks.filter((t) => t.status === "done").length,
      active: tasks.filter((t) => t.status === "in_progress" || t.status === "review").length,
      overdue: tasks.filter((t) => t.status !== "done" && t.dueDate !== null && t.dueDate < today).length,
      todo: tasks.filter((t) => t.status === "todo").length,
    },
    trend,
    byStatus: statusOrder.map((status) => ({
      status,
      count: tasks.filter((t) => t.status === status).length,
    })),
    byPriority: priorityOrder.map((priority) => ({
      priority,
      count: tasks.filter((t) => t.priority === priority).length,
    })),
    upcoming: tasks
      .filter((t) => t.status !== "done" && t.dueDate !== null && t.dueDate >= today)
      .slice(0, 5),
    myTasks: myOpen.slice(0, 6),
    recentProjects: projects.slice(0, 4),
  };
}

export async function isProjectMember(projectId: string, userId: string) {
  const db = await getDb();
  const [row] = await db
    .select({ userId: schema.projectMembers.userId })
    .from(schema.projectMembers)
    .where(
      and(
        eq(schema.projectMembers.projectId, projectId),
        eq(schema.projectMembers.userId, userId),
      ),
    )
    .limit(1);
  return Boolean(row);
}

export type TaskFilters = {
  projectId?: string;
  status?: TaskDTO["status"];
  priority?: TaskDTO["priority"];
  assigneeId?: string;
  search?: string;
  from?: string;
  to?: string;
};

export async function searchTasks(user: SafeUser, filters: TaskFilters) {
  const db = await getDb();
  const ids = filters.projectId
    ? (await getProjectAccess(filters.projectId, user))
      ? [filters.projectId]
      : []
    : await accessibleProjectIds(db, user);
  if (!ids.length) return [];

  const conditions = [inArray(schema.tasks.projectId, ids)];
  if (filters.status) conditions.push(eq(schema.tasks.status, filters.status));
  if (filters.priority) conditions.push(eq(schema.tasks.priority, filters.priority));
  if (filters.assigneeId) conditions.push(eq(schema.tasks.assigneeId, filters.assigneeId));
  if (filters.from) conditions.push(gte(schema.tasks.dueDate, filters.from));
  if (filters.to) conditions.push(lte(schema.tasks.dueDate, filters.to));
  if (filters.search?.trim()) {
    conditions.push(ilike(schema.tasks.title, `%${filters.search.trim()}%`));
  }

  const rows = await db
    .select({
      ...taskFields,
      projectName: schema.projects.name,
      projectColor: schema.projects.color,
    })
    .from(schema.tasks)
    .innerJoin(schema.projects, eq(schema.projects.id, schema.tasks.projectId))
    .leftJoin(assignee, eq(assignee.id, schema.tasks.assigneeId))
    .where(and(...conditions))
    .orderBy(asc(schema.tasks.dueDate))
    .limit(500);

  return attachTags(db, rows.map(mapTask));
}

export async function getCalendarTasks(user: SafeUser, from: string, to: string) {
  const db = await getDb();
  const ids = await accessibleProjectIds(db, user);
  if (!ids.length) return [];
  const rows = await db
    .select({
      ...taskFields,
      projectName: schema.projects.name,
      projectColor: schema.projects.color,
    })
    .from(schema.tasks)
    .innerJoin(schema.projects, eq(schema.projects.id, schema.tasks.projectId))
    .leftJoin(assignee, eq(assignee.id, schema.tasks.assigneeId))
    .where(
      and(
        inArray(schema.tasks.projectId, ids),
        gte(schema.tasks.dueDate, from),
        lte(schema.tasks.dueDate, to),
        ne(schema.tasks.status, "done"),
      ),
    )
    .orderBy(asc(schema.tasks.dueDate));
  return attachTags(db, rows.map(mapTask));
}

export async function getNotifications(userId: string): Promise<NotificationDTO[]> {
  await ensureDeadlineNotifications(userId);
  const db = await getDb();
  const rows = await db
    .select()
    .from(schema.notifications)
    .where(eq(schema.notifications.userId, userId))
    .orderBy(desc(schema.notifications.createdAt))
    .limit(50);
  return rows.map(serializeNotification);
}

export async function getAdminOverview(): Promise<AdminOverviewDTO> {
  const db = await getDb();
  const userRows = await db
    .select({
      id: schema.users.id,
      name: schema.users.name,
      email: schema.users.email,
      role: schema.users.role,
      avatarUrl: schema.users.avatarUrl,
      createdAt: schema.users.createdAt,
    })
    .from(schema.users)
    .orderBy(desc(schema.users.createdAt));

  const ownedProjects = await db
    .select({ ownerId: schema.projects.ownerId })
    .from(schema.projects);
  const assignedTasks = await db
    .select({ assigneeId: schema.tasks.assigneeId, status: schema.tasks.status })
    .from(schema.tasks);

  const projectCounts = new Map<string, number>();
  for (const row of ownedProjects) {
    projectCounts.set(row.ownerId, (projectCounts.get(row.ownerId) ?? 0) + 1);
  }
  const taskCounts = new Map<string, number>();
  for (const row of assignedTasks) {
    if (!row.assigneeId) continue;
    taskCounts.set(row.assigneeId, (taskCounts.get(row.assigneeId) ?? 0) + 1);
  }

  return {
    users: userRows.map((u) => ({
      ...u,
      createdAt: u.createdAt.toISOString(),
      projectCount: projectCounts.get(u.id) ?? 0,
      taskCount: taskCounts.get(u.id) ?? 0,
    })),
    stats: {
      users: userRows.length,
      admins: userRows.filter((u) => u.role === "admin").length,
      projects: ownedProjects.length,
      tasks: assignedTasks.length,
      done: assignedTasks.filter((t) => t.status === "done").length,
    },
  };
}

export async function projectMemberIds(projectId: string) {
  const db = await getDb();
  const rows = await db
    .select({ userId: schema.projectMembers.userId })
    .from(schema.projectMembers)
    .where(eq(schema.projectMembers.projectId, projectId));
  return rows.map((r) => r.userId);
}

export async function validateTaskTags(projectId: string, tagIds: string[]) {
  const db = await getDb();
  const unique = [...new Set(tagIds)];
  if (unique.length) {
    const valid = await db
      .select({ id: schema.tags.id })
      .from(schema.tags)
      .where(and(eq(schema.tags.projectId, projectId), inArray(schema.tags.id, unique)));
    if (valid.length !== unique.length) {
      throw new HttpError(400, "Nhãn không hợp lệ hoặc không thuộc dự án");
    }
  }
  return unique;
}

export async function replaceTaskTags(taskId: string, tagIds: string[]) {
  const db = await getDb();
  await db.delete(schema.taskTags).where(eq(schema.taskTags.taskId, taskId));
  if (tagIds.length) {
    await db.insert(schema.taskTags).values(tagIds.map((tagId) => ({ taskId, tagId })));
  }
}
