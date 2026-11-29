"use client";

import { useEffect, useState } from "react";
import {
  AtSign,
  CalendarDays,
  Check,
  Download,
  FileText,
  Flag,
  ListChecks,
  MessageSquare,
  Paperclip,
  Plus,
  Send,
  Trash2,
  UserRound,
} from "lucide-react";
import type {
  AttachmentDTO,
  ChecklistItemDTO,
  CommentDTO,
  MemberDTO,
  TagDTO,
  TaskDTO,
} from "@/lib/types";
import { apiFetch } from "@/lib/client";
import {
  Avatar,
  Badge,
  Button,
  Drawer,
  Input,
  Modal,
  Select,
  Spinner,
  Textarea,
} from "@/components/ui";
import {
  PRIORITY_LABELS,
  STATUS_LABELS,
  dateInputValue,
  formatBytes,
  formatDate,
  formatDateTime,
  isOverdue,
} from "@/lib/utils";

const STATUS_OPTIONS = ["todo", "in_progress", "review", "done"] as const;
const PRIORITY_OPTIONS = ["low", "medium", "high", "urgent"] as const;
const TAG_COLORS = ["#6366f1", "#0ea5e9", "#10b981", "#f59e0b", "#f43f5e", "#8b5cf6"];

export function TaskFormModal({
  open,
  projectId,
  task,
  defaultStatus,
  members,
  projectTags,
  onClose,
  onSaved,
}: {
  open: boolean;
  projectId: string;
  task: TaskDTO | null;
  defaultStatus?: TaskDTO["status"];
  members: MemberDTO[];
  projectTags: TagDTO[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    title: task?.title ?? "",
    description: task?.description ?? "",
    status: task?.status ?? defaultStatus ?? "todo",
    priority: task?.priority ?? "medium",
    assigneeId: task?.assigneeId ?? "",
    dueDate: dateInputValue(task?.dueDate ?? null),
  });
  const [tags, setTags] = useState(projectTags);
  const [tagIds, setTagIds] = useState<string[]>(task?.tags.map((tag) => tag.id) ?? []);
  const [newTag, setNewTag] = useState("");
  const [creatingTag, setCreatingTag] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function createTag() {
    const name = newTag.trim();
    if (!name) return;
    setCreatingTag(true);
    setError("");
    try {
      const tag = await apiFetch<TagDTO>(`/api/projects/${projectId}/tags`, {
        method: "POST",
        body: JSON.stringify({ name, color: TAG_COLORS[tags.length % TAG_COLORS.length] }),
      });
      setTags((current) => [...current, tag]);
      setTagIds((current) => [...current, tag.id]);
      setNewTag("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tạo nhãn");
    } finally {
      setCreatingTag(false);
    }
  }

  function toggleTag(id: string) {
    setTagIds((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
    );
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      const payload = {
        title: form.title,
        description: form.description || null,
        status: form.status,
        priority: form.priority,
        assigneeId: form.assigneeId || null,
        dueDate: form.dueDate || null,
        tagIds,
      };
      if (task) {
        await apiFetch(`/api/tasks/${task.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch("/api/tasks", {
          method: "POST",
          body: JSON.stringify({ ...payload, projectId }),
        });
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể lưu công việc");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={task ? "Chỉnh sửa công việc" : "Tạo công việc mới"}
      description={task ? "Cập nhật thông tin và trạng thái công việc." : "Thêm nhiệm vụ vào bảng Kanban của dự án."}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Huỷ
          </Button>
          <Button type="submit" form="task-form" loading={saving}>
            {task ? "Lưu thay đổi" : "Tạo công việc"}
          </Button>
        </>
      }
    >
      <form id="task-form" onSubmit={submit} className="space-y-4">
        {error ? (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-600 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300">
            {error}
          </p>
        ) : null}

        <div>
          <label className="label" htmlFor="task-title">
            Tiêu đề
          </label>
          <Input
            id="task-title"
            placeholder="Ví dụ: Thiết kế trang đăng nhập"
            value={form.title}
            onChange={(event) => setForm({ ...form, title: event.target.value })}
            required
            minLength={2}
            maxLength={200}
            autoFocus
          />
        </div>

        <div>
          <label className="label" htmlFor="task-description">
            Mô tả
          </label>
          <Textarea
            id="task-description"
            placeholder="Thêm mô tả, tiêu chí hoàn thành hoặc ghi chú..."
            value={form.description}
            onChange={(event) => setForm({ ...form, description: event.target.value })}
            maxLength={5000}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="task-status">
              Trạng thái
            </label>
            <Select
              id="task-status"
              value={form.status}
              onChange={(event) =>
                setForm({ ...form, status: event.target.value as TaskDTO["status"] })
              }
            >
              {STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {STATUS_LABELS[status]}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label className="label" htmlFor="task-priority">
              Mức ưu tiên
            </label>
            <Select
              id="task-priority"
              value={form.priority}
              onChange={(event) =>
                setForm({ ...form, priority: event.target.value as TaskDTO["priority"] })
              }
            >
              {PRIORITY_OPTIONS.map((priority) => (
                <option key={priority} value={priority}>
                  {PRIORITY_LABELS[priority]}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label className="label" htmlFor="task-assignee">
              Người phụ trách
            </label>
            <Select
              id="task-assignee"
              value={form.assigneeId}
              onChange={(event) => setForm({ ...form, assigneeId: event.target.value })}
            >
              <option value="">Chưa giao</option>
              {members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label className="label" htmlFor="task-due">
              Hạn hoàn thành
            </label>
            <Input
              id="task-due"
              type="date"
              value={form.dueDate}
              onChange={(event) => setForm({ ...form, dueDate: event.target.value })}
            />
          </div>
        </div>

        <div>
          <label className="label">Nhãn công việc</label>
          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => {
              const selected = tagIds.includes(tag.id);
              return (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => toggleTag(tag.id)}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                    selected
                      ? "border-transparent text-white"
                      : "border-slate-200 text-slate-500 hover:border-slate-300 dark:border-slate-700 dark:text-slate-300"
                  }`}
                  style={selected ? { background: tag.color } : undefined}
                >
                  {tag.name}
                </button>
              );
            })}
            {!tags.length ? (
              <span className="text-xs text-slate-400">Chưa có nhãn nào trong dự án.</span>
            ) : null}
          </div>
          <div className="mt-2 flex gap-2">
            <Input
              placeholder="Tạo nhãn mới (vd: UI, Backend...)"
              value={newTag}
              onChange={(event) => setNewTag(event.target.value)}
              maxLength={30}
              className="max-w-xs"
            />
            <Button
              type="button"
              variant="secondary"
              size="sm"
              loading={creatingTag}
              onClick={createTag}
              disabled={!newTag.trim()}
            >
              <Plus className="size-3.5" />
              Thêm nhãn
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}

