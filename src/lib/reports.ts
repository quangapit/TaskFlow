import { and, eq, gte, inArray, lte, or } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { HttpError } from "@/lib/api";
import { accessibleProjectIds } from "@/lib/data";
import type { ReportsDTO, SafeUser } from "@/lib/types";
import { addDaysISO, isoDay, todayISO } from "@/lib/utils";

export type ReportFilters = { from?: string; to?: string; projectId?: string };

const TZ_OFFSET = "+07:00";

function rangeStart(date: string) {
  return new Date(`${date}T00:00:00${TZ_OFFSET}`);
}

function rangeEnd(date: string) {
  return new Date(`${date}T23:59:59${TZ_OFFSET}`);
}

async function scope(user: SafeUser, filters: ReportFilters) {
  const db = await getDb();
  let ids = await accessibleProjectIds(db, user);
  let project: { id: string; name: string } | null = null;

  if (filters.projectId) {
    if (!ids.includes(filters.projectId)) throw new HttpError(404, "Không tìm thấy dự án");
    const [row] = await db
      .select({ id: schema.projects.id, name: schema.projects.name })
      .from(schema.projects)
      .where(eq(schema.projects.id, filters.projectId))
      .limit(1);
    if (!row) throw new HttpError(404, "Không tìm thấy dự án");
    ids = [row.id];
    project = row;
  }

  return { db, ids, project };
}

async function loadRows(user: SafeUser, filters: ReportFilters) {
  const { db, ids, project } = await scope(user, filters);
  if (!ids.length) return { db, ids, project, rows: [] as ReportRow[] };

  const rows = await db
    .select({
      id: schema.tasks.id,
      title: schema.tasks.title,
      status: schema.tasks.status,
      priority: schema.tasks.priority,
      assigneeId: schema.tasks.assigneeId,
      assigneeName: schema.users.name,
      assigneeEmail: schema.users.email,
      dueDate: schema.tasks.dueDate,
      completedAt: schema.tasks.completedAt,
      createdAt: schema.tasks.createdAt,
      projectId: schema.projects.id,
      projectName: schema.projects.name,
    })
    .from(schema.tasks)
    .innerJoin(schema.projects, eq(schema.projects.id, schema.tasks.projectId))
    .leftJoin(schema.users, eq(schema.users.id, schema.tasks.assigneeId))
    .where(
      and(
        inArray(schema.tasks.projectId, ids),
        gte(schema.tasks.createdAt, rangeStart(filters.from!)),
        lte(schema.tasks.createdAt, rangeEnd(filters.to!)),
      ),
    )
    .orderBy(schema.projects.name, schema.tasks.title);

  return { db, ids, project, rows };
}

type ReportRow = {
  id: string;
  title: string;
  status: "todo" | "in_progress" | "review" | "done";
  priority: "low" | "medium" | "high" | "urgent";
  assigneeId: string | null;
  assigneeName: string | null;
  assigneeEmail: string | null;
  dueDate: string | null;
  completedAt: Date | null;
  createdAt: Date;
  projectId: string;
  projectName: string;
};

function normalizeFilters(filters: ReportFilters) {
  const today = todayISO();
  const from = filters.from ?? addDaysISO(today, -29);
  const to = filters.to ?? today;
  if (from > to) throw new HttpError(400, "Khoảng thời gian không hợp lệ");
  return { ...filters, from, to };
}

