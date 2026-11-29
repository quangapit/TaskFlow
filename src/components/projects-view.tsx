"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CalendarDays,
  FolderKanban,
  Plus,
  Search,
  Users,
} from "lucide-react";
import type { ProjectDTO, SafeUser } from "@/lib/types";
import { apiFetch } from "@/lib/client";
import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  Input,
  Modal,
  Progress,
  Textarea,
} from "@/components/ui";
import {
  cn,
  daysUntil,
  formatDate,
  projectProgress,
  todayISO,
} from "@/lib/utils";

const COLORS = ["#6366f1", "#8b5cf6", "#0ea5e9", "#10b981", "#f59e0b", "#f43f5e", "#ec4899", "#14b8a6"];

export function ProjectsView({ user, projects }: { user: SafeUser; projects: ProjectDTO[] }) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<"all" | "owner" | "member">("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
    description: "",
    color: COLORS[0],
    deadline: "",
  });

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return projects.filter((project) => {
      const matchQuery =
        !query ||
        project.name.toLowerCase().includes(query) ||
        (project.description ?? "").toLowerCase().includes(query);
      const matchTab =
        tab === "all" ||
        (tab === "owner" && (project.role === "owner" || project.role === "admin")) ||
        (tab === "member" && project.role === "member");
      return matchQuery && matchTab;
    });
  }, [projects, search, tab]);

  async function createProject(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      const created = await apiFetch<{ id: string }>("/api/projects", {
        method: "POST",
        body: JSON.stringify({
          name: form.name,
          description: form.description || null,
          color: form.color,
          deadline: form.deadline || null,
        }),
      });
      setCreateOpen(false);
      setForm({ name: "", description: "", color: COLORS[0], deadline: "" });
      router.push(`/projects/${created.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tạo dự án");
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Dự án</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {projects.length} dự án · {projects.filter((p) => p.role === "owner" || p.role === "admin").length} do bạn quản lý
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="size-4" />
          Dự án mới
        </Button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <Input
            placeholder="Tìm kiếm dự án..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="pl-10"
          />
        </div>
        <div className="flex gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          {[
            { key: "all", label: "Tất cả" },
            { key: "owner", label: "Tôi quản lý" },
            { key: "member", label: "Tham gia" },
          ].map((item) => (
            <button
              key={item.key}
              onClick={() => setTab(item.key as typeof tab)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-semibold transition",
                tab === item.key
                  ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300"
                  : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((project) => {
            const progress = projectProgress(project.doneCount, project.taskCount);
            const days = project.deadline ? daysUntil(project.deadline) : null;
            return (
              <Link
                key={project.id}
                href={`/projects/${project.id}`}
                className="card group relative overflow-hidden p-5 transition duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-indigo-500/5"
              >
                <div
                  className="pointer-events-none absolute -right-10 -top-10 size-32 rounded-full opacity-[0.07] blur-2xl transition group-hover:opacity-[0.14]"
                  style={{ background: project.color }}
                />
                <div className="flex items-start justify-between gap-3">
                  <span
                    className="flex size-11 items-center justify-center rounded-xl text-white shadow-sm"
                    style={{ background: project.color }}
                  >
                    <FolderKanban className="size-5" />
                  </span>
                  <div className="flex items-center gap-2">
                    {project.role === "owner" || project.role === "admin" ? (
                      <Badge tone="indigo">Quản lý</Badge>
                    ) : (
                      <Badge>Thành viên</Badge>
                    )}
                    <ArrowRight className="size-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-indigo-500" />
                  </div>
                </div>

                <h2 className="mt-4 truncate text-base font-semibold group-hover:text-indigo-600 dark:group-hover:text-indigo-300">
                  {project.name}
                </h2>
                <p className="mt-1 line-clamp-2 min-h-10 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                  {project.description || "Chưa có mô tả cho dự án này."}
                </p>

                <div className="mt-4">
                  <div className="mb-1.5 flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">
                      {project.doneCount}/{project.taskCount} công việc
                    </span>
                    <span className="font-semibold text-slate-600 dark:text-slate-300">{progress}%</span>
                  </div>
                  <Progress value={progress} />
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5 dark:border-slate-800">
                  <div className="flex items-center">
                    <div className="flex -space-x-2">
                      {project.members.slice(0, 4).map((member) => (
                        <Avatar
                          key={member.id}
                          name={member.name}
                          src={member.avatarUrl}
                          size="xs"
                          className="ring-white dark:ring-slate-900"
                        />
                      ))}
                    </div>
                    {project.memberCount > 4 ? (
                      <span className="ml-2 text-[11px] font-medium text-slate-400">
                        +{project.memberCount - 4}
                      </span>
                    ) : (
                      <span className="ml-2 flex items-center gap-1 text-[11px] text-slate-400">
                        <Users className="size-3" /> {project.memberCount}
                      </span>
                    )}
                  </div>

                  <span
                    className={cn(
                      "flex items-center gap-1 text-[11px] font-medium",
                      days !== null && days < 0
                        ? "text-rose-500"
                        : days !== null && days <= 3
                          ? "text-amber-500"
                          : "text-slate-400",
                    )}
                  >
                    <CalendarDays className="size-3" />
                    {project.deadline ? formatDate(project.deadline) : "Không deadline"}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={<FolderKanban className="size-6" />}
          title={projects.length ? "Không tìm thấy dự án phù hợp" : "Chưa có dự án nào"}
          description={
            projects.length
              ? "Thử từ khoá khác hoặc đổi bộ lọc."
              : "Tạo dự án đầu tiên để bắt đầu quản lý công việc cùng đội ngũ."
          }
          action={
            projects.length ? (
              <Button variant="secondary" onClick={() => { setSearch(""); setTab("all"); }}>
                Xoá bộ lọc
              </Button>
            ) : (
              <Button onClick={() => setCreateOpen(true)}>
                <Plus className="size-4" />
                Tạo dự án
              </Button>
            )
          }
        />
      )}

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Tạo dự án mới"
        description="Đặt tên và thiết lập thời hạn cho dự án của bạn."
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              Huỷ
            </Button>
            <Button type="submit" form="create-project-form" loading={saving}>
              Tạo dự án
            </Button>
          </>
        }
      >
        <form id="create-project-form" onSubmit={createProject} className="space-y-4">
          {error ? (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-600 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300">
              {error}
            </p>
          ) : null}

          <div>
            <label className="label" htmlFor="project-name">
              Tên dự án
            </label>
            <Input
              id="project-name"
              placeholder="Ví dụ: Ra mắt sản phẩm mới"
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              required
              minLength={2}
              maxLength={100}
              autoFocus
            />
          </div>

          <div>
            <label className="label" htmlFor="project-description">
              Mô tả
            </label>
            <Textarea
              id="project-description"
              placeholder="Mục tiêu, phạm vi và ghi chú cho dự án..."
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              maxLength={2000}
            />
          </div>

          <div>
            <label className="label">Màu nhận diện</label>
            <div className="flex flex-wrap gap-2">
              {COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setForm({ ...form, color })}
                  className={cn(
                    "size-8 rounded-full transition hover:scale-110",
                    form.color === color && "ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-slate-900",
                  )}
                  style={{ background: color }}
                  aria-label={`Chọn màu ${color}`}
                />
              ))}
            </div>
          </div>

          <div>
            <label className="label" htmlFor="project-deadline">
              Hạn hoàn thành
            </label>
            <Input
              id="project-deadline"
              type="date"
              min={todayISO()}
              value={form.deadline}
              onChange={(event) => setForm({ ...form, deadline: event.target.value })}
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
