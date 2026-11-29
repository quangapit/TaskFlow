"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  FolderKanban,
  ListChecks,
  Plus,
  Timer,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { DashboardDTO, SafeUser, TaskDTO } from "@/lib/types";
import { Avatar, Badge, EmptyState, Progress } from "@/components/ui";
import {
  APP_TIMEZONE,
  PRIORITY_LABELS,
  STATUS_COLORS,
  STATUS_DOTS,
  STATUS_LABELS,
  daysUntil,
  formatDate,
  formatShortDate,
  greeting,
  isOverdue,
  projectProgress,
} from "@/lib/utils";

const STAT_ICONS = {
  projects: FolderKanban,
  tasks: ListChecks,
  done: CheckCircle2,
  active: Timer,
  overdue: AlertTriangle,
};

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg dark:border-slate-700 dark:bg-slate-900">
      <p className="mb-1 font-semibold text-slate-900 dark:text-white">{label}</p>
      {payload.map((entry: any) => (
        <p key={entry.dataKey} className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
          <span className="size-2 rounded-full" style={{ background: entry.color }} />
          {entry.name}: <span className="font-semibold text-slate-800 dark:text-slate-200">{entry.value}</span>
        </p>
      ))}
    </div>
  );
}

function TaskRow({ task }: { task: TaskDTO }) {
  return (
    <Link
      href={`/projects/${task.projectId}?task=${task.id}`}
      className="group flex items-center gap-3 rounded-xl px-2 py-2.5 transition hover:bg-slate-50 dark:hover:bg-slate-800/60"
    >
      <span className={`size-2 shrink-0 rounded-full ${STATUS_DOTS[task.status]}`} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-slate-800 group-hover:text-indigo-600 dark:text-slate-200 dark:group-hover:text-indigo-300">
          {task.title}
        </p>
        <p className="mt-0.5 truncate text-[11px] text-slate-400">
          {task.projectName}
          {task.assigneeName ? ` · ${task.assigneeName}` : ""}
        </p>
      </div>
      <span
        className={`shrink-0 text-[11px] font-medium ${
          isOverdue(task.dueDate, task.status)
            ? "text-rose-500"
            : "text-slate-400"
        }`}
      >
        {task.dueDate ? formatDate(task.dueDate) : "—"}
      </span>
    </Link>
  );
}

