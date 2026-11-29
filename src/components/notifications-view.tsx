"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AtSign,
  Bell,
  BellOff,
  CheckCheck,
  Clock3,
  FolderKanban,
  MessageSquare,
  Trash2,
  UserPlus,
} from "lucide-react";
import type { NotificationDTO } from "@/lib/types";
import { apiFetch } from "@/lib/client";
import { Badge, Button, EmptyState } from "@/components/ui";
import { cn, formatDateTime } from "@/lib/utils";

const TYPE_META: Record<
  NotificationDTO["type"],
  { icon: typeof Bell; label: string; tone: string }
> = {
  mention: {
    icon: AtSign,
    label: "Nhắc đến",
    tone: "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300",
  },
  assigned: {
    icon: UserPlus,
    label: "Giao việc",
    tone: "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300",
  },
  comment: {
    icon: MessageSquare,
    label: "Bình luận",
    tone: "bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-300",
  },
  deadline: {
    icon: Clock3,
    label: "Deadline",
    tone: "bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-300",
  },
  project: {
    icon: FolderKanban,
    label: "Dự án",
    tone: "bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-300",
  },
  system: {
    icon: Bell,
    label: "Hệ thống",
    tone: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
  },
};

export function NotificationsView({ initial }: { initial: NotificationDTO[] }) {
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [tab, setTab] = useState<"all" | "unread">("all");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setItems(initial);
  }, [initial]);

  const unread = useMemo(() => items.filter((item) => !item.readAt).length, [items]);
  const filtered = tab === "unread" ? items.filter((item) => !item.readAt) : items;

  async function markRead(id: string) {
    setItems((current) =>
      current.map((item) =>
        item.id === id && !item.readAt ? { ...item, readAt: new Date().toISOString() } : item,
      ),
    );
    try {
      await apiFetch(`/api/notifications/${id}`, { method: "PATCH" });
      router.refresh();
    } catch {
      // The item stays visually read; the next refresh restores the server state.
    }
  }

  async function markAll() {
    setBusy(true);
    setItems((current) =>
      current.map((item) => (item.readAt ? item : { ...item, readAt: new Date().toISOString() })),
    );
    try {
      await apiFetch("/api/notifications/read-all", { method: "POST" });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    setItems((current) => current.filter((item) => item.id !== id));
    try {
      await apiFetch(`/api/notifications/${id}`, { method: "DELETE" });
      router.refresh();
    } catch {
      // Ignore, the next refresh restores the list from the server.
    }
  }

  async function open(notification: NotificationDTO) {
    if (!notification.readAt) await markRead(notification.id);
    if (notification.link) router.push(notification.link);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Thông báo</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {unread > 0 ? `Bạn có ${unread} thông báo chưa đọc.` : "Bạn đã đọc hết thông báo."}
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={markAll} disabled={unread === 0 || busy}>
          <CheckCheck className="size-4" />
          Đánh dấu tất cả đã đọc
        </Button>
      </div>

      <div className="flex gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900 sm:w-fit">
        {[
          { key: "all", label: `Tất cả (${items.length})` },
          { key: "unread", label: `Chưa đọc (${unread})` },
        ].map((item) => (
          <button
            key={item.key}
            onClick={() => setTab(item.key as typeof tab)}
            className={cn(
              "rounded-lg px-3.5 py-1.5 text-xs font-semibold transition",
              tab === item.key
                ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300"
                : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {filtered.length ? (
        <div className="card divide-y divide-slate-100 overflow-hidden dark:divide-slate-800">
          {filtered.map((notification) => {
            const meta = TYPE_META[notification.type];
            const Icon = meta.icon;
            return (
              <div
                key={notification.id}
                className={cn(
                  "group flex gap-3 p-4 transition sm:gap-4 sm:p-5",
                  !notification.readAt && "bg-indigo-50/40 dark:bg-indigo-500/[0.04]",
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl",
                    meta.tone,
                  )}
                >
                  <Icon className="size-5" />
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                      {notification.title}
                    </h2>
                    <Badge tone="slate">{meta.label}</Badge>
                    {!notification.readAt ? (
                      <span className="size-1.5 rounded-full bg-indigo-500" />
                    ) : null}
                  </div>
                  {notification.body ? (
                    <p className="mt-1 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                      {notification.body}
                    </p>
                  ) : null}
                  <div className="mt-2 flex items-center gap-3">
                    <span className="text-[11px] text-slate-400">
                      {formatDateTime(notification.createdAt)}
                    </span>
                    {notification.link ? (
                      <button
                        onClick={() => open(notification)}
                        className="text-[11px] font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                      >
                        Xem chi tiết
                      </button>
                    ) : null}
                  </div>
                </div>

                <div className="flex shrink-0 flex-col items-center gap-1">
                  {!notification.readAt ? (
                    <button
                      onClick={() => markRead(notification.id)}
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white hover:text-indigo-600 dark:hover:bg-slate-800"
                      title="Đánh dấu đã đọc"
                      aria-label="Đánh dấu đã đọc"
                    >
                      <CheckCheck className="size-4" />
                    </button>
                  ) : null}
                  <button
                    onClick={() => remove(notification.id)}
                    className="rounded-lg p-1.5 text-slate-300 opacity-0 transition hover:bg-rose-50 hover:text-rose-500 group-hover:opacity-100 dark:hover:bg-rose-500/10"
                    title="Xoá thông báo"
                    aria-label="Xoá thông báo"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={tab === "unread" ? <BellOff className="size-6" /> : <Bell className="size-6" />}
          title={tab === "unread" ? "Không có thông báo chưa đọc" : "Chưa có thông báo nào"}
          description={
            tab === "unread"
              ? "Bạn đã xem hết mọi thông báo. Tuyệt vời!"
              : "Khi được giao việc, có bình luận mới hoặc deadline đến gần, bạn sẽ thấy thông báo tại đây."
          }
          action={
            tab === "unread" ? (
              <Button variant="secondary" onClick={() => setTab("all")}>
                Xem tất cả
              </Button>
            ) : (
              <Link href="/dashboard" className="btn-primary">
                Về tổng quan
              </Link>
            )
          }
        />
      )}
    </div>
  );
}