export async function getReports(user: SafeUser, rawFilters: ReportFilters): Promise<ReportsDTO> {
  const filters = normalizeFilters(rawFilters);
  const { db, ids, project, rows } = await loadRows(user, filters);
  const today = todayISO();

  const summary = {
    tasks: rows.length,
    done: rows.filter((row) => row.status === "done").length,
    open: rows.filter((row) => row.status !== "done").length,
    overdue: rows.filter(
      (row) => row.status !== "done" && row.dueDate !== null && row.dueDate < today,
    ).length,
    rate: rows.length
      ? Math.round((rows.filter((row) => row.status === "done").length / rows.length) * 100)
      : 0,
    completedLast7: 0,
    completedLast30: 0,
  };

  const monthAgo = rangeStart(addDaysISO(today, -29));
  const trendRows = ids.length
    ? await db
        .select({
          createdAt: schema.tasks.createdAt,
          completedAt: schema.tasks.completedAt,
        })
        .from(schema.tasks)
        .where(
          and(
            inArray(schema.tasks.projectId, ids),
            or(
              gte(schema.tasks.createdAt, monthAgo),
              gte(schema.tasks.completedAt, monthAgo),
            ),
          ),
        )
    : [];

  const weekAgo = rangeStart(addDaysISO(today, -6));
  for (const row of trendRows) {
    if (row.completedAt && row.completedAt >= weekAgo) summary.completedLast7 += 1;
    if (row.completedAt && row.completedAt >= monthAgo) summary.completedLast30 += 1;
  }

  const trend = Array.from({ length: 14 }, (_, index) => {
    const key = addDaysISO(today, index - 13);
    return {
      date: key,
      completed: trendRows.filter(
        (row) => row.completedAt !== null && isoDay(row.completedAt) === key,
      ).length,
      created: trendRows.filter((row) => isoDay(row.createdAt) === key).length,
    };
  });

  const byBucket = new Map<
    string,
    {
      userId: string | null;
      name: string;
      email: string | null;
      total: number;
      done: number;
      overdue: number;
    }
  >();

  for (const row of rows) {
    const key = row.assigneeId ?? "unassigned";
    const entry = byBucket.get(key) ?? {
      userId: row.assigneeId,
      name: row.assigneeName ?? "Chưa giao",
      email: row.assigneeEmail,
      total: 0,
      done: 0,
      overdue: 0,
    };
    entry.total += 1;
    if (row.status === "done") entry.done += 1;
    if (row.status !== "done" && row.dueDate !== null && row.dueDate < today) entry.overdue += 1;
    byBucket.set(key, entry);
  }

  const statusOrder: ReportRow["status"][] = ["todo", "in_progress", "review", "done"];
  const priorityOrder: ReportRow["priority"][] = ["low", "medium", "high", "urgent"];

  return {
    summary,
    members: [...byBucket.values()]
      .map((entry) => ({
        userId: entry.userId,
        name: entry.name,
        email: entry.email,
        total: entry.total,
        done: entry.done,
        open: entry.total - entry.done,
        overdue: entry.overdue,
        rate: entry.total ? Math.round((entry.done / entry.total) * 100) : 0,
      }))
      .sort((a, b) => b.total - a.total),
    trend,
    byPriority: priorityOrder.map((priority) => ({
      priority,
      count: rows.filter((row) => row.priority === priority).length,
    })),
    byStatus: statusOrder.map((status) => ({
      status,
      count: rows.filter((row) => row.status === status).length,
    })),
    range: { from: filters.from!, to: filters.to! },
    project,
  };
}

function csvCell(value: unknown) {
  const text = value === null || value === undefined ? "" : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

export async function exportReportCsv(user: SafeUser, rawFilters: ReportFilters) {
  const filters = normalizeFilters(rawFilters);
  const { rows } = await loadRows(user, filters);
  const header = [
    "Dự án",
    "Công việc",
    "Trạng thái",
    "Ưu tiên",
    "Người phụ trách",
    "Email",
    "Hạn chót",
    "Hoàn thành lúc",
    "Tạo lúc",
  ];
  const lines = [header.map(csvCell).join(",")];
  for (const row of rows) {
    lines.push(
      [
        row.projectName,
        row.title,
        row.status,
        row.priority,
        row.assigneeName ?? "",
        row.assigneeEmail ?? "",
        row.dueDate ?? "",
        row.completedAt ? row.completedAt.toISOString() : "",
        row.createdAt.toISOString(),
      ]
        .map(csvCell)
        .join(","),
    );
  }
  return { csv: `\ufeff${lines.join("\r\n")}`, from: filters.from!, to: filters.to! };
}
