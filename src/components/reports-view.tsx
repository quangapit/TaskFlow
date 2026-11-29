"use client";

import { useState } from "react";
import {
  Download,
  FolderKanban,
  Percent,
  Search,
  TrendingUp,
  TriangleAlert,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ReportsDTO } from "@/lib/types";
import { apiFetch } from "@/lib/client";
import { Avatar, Badge, Button, EmptyState, Input, Progress, Select } from "@/components/ui";
import {
  PRIORITY_LABELS,
  STATUS_COLORS,
  STATUS_LABELS,
  formatDate,
  formatShortDate,
} from "@/lib/utils";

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

export function ReportsView({
  projects,
  initial,
}: {
  projects: { id: string; name: string; color: string }[];
  initial: ReportsDTO;
}) {
  const [data, setData] = useState(initial);
  const [projectId, setProjectId] = useState("");
  const [from, setFrom] = useState(initial.range.from);
  const [to, setTo] = useState(initial.range.to);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function apply() {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (from) params.set("from", from);
      if (to) params.set("to", to);
      if (projectId) params.set("projectId", projectId);
      const result = await apiFetch<ReportsDTO>(`/api/reports?${params.toString()}`);
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tải báo cáo");
    } finally {
      setLoading(false);
    }
  }

  const exportParams = new URLSearchParams();
  if (from) exportParams.set("from", from);
  if (to) exportParams.set("to", to);
  if (projectId) exportParams.set("projectId", projectId);
  const exportUrl = `/api/reports/export?${exportParams.toString()}`;

  const memberChart = data.members
    .filter((member) => member.total > 0)
    .map((member) => ({
      name: member.name.length > 14 ? `${member.name.slice(0, 13)}…` : member.name,
      done: member.done,
      open: member.open,
    }));

  const cards = [
    {
      label: "Tổng công việc",
      value: data.summary.tasks,
      icon: FolderKanban,
      tone: "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300",
      hint: `${formatDate(data.range.from)} – ${formatDate(data.range.to)}`,
    },
    {
      label: "Hoàn thành",
      value: data.summary.done,
      icon: TrendingUp,
      tone: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300",
      hint: `${data.summary.completedLast7} việc trong 7 ngày qua`,
    },
    {
      label: "Đang mở",
      value: data.summary.open,
      icon: Search,
      tone: "bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-300",
      hint: "Cần tiếp tục xử lý",
    },
    {
      label: "Quá hạn",
      value: data.summary.overdue,
      icon: TriangleAlert,
      tone: "bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300",
      hint: "Ưu tiên xử lý ngay",
    },
    {
      label: "Tỉ lệ hoàn thành",
      value: `${data.summary.rate}%`,
      icon: Percent,
      tone: "bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-300",
      hint: `${data.summary.completedLast30} việc trong 30 ngày`,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Báo cáo & năng suất</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Hiệu suất theo thành viên trong khoảng thời gian bạn chọn.
          </p>
        </div>
        <a href={exportUrl} className="btn-secondary" download>
          <Download className="size-4" />
          Xuất CSV
        </a>
      </div>

      <div className="card flex flex-wrap items-end gap-3 p-4">
        <div className="min-w-44 flex-1">
          <label className="label" htmlFor="report-project">
            Dự án
          </label>
          <Select
            id="report-project"
            value={projectId}
            onChange={(event) => setProjectId(event.target.value)}
          >
            <option value="">Tất cả dự án</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <label className="label" htmlFor="report-from">
            Từ ngày
          </label>
          <Input
            id="report-from"
            type="date"
            value={from}
            onChange={(event) => setFrom(event.target.value)}
          />
        </div>
        <div>
          <label className="label" htmlFor="report-to">
            Đến ngày
          </label>
          <Input
            id="report-to"
            type="date"
            value={to}
            onChange={(event) => setTo(event.target.value)}
          />
        </div>
        <Button onClick={apply} loading={loading}>
          Áp dụng
        </Button>
      </div>

      {error ? (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-600 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300">
          {error}
        </p>
      ) : null}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-5">
        {cards.map((card) => (
          <div key={card.label} className="card p-4">
            <span className={`flex size-9 items-center justify-center rounded-xl ${card.tone}`}>
              <card.icon className="size-[18px]" />
            </span>
            <p className="mt-3 text-2xl font-bold tracking-tight">{card.value}</p>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{card.label}</p>
            <p className="mt-0.5 hidden text-[10px] text-slate-400 sm:block">{card.hint}</p>
          </div>
        ))}
      </div>

      {data.summary.tasks === 0 ? (
        <EmptyState
          icon={<FolderKanban className="size-6" />}
          title="Không có dữ liệu trong khoảng này"
          description="Thử mở rộng khoảng thời gian hoặc chọn dự án khác."
        />
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="card p-5">
              <h2 className="text-sm font-semibold">Năng suất theo thành viên</h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Công việc hoàn thành và còn mở
              </p>
              <div className="mt-4 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={memberChart} margin={{ top: 8, right: 4, left: -24, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.18} vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: "#94a3b8", fontSize: 10 }}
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
                    <Tooltip content={<ChartTooltip />} cursor={{ fill: "#6366f10d" }} />
                    <Legend
                      wrapperStyle={{ fontSize: 11, color: "#94a3b8" }}
                      iconType="circle"
                      iconSize={8}
                    />
                    <Bar dataKey="done" name="Hoàn thành" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={28} />
                    <Bar dataKey="open" name="Đang mở" fill="#6366f1" radius={[4, 4, 0, 0]} maxBarSize={28} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card p-5">
              <h2 className="text-sm font-semibold">Nhịp độ 14 ngày</h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Công việc hoàn thành và tạo mới theo ngày
              </p>
              <div className="mt-4 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.trend} margin={{ top: 8, right: 4, left: -24, bottom: 0 }}>
                    <defs>
                      <linearGradient id="reportDone" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#6366f1" stopOpacity={0.3} />
                        <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.18} vertical={false} />
                    <XAxis
                      dataKey="date"
                      tickFormatter={formatShortDate}
                      tick={{ fill: "#94a3b8", fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                      dy={8}
                      interval={2}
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
                      fill="url(#reportDone)"
                    />
                    <Area
                      type="monotone"
                      dataKey="created"
                      name="Tạo mới"
                      stroke="#c4b5fd"
                      strokeWidth={2}
                      fill="transparent"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4 sm:p-5 dark:border-slate-800">
              <div>
                <h2 className="text-sm font-semibold">Hiệu suất thành viên</h2>
                <p className="text-xs text-slate-400">
                  {data.project ? data.project.name : "Tất cả dự án"} · {formatDate(data.range.from)} –{" "}
                  {formatDate(data.range.to)}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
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

            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px]">
                <thead className="border-b border-slate-100 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-950/30">
                  <tr>
                    <th className="table-head">Thành viên</th>
                    <th className="table-head">Tổng</th>
                    <th className="table-head">Hoàn thành</th>
                    <th className="table-head">Đang mở</th>
                    <th className="table-head">Quá hạn</th>
                    <th className="table-head w-48">Tỉ lệ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {data.members.map((member) => (
                    <tr key={member.userId ?? "unassigned"} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                      <td className="table-cell">
                        <div className="flex items-center gap-2.5">
                          {member.userId ? (
                            <Avatar name={member.name} size="xs" />
                          ) : (
                            <span className="flex size-6 items-center justify-center rounded-full border border-dashed border-slate-300 text-slate-400 dark:border-slate-600">
                              ?
                            </span>
                          )}
                          <div>
                            <p className="text-sm font-medium">{member.name}</p>
                            {member.email ? (
                              <p className="text-[10px] text-slate-400">{member.email}</p>
                            ) : null}
                          </div>
                        </div>
                      </td>
                      <td className="table-cell font-semibold">{member.total}</td>
                      <td className="table-cell text-emerald-600 dark:text-emerald-400">{member.done}</td>
                      <td className="table-cell">{member.open}</td>
                      <td className="table-cell">
                        {member.overdue > 0 ? (
                          <Badge tone="rose">{member.overdue}</Badge>
                        ) : (
                          <span className="text-slate-400">0</span>
                        )}
                      </td>
                      <td className="table-cell">
                        <div className="flex items-center gap-2">
                          <Progress value={member.rate} className="flex-1" />
                          <span className="w-9 text-right text-xs font-semibold">{member.rate}%</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap gap-2 border-t border-slate-100 p-4 dark:border-slate-800">
              {data.byPriority.map((item) => (
                <Badge key={item.priority} tone="slate">
                  {PRIORITY_LABELS[item.priority]} · {item.count}
                </Badge>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
