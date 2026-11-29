"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  Flag,
  FolderKanban,
  History,
  ListChecks,
  MessageSquare,
  Paperclip,
  Pencil,
  Plus,
  Search,
  Settings2,
  Trash2,
  UserRound,
  Users,
  X,
} from "lucide-react";
import type {
  ActivityDTO,
  MemberDTO,
  ProjectDTO,
  SafeUser,
  TagDTO,
  TaskDTO,
} from "@/lib/types";
import { apiFetch } from "@/lib/client";
import { useRealtime } from "@/components/realtime";
import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  Input,
  Modal,
  Progress,
  Select,
  Textarea,
} from "@/components/ui";
import { DeleteTaskModal, TaskDrawer, TaskFormModal } from "@/components/task-panels";
import {
  PRIORITY_COLORS,
  PRIORITY_LABELS,
  PRIORITY_ORDER,
  STATUS_DOTS,
  STATUS_LABELS,
  addDaysISO,
  cn,
  dateInputValue,
  daysUntil,
  formatDate,
  formatDateTime,
  isOverdue,
  projectProgress,
  todayISO,
} from "@/lib/utils";

export type ProjectDetail = {
  project: ProjectDTO;
  tasks: TaskDTO[];
  canManage: boolean;
  members: MemberDTO[];
  tags: TagDTO[];
  activities: ActivityDTO[];
};

const COLUMNS = [
  { key: "todo", label: "Cần làm" },
  { key: "in_progress", label: "Đang làm" },
  { key: "review", label: "Chờ duyệt" },
  { key: "done", label: "Hoàn thành" },
] as const;

const COLORS = ["#6366f1", "#8b5cf6", "#0ea5e9", "#10b981", "#f59e0b", "#f43f5e", "#ec4899", "#14b8a6"];

