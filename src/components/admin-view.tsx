"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  FolderKanban,
  ListChecks,
  Search,
  Shield,
  ShieldCheck,
  ShieldOff,
  Users,
} from "lucide-react";
import type { AdminOverviewDTO, SafeUser } from "@/lib/types";
import { apiFetch } from "@/lib/client";
import { Avatar, Badge, Button, EmptyState, Input } from "@/components/ui";
import { formatDate, isoDay } from "@/lib/utils";

export function AdminView({ user, overview }: { user: SafeUser; overview: AdminOverviewDTO }) {
  const router = useRouter();
  const [users, setUsers] = useState(overview.users);
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return users;
    return users.filter(
      (item) =>
        item.name.toLowerCase().includes(query) || item.email.toLowerCase().includes(query),
    );
  }, [users, search]);

  async function toggleRole(id: string, currentRole: "admin" | "user") {
    setBusyId(id);
    setError("");
    try {
      const updated = await apiFetch<{ id: string; role: "admin" | "user" }>(
        `/api/admin/users/${id}`,
        {
          method: "PATCH",
          body: JSON.stringify({ role: currentRole === "admin" ? "user" : "admin" }),
        },
      );
      setUsers((current) =>
        current.map((item) => (item.id === id ? { ...item, role: updated.role } : item)),
      );
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể cập nhật vai trò");
    } finally {
      setBusyId(null);
    }
  }

  const stats = [
    { label: "Người dùng", value: overview.stats.users, icon: Users, tone: "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300" },
    { label: "Quản trị viên", value: overview.stats.admins, icon: Shield, tone: "bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-300" },
    { label: "Dự án", value: overview.stats.projects, icon: FolderKanban, tone: "bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-300" },
    { label: "Công việc", value: overview.stats.tasks, icon: ListChecks, tone: "bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-300" },
    { label: "Đã hoàn thành", value: overview.stats.done, icon: CheckCircle2, tone: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2">
          <span className="flex size-8 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-300">
            <ShieldCheck className="size-4" />
          </span>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Quản trị hệ thống</h1>
        </div>
        <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
          Quản lý người dùng, phân quyền và theo dõi hoạt động toàn hệ thống.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-5">
        {stats.map((stat) => (
          <div key={stat.label} className="card p-4">
            <span className={`flex size-9 items-center justify-center rounded-xl ${stat.tone}`}>
              <stat.icon className="size-[18px]" />
            </span>
            <p className="mt-3 text-2xl font-bold tracking-tight">{stat.value}</p>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{stat.label}</p>
          </div>
        ))}
      </div>

      {error ? (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-600 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300">
          {error}
        </p>
      ) : null}

      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4 sm:p-5 dark:border-slate-800">
          <div>
            <h2 className="text-sm font-semibold">Người dùng</h2>
            <p className="text-xs text-slate-400">{users.length} tài khoản trong hệ thống</p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <Input
              placeholder="Tìm theo tên hoặc email..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        {filtered.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px]">
              <thead className="border-b border-slate-100 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-950/30">
                <tr>
                  <th className="table-head">Người dùng</th>
                  <th className="table-head">Vai trò</th>
                  <th className="table-head">Dự án</th>
                  <th className="table-head">Công việc</th>
                  <th className="table-head">Tham gia</th>
                  <th className="table-head text-right">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((item) => {
                  const isSelf = item.id === user.id;
                  return (
                    <tr key={item.id} className="transition hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                      <td className="table-cell">
                        <div className="flex items-center gap-3">
                          <Avatar name={item.name} src={item.avatarUrl} size="sm" />
                          <div className="min-w-0">
                            <p className="flex items-center gap-1.5 truncate font-semibold text-slate-900 dark:text-white">
                              {item.name}
                              {isSelf ? <Badge tone="indigo">Bạn</Badge> : null}
                            </p>
                            <p className="truncate text-[11px] text-slate-400">{item.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="table-cell">
                        <Badge tone={item.role === "admin" ? "violet" : "slate"}>
                          {item.role === "admin" ? (
                            <ShieldCheck className="size-3" />
                          ) : (
                            <Shield className="size-3" />
                          )}
                          {item.role === "admin" ? "Admin" : "User"}
                        </Badge>
                      </td>
                      <td className="table-cell">{item.projectCount}</td>
                      <td className="table-cell">{item.taskCount}</td>
                      <td className="table-cell text-xs text-slate-400">
                        {formatDate(isoDay(item.createdAt))}
                      </td>
                      <td className="table-cell text-right">
                        <Button
                          variant={item.role === "admin" ? "secondary" : "ghost"}
                          size="sm"
                          disabled={isSelf}
                          loading={busyId === item.id}
                          onClick={() => toggleRole(item.id, item.role)}
                        >
                          {item.role === "admin" ? (
                            <>
                              <ShieldOff className="size-3.5" /> Hạ quyền
                            </>
                          ) : (
                            <>
                              <ShieldCheck className="size-3.5" /> Cấp admin
                            </>
                          )}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={<Users className="size-6" />}
            title="Không tìm thấy người dùng"
            description="Thử tìm kiếm với từ khoá khác."
            className="m-4 border-0"
          />
        )}
      </div>

      <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-700 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300">
        Lưu ý: Quản trị viên có quyền xem và quản lý toàn bộ dự án. Chỉ cấp quyền admin cho người
        thực sự cần thiết.
      </div>
    </div>
  );
}