export function TaskDrawer({
  taskId,
  projectName,
  onClose,
  onEdit,
  onDelete,
  onChanged,
}: {
  taskId: string | null;
  projectName: string;
  onClose: () => void;
  onEdit: (task: TaskDTO) => void;
  onDelete: (task: TaskDTO) => void;
  onChanged: () => void;
}) {
  const [detail, setDetail] = useState<{
    task: TaskDTO;
    comments: CommentDTO[];
    checklist: ChecklistItemDTO[];
    attachments: AttachmentDTO[];
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [comment, setComment] = useState("");
  const [checklistTitle, setChecklistTitle] = useState("");
  const [addingChecklist, setAddingChecklist] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [sending, setSending] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  useEffect(() => {
    if (!taskId) {
      setDetail(null);
      return;
    }
    let active = true;
    setLoading(true);
    setError("");
    setComment("");
    setChecklistTitle("");
    apiFetch<{
      task: TaskDTO;
      comments: CommentDTO[];
      checklist: ChecklistItemDTO[];
      attachments: AttachmentDTO[];
    }>(`/api/tasks/${taskId}`)
      .then((data) => {
        if (active) setDetail(data);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Không tải được công việc");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [taskId]);

  const task = detail?.task;

  async function changeStatus(status: TaskDTO["status"]) {
    if (!task) return;
    setUpdatingStatus(true);
    try {
      await apiFetch(`/api/tasks/${task.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      setDetail((current) =>
        current ? { ...current, task: { ...current.task, status } } : current,
      );
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể cập nhật trạng thái");
    } finally {
      setUpdatingStatus(false);
    }
  }

  async function addChecklistItem(event: React.FormEvent) {
    event.preventDefault();
    if (!task || !checklistTitle.trim()) return;
    setAddingChecklist(true);
    setError("");
    try {
      const created = await apiFetch<ChecklistItemDTO>(`/api/tasks/${task.id}/checklist`, {
        method: "POST",
        body: JSON.stringify({ title: checklistTitle }),
      });
      setDetail((current) =>
        current ? { ...current, checklist: [...current.checklist, created] } : current,
      );
      setChecklistTitle("");
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể thêm mục checklist");
    } finally {
      setAddingChecklist(false);
    }
  }

  async function toggleChecklist(item: ChecklistItemDTO) {
    if (!task) return;
    try {
      await apiFetch(`/api/tasks/${task.id}/checklist/${item.id}`, {
        method: "PATCH",
        body: JSON.stringify({ done: !item.done }),
      });
      setDetail((current) =>
        current
          ? {
              ...current,
              checklist: current.checklist.map((entry) =>
                entry.id === item.id ? { ...entry, done: !entry.done } : entry,
              ),
            }
          : current,
      );
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể cập nhật checklist");
    }
  }

  async function removeChecklistItem(item: ChecklistItemDTO) {
    if (!task) return;
    try {
      await apiFetch(`/api/tasks/${task.id}/checklist/${item.id}`, { method: "DELETE" });
      setDetail((current) =>
        current
          ? { ...current, checklist: current.checklist.filter((entry) => entry.id !== item.id) }
          : current,
      );
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể xoá mục checklist");
    }
  }

  async function uploadAttachment(file: File) {
    if (!task) return;
    setUploading(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      const created = await apiFetch<AttachmentDTO>(`/api/tasks/${task.id}/attachments`, {
        method: "POST",
        body: formData,
      });
      setDetail((current) =>
        current ? { ...current, attachments: [created, ...current.attachments] } : current,
      );
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tải tệp lên");
    } finally {
      setUploading(false);
    }
  }

  async function removeAttachment(item: AttachmentDTO) {
    setError("");
    try {
      await apiFetch(`/api/attachments/${item.id}`, { method: "DELETE" });
      setDetail((current) =>
        current
          ? {
              ...current,
              attachments: current.attachments.filter((entry) => entry.id !== item.id),
            }
          : current,
      );
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể xoá tệp");
    }
  }

  async function submitComment(event: React.FormEvent) {
    event.preventDefault();
    if (!task || !comment.trim()) return;
    setSending(true);
    setError("");
    try {
      const created = await apiFetch<CommentDTO>(`/api/tasks/${task.id}/comments`, {
        method: "POST",
        body: JSON.stringify({ body: comment }),
      });
      setDetail((current) =>
        current ? { ...current, comments: [...current.comments, created] } : current,
      );
      setComment("");
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể gửi bình luận");
    } finally {
      setSending(false);
    }
  }

  return (
    <Drawer
      open={Boolean(taskId)}
      onClose={onClose}
      title="Chi tiết công việc"
      footer={
        task ? (
          <div className="flex items-center justify-between">
            <button
              onClick={() => onDelete(task)}
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-rose-500 transition hover:bg-rose-50 dark:hover:bg-rose-500/10"
            >
              <Trash2 className="size-3.5" /> Xoá công việc
            </button>
            <Button variant="secondary" size="sm" onClick={() => onEdit(task)}>
              Chỉnh sửa
            </Button>
          </div>
        ) : null
      }
    >
      {loading ? (
        <div className="flex h-64 items-center justify-center text-slate-400">
          <Spinner className="size-6" />
        </div>
      ) : error && !task ? (
        <p className="p-5 text-sm text-rose-500">{error}</p>
      ) : task ? (
        <div className="space-y-5 p-5">
          {error ? (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-600 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300">
              {error}
            </p>
          ) : null}

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {projectName}
            </p>
            <h2 className="mt-1 text-xl font-bold leading-snug tracking-tight">{task.title}</h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={task.priority === "urgent" ? "rose" : task.priority === "high" ? "amber" : "slate"}>
              <Flag className="size-3" />
              {PRIORITY_LABELS[task.priority]}
            </Badge>
            {task.dueDate ? (
              <Badge tone={isOverdue(task.dueDate, task.status) ? "rose" : "slate"}>
                <CalendarDays className="size-3" />
                {formatDate(task.dueDate)}
              </Badge>
            ) : null}
            <Badge tone="slate">
              <MessageSquare className="size-3" />
              {detail?.comments.length ?? 0} bình luận
            </Badge>
            {task.tags.map((tag) => (
              <span
                key={tag.id}
                className="rounded-full px-2 py-0.5 text-[11px] font-semibold"
                style={{ background: `${tag.color}1f`, color: tag.color }}
              >
                {tag.name}
              </span>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Trạng thái
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {STATUS_OPTIONS.map((status) => (
                <button
                  key={status}
                  onClick={() => changeStatus(status)}
                  disabled={updatingStatus || status === task.status}
                  className={`rounded-xl border px-2 py-2 text-xs font-semibold transition ${
                    status === task.status
                      ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-500/50 dark:bg-indigo-500/10 dark:text-indigo-300"
                      : "border-slate-200 text-slate-500 hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:text-slate-400"
                  }`}
                >
                  {STATUS_LABELS[status]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Mô tả
            </p>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {task.description || "Chưa có mô tả cho công việc này."}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 rounded-2xl bg-slate-50 p-4 text-sm dark:bg-slate-950/40">
            <div>
              <p className="text-[11px] font-medium text-slate-400">Người phụ trách</p>
              <div className="mt-1.5 flex items-center gap-2">
                {task.assigneeName ? (
                  <>
                    <Avatar name={task.assigneeName} src={task.assigneeAvatarUrl} size="xs" />
                    <span className="truncate text-xs font-medium">{task.assigneeName}</span>
                  </>
                ) : (
                  <>
                    <span className="flex size-6 items-center justify-center rounded-full border border-dashed border-slate-300 text-slate-400 dark:border-slate-600">
                      <UserRound className="size-3" />
                    </span>
                    <span className="text-xs text-slate-400">Chưa giao</span>
                  </>
                )}
              </div>
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-400">Ngày tạo</p>
              <p className="mt-1.5 text-xs font-medium">{formatDateTime(task.createdAt)}</p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-sm font-semibold">
                <ListChecks className="size-4 text-indigo-500" />
                Checklist
              </h3>
              <span className="text-[11px] font-medium text-slate-400">
                {detail?.checklist.filter((item) => item.done).length ?? 0}/
                {detail?.checklist.length ?? 0}
              </span>
            </div>

            {detail?.checklist.length ? (
              <div className="mt-3 space-y-1.5">
                {detail.checklist.map((item) => (
                  <div key={item.id} className="group flex items-center gap-2">
                    <button
                      onClick={() => toggleChecklist(item)}
                      className={`flex size-5 shrink-0 items-center justify-center rounded-md border transition ${
                        item.done
                          ? "border-indigo-500 bg-indigo-500 text-white"
                          : "border-slate-300 text-transparent hover:border-indigo-400 dark:border-slate-600"
                      }`}
                      aria-label={item.done ? "Bỏ đánh dấu" : "Đánh dấu hoàn thành"}
                    >
                      <Check className="size-3.5" />
                    </button>
                    <span
                      className={`min-w-0 flex-1 text-sm ${
                        item.done ? "text-slate-400 line-through" : "text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      {item.title}
                    </span>
                    <button
                      onClick={() => removeChecklistItem(item)}
                      className="rounded-md p-1 text-slate-300 opacity-0 transition hover:text-rose-500 group-hover:opacity-100"
                      aria-label="Xoá mục"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-xs text-slate-400">
                Chia nhỏ công việc thành các bước nhỏ hơn.
              </p>
            )}

            <form onSubmit={addChecklistItem} className="mt-3 flex gap-2">
              <Input
                value={checklistTitle}
                onChange={(event) => setChecklistTitle(event.target.value)}
                placeholder="Thêm bước..."
                maxLength={200}
                className="py-2 text-xs"
              />
              <Button
                type="submit"
                variant="secondary"
                size="sm"
                loading={addingChecklist}
                disabled={!checklistTitle.trim()}
              >
                <Plus className="size-3.5" />
              </Button>
            </form>
          </div>

          <div className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-sm font-semibold">
                <Paperclip className="size-4 text-indigo-500" />
                Tệp đính kèm ({detail?.attachments.length ?? 0})
              </h3>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">
                {uploading ? <Spinner className="size-3.5" /> : <Paperclip className="size-3.5" />}
                Tải tệp
                <input
                  type="file"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void uploadAttachment(file);
                    event.target.value = "";
                  }}
                />
              </label>
            </div>

            <div className="mt-3 space-y-2">
              {detail?.attachments.length ? (
                detail.attachments.map((item) => (
                  <div key={item.id} className="group flex items-center gap-2.5">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                      <FileText className="size-4" />
                    </span>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      download={item.filename}
                      className="min-w-0 flex-1"
                    >
                      <p className="truncate text-xs font-medium text-slate-700 hover:text-indigo-600 dark:text-slate-200 dark:hover:text-indigo-300">
                        {item.filename}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {formatBytes(item.size)} · {item.user.name}
                      </p>
                    </a>
                    <a
                      href={item.url}
                      download={item.filename}
                      className="rounded-md p-1.5 text-slate-400 transition hover:text-indigo-600"
                      aria-label="Tải xuống"
                    >
                      <Download className="size-3.5" />
                    </a>
                    <button
                      onClick={() => removeAttachment(item)}
                      className="rounded-md p-1.5 text-slate-300 opacity-0 transition hover:text-rose-500 group-hover:opacity-100"
                      aria-label="Xoá tệp"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-400">Chưa có tệp đính kèm.</p>
              )}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-5 dark:border-slate-800">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <MessageSquare className="size-4 text-indigo-500" />
              Bình luận ({detail?.comments.length ?? 0})
            </h3>

            <div className="mt-4 space-y-4">
              {detail?.comments.length ? (
                detail.comments.map((item) => (
                  <div key={item.id} className="flex gap-3">
                    <Avatar name={item.user.name} src={item.user.avatarUrl} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold">{item.user.name}</span>
                        <span className="text-[10px] text-slate-400">
                          {formatDateTime(item.createdAt)}
                        </span>
                      </div>
                      <p className="mt-1 whitespace-pre-wrap rounded-xl rounded-tl-sm bg-slate-50 px-3 py-2 text-sm leading-relaxed text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
                        {item.body}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-400">Chưa có bình luận nào. Bắt đầu trao đổi nhé!</p>
              )}
            </div>

            <form onSubmit={submitComment} className="mt-5 flex items-end gap-2">
              <Textarea
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                placeholder="Viết bình luận... (@email để nhắc thành viên)"
                className="min-h-11 flex-1 resize-none py-2.5"
                rows={1}
                maxLength={2000}
              />
              <Button type="submit" size="sm" loading={sending} disabled={!comment.trim()} className="h-11">
                <Send className="size-4" />
              </Button>
            </form>
            <p className="mt-1.5 flex items-center gap-1 text-[10px] text-slate-400">
              <AtSign className="size-3" />
              Gõ @email của thành viên để gửi thông báo nhắc đến.
            </p>
          </div>
        </div>
      ) : null}
    </Drawer>
  );
}

export function DeleteTaskModal({
  task,
  onClose,
  onDeleted,
}: {
  task: TaskDTO | null;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    if (!task) return;
    setLoading(true);
    setError("");
    try {
      await apiFetch(`/api/tasks/${task.id}`, { method: "DELETE" });
      onDeleted();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể xoá công việc");
      setLoading(false);
    }
  }

  return (
    <Modal
      open={Boolean(task)}
      onClose={onClose}
      title="Xoá công việc?"
      description="Hành động này không thể hoàn tác."
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Huỷ
          </Button>
          <Button variant="danger" loading={loading} onClick={remove}>
            <Trash2 className="size-4" />
            Xoá
          </Button>
        </>
      }
    >
      {error ? <p className="text-sm text-rose-500">{error}</p> : null}
      <p className="text-sm text-slate-600 dark:text-slate-300">
        Công việc <span className="font-semibold">“{task?.title}”</span> cùng toàn bộ bình luận sẽ bị
        xoá vĩnh viễn.
      </p>
    </Modal>
  );
}