export function ProjectView({
  user,
  detail,
  initialTaskId,
}: {
  user: SafeUser;
  detail: ProjectDetail;
  initialTaskId?: string;
}) {
  const router = useRouter();
  const { socket } = useRealtime();

  const [project, setProject] = useState(detail.project);
  const [tasks, setTasks] = useState(detail.tasks);
  const [members, setMembers] = useState(detail.members);
  const [canManage, setCanManage] = useState(detail.canManage);
  const [tags, setTags] = useState(detail.tags);
  const [activities, setActivities] = useState(detail.activities);

  const [search, setSearch] = useState("");
  const [priority, setPriority] = useState("");
  const [assignee, setAssignee] = useState("");
  const [due, setDue] = useState("");
  const [mineOnly, setMineOnly] = useState(false);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [taskModal, setTaskModal] = useState<{
    task: TaskDTO | null;
    status?: TaskDTO["status"];
  } | null>(null);
  const [deleteTask, setDeleteTask] = useState<TaskDTO | null>(null);
  const [membersOpen, setMembersOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteProjectOpen, setDeleteProjectOpen] = useState(false);
  const [error, setError] = useState("");
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const data = await apiFetch<ProjectDetail>(`/api/projects/${project.id}`);
      setProject(data.project);
      setTasks(data.tasks);
      setMembers(data.members);
      setCanManage(data.canManage);
      setTags(data.tags);
      setActivities(data.activities);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tải dự án");
    }
  }, [project.id]);

  useEffect(() => {
    if (!socket) return;
    const handler = (payload: { projectId?: string }) => {
      if (payload?.projectId === project.id) reload();
    };
    socket.on("task:changed", handler);
    return () => {
      socket.off("task:changed", handler);
    };
  }, [socket, project.id, reload]);

  useEffect(() => {
    if (initialTaskId) setSelectedId(initialTaskId);
  }, [initialTaskId]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return tasks
      .filter((task) => {
        if (
          query &&
          !task.title.toLowerCase().includes(query) &&
          !(task.description ?? "").toLowerCase().includes(query)
        ) {
          return false;
        }
        if (priority && task.priority !== priority) return false;
        if (assignee && task.assigneeId !== assignee) return false;
        if (mineOnly && task.assigneeId !== user.id) return false;
        if (due) {
          const today = todayISO();
          if (due === "overdue") {
            if (!task.dueDate || task.dueDate >= today || task.status === "done") return false;
          } else if (due === "today") {
            if (task.dueDate !== today) return false;
          } else if (due === "week") {
            const limit = addDaysISO(today, 7);
            if (!task.dueDate || task.dueDate < today || task.dueDate > limit) return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        const byPriority = PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
        if (byPriority !== 0) return byPriority;
        return (a.dueDate ?? "9999-12-31").localeCompare(b.dueDate ?? "9999-12-31");
      });
  }, [tasks, search, priority, assignee, due, mineOnly, user.id]);

  const progress = projectProgress(
    tasks.filter((task) => task.status === "done").length,
    tasks.length,
  );

  const activeFilters = Boolean(search || priority || assignee || due || mineOnly);

  function closeTaskDrawer() {
    setSelectedId(null);
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", `/projects/${project.id}`);
    }
  }

  async function moveTask(taskId: string, status: TaskDTO["status"]) {
    const task = tasks.find((item) => item.id === taskId);
    if (!task || task.status === status) return;
    const snapshot = tasks;
    setTasks((current) =>
      current.map((item) =>
        item.id === taskId
          ? {
              ...item,
              status,
              completedAt: status === "done" ? new Date().toISOString() : null,
            }
          : item,
      ),
    );
    try {
      await apiFetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      await reload();
    } catch (err) {
      setTasks(snapshot);
      setError(err instanceof Error ? err.message : "Không thể di chuyển công việc");
    }
  }

  return (
    <div className="space-y-5">
      <Link
        href="/projects"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-300"
      >
        <ArrowLeft className="size-3.5" />
        Tất cả dự án
      </Link>

      <div className="card overflow-hidden">
        <div className="h-1.5" style={{ background: project.color }} />
        <div className="p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex min-w-0 gap-4">
              <span
                className="flex size-12 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm"
                style={{ background: project.color }}
              >
                <FolderKanban className="size-6" />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{project.name}</h1>
                  <Badge tone="indigo">
                    {project.role === "owner" || project.role === "admin" ? "Quản lý" : "Thành viên"}
                  </Badge>
                </div>
                <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                  {project.description || "Chưa có mô tả cho dự án này."}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
                  <span
                    className={cn(
                      "flex items-center gap-1.5",
                      project.deadline && daysUntil(project.deadline) < 0 && "text-rose-500",
                    )}
                  >
                    <CalendarDays className="size-3.5" />
                    {project.deadline ? `Hạn: ${formatDate(project.deadline)}` : "Không đặt hạn"}
                  </span>
                  <button
                    onClick={() => setMembersOpen(true)}
                    className="flex items-center gap-1.5 transition hover:text-indigo-600 dark:hover:text-indigo-300"
                  >
                    <Users className="size-3.5" />
                    {members.length} thành viên
                  </button>
                  <span className="flex items-center gap-1.5">
                    <Flag className="size-3.5" />
                    {tasks.filter((task) => task.status !== "done").length} việc đang mở
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" onClick={() => setMembersOpen(true)}>
                <Users className="size-4" />
                <span className="hidden sm:inline">Thành viên</span>
              </Button>
              {canManage ? (
                <>
                  <Button variant="secondary" size="sm" onClick={() => setEditOpen(true)}>
                    <Pencil className="size-4" />
                    <span className="hidden sm:inline">Chỉnh sửa</span>
                  </Button>
                  <button
                    onClick={() => setDeleteProjectOpen(true)}
                    className="icon-btn size-9 text-rose-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                    aria-label="Xoá dự án"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </>
              ) : null}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-4">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <Progress value={progress} className="h-2" />
              <span className="shrink-0 text-xs font-semibold text-slate-600 dark:text-slate-300">
                {progress}%
              </span>
            </div>
            <span className="text-xs text-slate-400">
              {tasks.filter((task) => task.status === "done").length}/{tasks.length} công việc hoàn thành
            </span>
            <div className="flex -space-x-2">
              {members.slice(0, 5).map((member) => (
                <Avatar
                  key={member.id}
                  name={member.name}
                  src={member.avatarUrl}
                  size="xs"
                  className="ring-white dark:ring-slate-900"
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {error ? (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-600 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300">
          <span>{error}</span>
          <button onClick={() => setError("")} aria-label="Đóng">
            <X className="size-4" />
          </button>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-52 flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <Input
            placeholder="Tìm công việc..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="pl-10"
          />
        </div>

        <Select
          value={priority}
          onChange={(event) => setPriority(event.target.value)}
          className="w-auto min-w-32"
          aria-label="Lọc theo mức ưu tiên"
        >
          <option value="">Mọi ưu tiên</option>
          {Object.entries(PRIORITY_LABELS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </Select>

        <Select
          value={assignee}
          onChange={(event) => setAssignee(event.target.value)}
          className="w-auto min-w-36"
          aria-label="Lọc theo người phụ trách"
        >
          <option value="">Mọi người</option>
          {members.map((member) => (
            <option key={member.id} value={member.id}>
              {member.name}
            </option>
          ))}
        </Select>

        <Select
          value={due}
          onChange={(event) => setDue(event.target.value)}
          className="w-auto min-w-32"
          aria-label="Lọc theo thời hạn"
        >
          <option value="">Mọi thời hạn</option>
          <option value="overdue">Quá hạn</option>
          <option value="today">Hôm nay</option>
          <option value="week">7 ngày tới</option>
        </Select>

        <button
          onClick={() => setMineOnly((value) => !value)}
          className={cn(
            "rounded-xl border px-3 py-2.5 text-xs font-semibold transition",
            mineOnly
              ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-500/50 dark:bg-indigo-500/10 dark:text-indigo-300"
              : "border-slate-200 bg-white text-slate-500 hover:text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400",
          )}
        >
          Việc của tôi
        </button>

        <div className="ml-auto flex items-center gap-2">
          {activeFilters ? (
            <button
              onClick={() => {
                setSearch("");
                setPriority("");
                setAssignee("");
                setDue("");
                setMineOnly(false);
              }}
              className="text-xs font-medium text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              Xoá lọc
            </button>
          ) : null}
          <Button onClick={() => setTaskModal({ task: null })}>
            <Plus className="size-4" />
            Công việc
          </Button>
        </div>
      </div>

      {tasks.length === 0 ? (
        <div className="card p-6">
          <EmptyState
            icon={<Settings2 className="size-6" />}
            title="Bảng Kanban đang trống"
            description="Tạo công việc đầu tiên để bắt đầu theo dõi tiến độ dự án."
            action={
              <Button onClick={() => setTaskModal({ task: null })}>
                <Plus className="size-4" />
                Tạo công việc
              </Button>
            }
          />
        </div>
      ) : (
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:overflow-x-auto md:pb-2">
          {COLUMNS.map((column) => {
            const columnTasks = filtered.filter((task) => task.status === column.key);
            return (
              <section
                key={column.key}
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragOver(column.key);
                }}
                onDragLeave={(event) => {
                  if (event.currentTarget.contains(event.relatedTarget as Node)) return;
                  setDragOver((current) => (current === column.key ? null : current));
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  const id = event.dataTransfer.getData("text/plain");
                  setDragOver(null);
                  setDraggingId(null);
                  if (id) void moveTask(id, column.key);
                }}
                className={cn(
                  "flex flex-col rounded-2xl border border-transparent bg-slate-100/70 p-2.5 transition md:w-[300px] md:shrink-0 dark:bg-slate-900/40",
                  dragOver === column.key &&
                    "border-indigo-300 bg-indigo-50/60 dark:border-indigo-500/40 dark:bg-indigo-500/5",
                )}
              >
                <div className="flex items-center gap-2 px-1.5 py-1.5">
                  <span className={`size-2 rounded-full ${STATUS_DOTS[column.key]}`} />
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    {column.label}
                  </h2>
                  <span className="rounded-full bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 shadow-sm dark:bg-slate-800 dark:text-slate-400">
                    {columnTasks.length}
                  </span>
                  <button
                    onClick={() => setTaskModal({ task: null, status: column.key })}
                    className="ml-auto rounded-lg p-1 text-slate-400 transition hover:bg-white hover:text-indigo-600 dark:hover:bg-slate-800"
                    aria-label={`Thêm việc vào ${column.label}`}
                  >
                    <Plus className="size-4" />
                  </button>
                </div>

                <div className="mt-1.5 flex flex-1 flex-col gap-2.5">
                  {columnTasks.map((task) => (
                    <article
                      key={task.id}
                      draggable
                      onDragStart={(event) => {
                        event.dataTransfer.setData("text/plain", task.id);
                        event.dataTransfer.effectAllowed = "move";
                        setDraggingId(task.id);
                      }}
                      onDragEnd={() => {
                        setDraggingId(null);
                        setDragOver(null);
                      }}
                      onClick={() => setSelectedId(task.id)}
                      className={cn(
                        "group cursor-grab rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md active:cursor-grabbing dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500/40",
                        draggingId === task.id && "opacity-40",
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${PRIORITY_COLORS[task.priority]}`}
                        >
                          {PRIORITY_LABELS[task.priority]}
                        </span>
                        <span className="flex items-center gap-2 text-[10px] text-slate-400">
                          {task.checklistTotal > 0 ? (
                            <span className="flex items-center gap-0.5">
                              <ListChecks className="size-3" />
                              {task.checklistDone}/{task.checklistTotal}
                            </span>
                          ) : null}
                          {task.attachmentCount > 0 ? (
                            <span className="flex items-center gap-0.5">
                              <Paperclip className="size-3" />
                              {task.attachmentCount}
                            </span>
                          ) : null}
                          {task.commentCount > 0 ? (
                            <span className="flex items-center gap-0.5">
                              <MessageSquare className="size-3" />
                              {task.commentCount}
                            </span>
                          ) : null}
                        </span>
                      </div>

                      <h3 className="mt-2 line-clamp-2 text-sm font-semibold leading-snug text-slate-800 group-hover:text-indigo-600 dark:text-slate-100 dark:group-hover:text-indigo-300">
                        {task.title}
                      </h3>
                      {task.description ? (
                        <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-400">
                          {task.description}
                        </p>
                      ) : null}

                      {task.tags.length ? (
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {task.tags.slice(0, 3).map((tag) => (
                            <span
                              key={tag.id}
                              className="rounded-full px-1.5 py-0.5 text-[9px] font-semibold"
                              style={{ background: `${tag.color}1f`, color: tag.color }}
                            >
                              {tag.name}
                            </span>
                          ))}
                        </div>
                      ) : null}

                      <div className="mt-3 flex items-center justify-between">
                        {task.assigneeName ? (
                          <Avatar
                            name={task.assigneeName}
                            src={task.assigneeAvatarUrl}
                            size="xs"
                          />
                        ) : (
                          <span className="flex size-6 items-center justify-center rounded-full border border-dashed border-slate-300 text-slate-400 dark:border-slate-600">
                            <UserRound className="size-3" />
                          </span>
                        )}
                        <span
                          className={cn(
                            "flex items-center gap-1 text-[10px] font-medium",
                            isOverdue(task.dueDate, task.status)
                              ? "text-rose-500"
                              : task.dueDate === todayISO()
                                ? "text-amber-500"
                                : "text-slate-400",
                          )}
                        >
                          <CalendarDays className="size-3" />
                          {task.dueDate ? formatDate(task.dueDate) : "—"}
                        </span>
                      </div>
                    </article>
                  ))}

                  {columnTasks.length === 0 ? (
                    <div className="flex min-h-24 items-center justify-center rounded-xl border border-dashed border-slate-200 px-3 text-center text-[11px] text-slate-400 dark:border-slate-700">
                      Kéo thả công việc vào đây
                    </div>
                  ) : null}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <p className="text-[11px] text-slate-400">
        Hiển thị {filtered.length}/{tasks.length} công việc · Kéo thẻ để đổi trạng thái
      </p>

      {activities.length ? (
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <History className="size-4 text-indigo-500" />
              Hoạt động gần đây
            </h2>
            <span className="text-[11px] text-slate-400">{activities.length} cập nhật</span>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {activities.slice(0, 8).map((activity) => (
              <div key={activity.id} className="flex gap-2.5">
                {activity.user ? (
                  <Avatar
                    name={activity.user.name}
                    src={activity.user.avatarUrl}
                    size="xs"
                  />
                ) : (
                  <span className="flex size-6 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800">
                    <History className="size-3" />
                  </span>
                )}
                <div className="min-w-0">
                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    <span className="font-semibold text-slate-800 dark:text-slate-100">
                      {activity.user?.name ?? "Hệ thống"}
                    </span>{" "}
                    {activity.message}
                  </p>
                  <p className="mt-0.5 text-[10px] text-slate-400">
                    {formatDateTime(activity.createdAt)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <TaskDrawer
        taskId={selectedId}
        projectName={project.name}
        onClose={closeTaskDrawer}
        onEdit={(task) => {
          setSelectedId(null);
          setTaskModal({ task });
        }}
        onDelete={(task) => {
          setSelectedId(null);
          setDeleteTask(task);
        }}
        onChanged={reload}
      />

      {taskModal ? (
        <TaskFormModal
          key={`${taskModal.task?.id ?? "new"}-${taskModal.status ?? "none"}`}
          open
          projectId={project.id}
          task={taskModal.task}
          defaultStatus={taskModal.status}
          members={members}
          projectTags={tags}
          onClose={() => setTaskModal(null)}
          onSaved={reload}
        />
      ) : null}

      <DeleteTaskModal
        task={deleteTask}
        onClose={() => setDeleteTask(null)}
        onDeleted={reload}
      />

      {membersOpen ? (
        <MembersModal
          project={project}
          members={members}
          canManage={canManage}
          onClose={() => setMembersOpen(false)}
          onChanged={reload}
        />
      ) : null}

      {editOpen ? (
        <EditProjectModal
          project={project}
          onClose={() => setEditOpen(false)}
          onSaved={reload}
        />
      ) : null}

      {deleteProjectOpen ? (
        <DeleteProjectModal
          project={project}
          onClose={() => setDeleteProjectOpen(false)}
          onDeleted={() => {
            router.push("/projects");
            router.refresh();
          }}
        />
      ) : null}
    </div>
  );
}

function MembersModal({
  project,
  members,
  canManage,
  onClose,
  onChanged,
}: {
  project: ProjectDTO;
  members: MemberDTO[];
  canManage: boolean;
  onClose: () => void;
  onChanged: () => Promise<void>;
}) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);

  async function addMember(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await apiFetch(`/api/projects/${project.id}/members`, {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      setEmail("");
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể thêm thành viên");
    } finally {
      setLoading(false);
    }
  }

  async function removeMember(userId: string) {
    setRemoving(userId);
    setError("");
    try {
      await apiFetch(`/api/projects/${project.id}/members/${userId}`, { method: "DELETE" });
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể xoá thành viên");
    } finally {
      setRemoving(null);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Thành viên dự án"
      description={`${members.length} người đang tham gia dự án này.`}
      footer={
        <Button variant="secondary" onClick={onClose}>
          Đóng
        </Button>
      }
    >
      <div className="space-y-4">
        {error ? (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-600 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300">
            {error}
          </p>
        ) : null}

        {canManage ? (
          <form onSubmit={addMember} className="flex gap-2">
            <Input
              type="email"
              placeholder="Email thành viên mới"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              className="flex-1"
            />
            <Button type="submit" loading={loading}>
              <Plus className="size-4" />
              Thêm
            </Button>
          </form>
        ) : null}

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {members.map((member) => (
            <div key={member.id} className="flex items-center gap-3 py-3">
              <Avatar name={member.name} src={member.avatarUrl} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{member.name}</p>
                <p className="truncate text-[11px] text-slate-400">{member.email}</p>
              </div>
              {member.role === "owner" || member.id === project.ownerId ? (
                <Badge tone="violet">Chủ sở hữu</Badge>
              ) : (
                <>
                  <Badge>Thành viên</Badge>
                  {canManage ? (
                    <button
                      onClick={() => removeMember(member.id)}
                      disabled={removing === member.id}
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-500 disabled:opacity-50 dark:hover:bg-rose-500/10"
                      aria-label={`Xoá ${member.name}`}
                    >
                      <X className="size-4" />
                    </button>
                  ) : null}
                </>
              )}
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
}

function EditProjectModal({
  project,
  onClose,
  onSaved,
}: {
  project: ProjectDTO;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [form, setForm] = useState({
    name: project.name,
    description: project.description ?? "",
    color: project.color,
    deadline: dateInputValue(project.deadline),
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await apiFetch(`/api/projects/${project.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: form.name,
          description: form.description || null,
          color: form.color,
          deadline: form.deadline || null,
        }),
      });
      await onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể lưu dự án");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Chỉnh sửa dự án"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Huỷ
          </Button>
          <Button type="submit" form="edit-project-form" loading={saving}>
            Lưu thay đổi
          </Button>
        </>
      }
    >
      <form id="edit-project-form" onSubmit={submit} className="space-y-4">
        {error ? (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-600 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300">
            {error}
          </p>
        ) : null}

        <div>
          <label className="label" htmlFor="edit-name">
            Tên dự án
          </label>
          <Input
            id="edit-name"
            value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })}
            required
            minLength={2}
            maxLength={100}
          />
        </div>

        <div>
          <label className="label" htmlFor="edit-description">
            Mô tả
          </label>
          <Textarea
            id="edit-description"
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
                  form.color === color &&
                    "ring-2 ring-slate-900 ring-offset-2 dark:ring-white dark:ring-offset-slate-900",
                )}
                style={{ background: color }}
                aria-label={`Chọn màu ${color}`}
              />
            ))}
          </div>
        </div>

        <div>
          <label className="label" htmlFor="edit-deadline">
            Hạn hoàn thành
          </label>
          <Input
            id="edit-deadline"
            type="date"
            value={form.deadline}
            onChange={(event) => setForm({ ...form, deadline: event.target.value })}
          />
        </div>
      </form>
    </Modal>
  );
}

function DeleteProjectModal({
  project,
  onClose,
  onDeleted,
}: {
  project: ProjectDTO;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    setLoading(true);
    setError("");
    try {
      await apiFetch(`/api/projects/${project.id}`, { method: "DELETE" });
      onDeleted();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể xoá dự án");
      setLoading(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Xoá dự án?"
      description="Toàn bộ công việc, bình luận và thành viên sẽ bị xoá."
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Huỷ
          </Button>
          <Button variant="danger" loading={loading} onClick={remove}>
            <Trash2 className="size-4" />
            Xoá dự án
          </Button>
        </>
      }
    >
      {error ? <p className="text-sm text-rose-500">{error}</p> : null}
      <p className="text-sm text-slate-600 dark:text-slate-300">
        Bạn có chắc muốn xoá <span className="font-semibold">“{project.name}”</span>? Hành động này
        không thể hoàn tác.
      </p>
    </Modal>
  );
}