export function DashboardView({ user, data }: { user: SafeUser; data: DashboardDTO }) {
  const stats = [
    { key: "projects", label: "Dự án", value: data.stats.projects, hint: "đang theo dõi", tone: "text-indigo-500 bg-indigo-50 dark:bg-indigo-500/10" },
    { key: "tasks", label: "Công việc", value: data.stats.tasks, hint: "trong tất cả dự án", tone: "text-violet-500 bg-violet-50 dark:bg-violet-500/10" },
    { key: "done", label: "Hoàn thành", value: data.stats.done, hint: "đã hoàn thành", tone: "text-emerald-500 bg-emerald-50 dark:bg-emerald-500/10" },
    { key: "active", label: "Đang thực hiện", value: data.stats.active, hint: "đang thực hiện", tone: "text-sky-500 bg-sky-50 dark:bg-sky-500/10" },
    { key: "overdue", label: "Quá hạn", value: data.stats.overdue, hint: "cần xử lý ngay", tone: "text-rose-500 bg-rose-50 dark:bg-rose-500/10" },
  ] as const;

  const completionRate =
    data.stats.tasks === 0 ? 0 : Math.round((data.stats.done / data.stats.tasks) * 100);

  const pieData = data.byStatus.map((item) => ({
    ...item,
    name: STATUS_LABELS[item.status],
    color:
      item.status === "done"
        ? "#10b981"
        : item.status === "in_progress"
          ? "#0ea5e9"
          : item.status === "review"
            ? "#f59e0b"
            : "#94a3b8",
  }));

  const today = new Date();
  const dateLabel = new Intl.DateTimeFormat("vi-VN", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    timeZone: APP_TIMEZONE,
  }).format(today);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            {dateLabel}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
            {greeting()}, {user.name} 👋
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Đây là tổng quan công việc của bạn hôm nay.
          </p>
        </div>
        <Link href="/projects" className="btn-primary">
          <Plus className="size-4" />
          Quản lý dự án
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-5">
        {stats.map((stat) => {
          const Icon = STAT_ICONS[stat.key];
          return (
            <div key={stat.key} className="card p-4 transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="flex items-start justify-between">
                <span className={`flex size-9 items-center justify-center rounded-xl ${stat.tone}`}>
                  <Icon className="size-[18px]" />
                </span>
                {stat.key === "done" ? (
                  <span className="text-[11px] font-semibold text-emerald-500">{completionRate}%</span>
                ) : null}
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight">{stat.value}</p>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{stat.label}</p>
              <p className="mt-0.5 hidden text-[10px] text-slate-400 sm:block">{stat.hint}</p>
            </div>
          );
        })}
      </div>

      {data.stats.projects === 0 ? (
        <div className="card p-6">
          <EmptyState
            icon={<FolderKanban className="size-6" />}
            title="Chưa có dự án nào"
            description="Tạo dự án đầu tiên để bắt đầu chia nhỏ công việc và theo dõi tiến độ."
            action={
              <Link href="/projects" className="btn-primary">
                <Plus className="size-4" />
                Tạo dự án
              </Link>
            }
          />
        </div>
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="card p-5 lg:col-span-2">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-sm font-semibold">Hiệu suất 7 ngày</h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    Công việc hoàn thành và tạo mới theo ngày
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="flex items-center gap-1.5">
                    <span className="size-2 rounded-full bg-indigo-500" /> Hoàn thành
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="size-2 rounded-full bg-violet-300" /> Tạo mới
                  </span>
                </div>
              </div>
              <div className="mt-4 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.trend} margin={{ top: 8, right: 4, left: -24, bottom: 0 }}>
                    <defs>
                      <linearGradient id="doneGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#6366f1" stopOpacity={0.3} />
                        <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="createdGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#c4b5fd" stopOpacity={0.25} />
                        <stop offset="100%" stopColor="#c4b5fd" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.18} vertical={false} />
                    <XAxis
                      dataKey="date"
                      tickFormatter={formatShortDate}
                      tick={{ fill: "#94a3b8", fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      dy={8}
                    />
                    <YAxis
                      tick={{ fill: "#94a3b8", fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      allowDecimals={false}
                    />
                    <Tooltip content={<ChartTooltip />} />
                    <Area
                      type="monotone"
                      dataKey="completed"
                      name="Hoàn thành"
                      stroke="#6366f1"
                      strokeWidth={2.5}
                      fill="url(#doneGradient)"
                    />
                    <Area
                      type="monotone"
                      dataKey="created"
                      name="Tạo mới"
                      stroke="#c4b5fd"
                      strokeWidth={2}
                      fill="url(#createdGradient)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card p-5">
              <h2 className="text-sm font-semibold">Trạng thái công việc</h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Tổng {data.stats.tasks} công việc
              </p>
              <div className="relative mt-2 h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="count"
                      nameKey="name"
                      innerRadius={52}
                      outerRadius={76}
                      paddingAngle={3}
                      strokeWidth={0}
                    >
                      {pieData.map((entry) => (
                        <Cell key={entry.status} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<ChartTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-bold">{completionRate}%</span>
                  <span className="text-[10px] text-slate-400">hoàn thành</span>
                </div>
              </div>
              <div className="mt-2 space-y-2">
                {pieData.map((item) => (
                  <div key={item.status} className="flex items-center gap-2 text-xs">
                    <span className="size-2 rounded-full" style={{ background: item.color }} />
                    <span className="flex-1 text-slate-500 dark:text-slate-400">{item.name}</span>
                    <span className="font-semibold">{item.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <div className="card p-5 lg:col-span-2">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold">Hạn chót sắp tới</h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    Công việc cần chú ý trong thời gian tới
                  </p>
                </div>
                <Link
                  href="/calendar"
                  className="flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  Xem lịch <ArrowUpRight className="size-3.5" />
                </Link>
              </div>
              <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
                {data.upcoming.length ? (
                  data.upcoming.map((task) => {
                    const days = task.dueDate ? daysUntil(task.dueDate) : null;
                    return (
                      <Link
                        key={task.id}
                        href={`/projects/${task.projectId}?task=${task.id}`}
                        className="group flex items-center gap-3 py-3 transition"
                      >
                        <span
                          className="flex size-9 shrink-0 items-center justify-center rounded-xl text-white"
                          style={{ background: task.projectColor ?? "#6366f1" }}
                        >
                          <Clock3 className="size-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium group-hover:text-indigo-600 dark:group-hover:text-indigo-300">
                            {task.title}
                          </p>
                          <p className="truncate text-[11px] text-slate-400">
                            {task.projectName} · {task.assigneeName ?? "Chưa giao"}
                          </p>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1">
                          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            {formatDate(task.dueDate)}
                          </span>
                          {days !== null && days <= 2 ? (
                            <Badge tone={days <= 0 ? "rose" : "amber"}>
                              {days <= 0 ? "Hôm nay" : `Còn ${days} ngày`}
                            </Badge>
                          ) : null}
                        </div>
                      </Link>
                    );
                  })
                ) : (
                  <p className="py-8 text-center text-sm text-slate-400">
                    Không có deadline nào sắp tới.
                  </p>
                )}
              </div>
            </div>

            <div className="card p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">Việc của tôi</h2>
                <Avatar name={user.name} src={user.avatarUrl} size="xs" />
              </div>
              <div className="mt-3 space-y-1">
                {data.myTasks.length ? (
                  data.myTasks.map((task) => <TaskRow key={task.id} task={task} />)
                ) : (
                  <p className="py-8 text-center text-sm text-slate-400">
                    Bạn không có công việc nào đang mở.
                  </p>
                )}
              </div>
              {data.myTasks.length ? (
                <Link
                  href="/projects"
                  className="mt-3 flex items-center justify-center gap-1 rounded-xl border border-dashed border-slate-200 py-2 text-xs font-medium text-slate-500 transition hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:text-slate-400"
                >
                  Xem tất cả dự án <ArrowUpRight className="size-3.5" />
                </Link>
              ) : null}
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <div className="card p-5 lg:col-span-2">
              <h2 className="text-sm font-semibold">Dự án gần đây</h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {data.recentProjects.map((project) => (
                  <Link
                    key={project.id}
                    href={`/projects/${project.id}`}
                    className="group rounded-xl border border-slate-100 p-3.5 transition hover:border-indigo-200 hover:bg-slate-50/60 dark:border-slate-800 dark:hover:border-indigo-500/30 dark:hover:bg-slate-800/40"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="flex size-8 items-center justify-center rounded-lg text-white"
                        style={{ background: project.color }}
                      >
                        <FolderKanban className="size-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold group-hover:text-indigo-600 dark:group-hover:text-indigo-300">
                          {project.name}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {project.doneCount}/{project.taskCount} công việc
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-slate-500">
                        {projectProgress(project.doneCount, project.taskCount)}%
                      </span>
                    </div>
                    <Progress
                      value={projectProgress(project.doneCount, project.taskCount)}
                      className="mt-3"
                    />
                  </Link>
                ))}
              </div>
            </div>

            <div className="card p-5">
              <h2 className="text-sm font-semibold">Mức ưu tiên</h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Phân bổ công việc theo mức ưu tiên
              </p>
              <div className="mt-5 space-y-4">
                {data.byPriority.map((item) => {
                  const max = Math.max(...data.byPriority.map((entry) => entry.count), 1);
                  return (
                    <div key={item.priority}>
                      <div className="mb-1.5 flex items-center justify-between text-xs">
                        <span className="text-slate-500 dark:text-slate-400">
                          {PRIORITY_LABELS[item.priority]}
                        </span>
                        <span className="font-semibold">{item.count}</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className={`h-full rounded-full ${
                            item.priority === "urgent"
                              ? "bg-rose-500"
                              : item.priority === "high"
                                ? "bg-orange-400"
                                : item.priority === "medium"
                                  ? "bg-blue-400"
                                  : "bg-slate-300 dark:bg-slate-600"
                          }`}
                          style={{ width: `${(item.count / max) * 100}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="mt-5 flex flex-wrap gap-1.5">
                {data.byStatus.map((item) => (
                  <span
                    key={item.status}
                    className={`rounded-full px-2 py-1 text-[10px] font-semibold ${STATUS_COLORS[item.status]}`}
                  >
                    {STATUS_LABELS[item.status]} · {item.count}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
