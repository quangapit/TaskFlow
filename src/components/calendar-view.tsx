"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CalendarDays, ChevronLeft, ChevronRight, Clock3, Loader2 } from "lucide-react";
import type { TaskDTO } from "@/lib/types";
import { apiFetch } from "@/lib/client";
import { EmptyState } from "@/components/ui";
import {
  PRIORITY_COLORS,
  PRIORITY_LABELS,
  STATUS_DOTS,
  STATUS_LABELS,
  cn,
  formatDate,
  monthRange,
  todayISO,
} from "@/lib/utils";

const WEEKDAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
export function CalendarView({
  initialTasks,
  initialYear,
  initialMonth,
}: {
  initialTasks: TaskDTO[];
  initialYear: number;
  initialMonth: number;
}) {
  const [year, setYear] = useState(initialYear);
  const [month, setMonth] = useState(initialMonth);
  const [tasks, setTasks] = useState(initialTasks);
  const [selectedDay, setSelectedDay] = useState<string | null>(() => {
    const today = todayISO();
    return initialYear === Number(today.slice(0, 4)) && initialMonth === Number(today.slice(5, 7)) - 1
      ? today
      : null;
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    const range = monthRange(year, month);
    apiFetch<TaskDTO[]>(`/api/tasks?from=${range.from}&to=${range.to}`)
      .then((data) => {
        if (active) setTasks(data);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Không thể tải lịch");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [year, month]);

  function goMonth(delta: number) {
    const next = new Date(Date.UTC(year, month + delta, 1));
    setYear(next.getUTCFullYear());
    setMonth(next.getUTCMonth());
    setSelectedDay(null);
  }

  function goToday() {
    const today = todayISO();
    setYear(Number(today.slice(0, 4)));
    setMonth(Number(today.slice(5, 7)) - 1);
    setSelectedDay(today);
  }

  const cells = useMemo(() => {
    const first = new Date(Date.UTC(year, month, 1));
    const offset = (first.getUTCDay() + 6) % 7;
    const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const list: Array<string | null> = Array.from({ length: offset }, () => null);
    for (let day = 1; day <= daysInMonth; day += 1) {
      list.push(`${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`);
    }
    while (list.length % 7 !== 0) list.push(null);
    return list;
  }, [year, month]);

  const byDay = useMemo(() => {
    const map = new Map<string, TaskDTO[]>();
    for (const task of tasks) {
      if (!task.dueDate) continue;
      const list = map.get(task.dueDate) ?? [];
      list.push(task);
      map.set(task.dueDate, list);
    }
    return map;
  }, [tasks]);

  const selectedTasks = selectedDay ? (byDay.get(selectedDay) ?? []) : [];
  const monthLabel = `Tháng ${month + 1}, ${year}`;
  const today = todayISO();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Lịch công việc</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {tasks.length} công việc có deadline trong {monthLabel.toLowerCase()}.
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button onClick={goToday} className="btn-secondary px-3 py-2 text-xs">
            Hôm nay
          </button>
          <button onClick={() => goMonth(-1)} className="icon-btn border border-slate-200 dark:border-slate-700" aria-label="Tháng trước">
            <ChevronLeft className="size-4" />
          </button>
          <span className="min-w-32 text-center text-sm font-semibold">{monthLabel}</span>
          <button onClick={() => goMonth(1)} className="icon-btn border border-slate-200 dark:border-slate-700" aria-label="Tháng sau">
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>

      {error ? (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-600 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300">
          {error}
        </p>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="card overflow-hidden">
          <div className="grid grid-cols-7 border-b border-slate-100 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/30">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="py-2.5 text-center text-[10px] font-bold uppercase tracking-wider text-slate-400"
              >
                {day}
              </div>
            ))}
          </div>

          <div className="relative grid grid-cols-7">
            {loading ? (
              <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/60 backdrop-blur-sm dark:bg-slate-900/60">
                <Loader2 className="size-6 animate-spin text-indigo-500" />
              </div>
            ) : null}

            {cells.map((date, index) => {
              if (!date) {
                return (
                  <div
                    key={`empty-${index}`}
                    className="min-h-24 border-b border-r border-slate-100 bg-slate-50/40 dark:border-slate-800 dark:bg-slate-950/20"
                  />
                );
              }
              const dayTasks = byDay.get(date) ?? [];
              const isToday = date === today;
              const isSelected = date === selectedDay;
              return (
                <button
                  key={date}
                  onClick={() => setSelectedDay(date)}
                  className={cn(
                    "group relative min-h-24 border-b border-r border-slate-100 p-1.5 text-left align-top transition hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/40 sm:min-h-28 sm:p-2",
                    isSelected && "bg-indigo-50/70 dark:bg-indigo-500/5",
                  )}
                >
                  <span
                    className={cn(
                      "inline-flex size-6 items-center justify-center rounded-full text-[11px] font-semibold",
                      isToday
                        ? "bg-indigo-600 text-white"
                        : "text-slate-500 group-hover:text-slate-900 dark:text-slate-400",
                    )}
                  >
                    {Number(date.slice(8))}
                  </span>

                  <div className="mt-1 space-y-1">
                    {dayTasks.slice(0, 2).map((task) => (
                      <div
                        key={task.id}
                        className="flex items-center gap-1 rounded-md px-1.5 py-1 text-[10px] font-medium"
                        style={{ backgroundColor: `${task.projectColor ?? "#6366f1"}18` }}
                      >
                        <span
                          className="size-1.5 shrink-0 rounded-full"
                          style={{ background: task.projectColor ?? "#6366f1" }}
                        />
                        <span className="truncate text-slate-700 dark:text-slate-200">
                          {task.title}
                        </span>
                      </div>
                    ))}
                    {dayTasks.length > 2 ? (
                      <p className="px-1 text-[9px] font-semibold text-slate-400">
                        +{dayTasks.length - 2} việc
                      </p>
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="card flex flex-col p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">
              {selectedDay ? formatDate(selectedDay) : "Trong tháng"}
            </h2>
            <span className="flex items-center gap-1 text-[11px] text-slate-400">
              <CalendarDays className="size-3.5" />
              {selectedDay ? selectedTasks.length : tasks.length} việc
            </span>
          </div>

          <div className="mt-4 flex-1 space-y-2.5">
            {(selectedDay ? selectedTasks : tasks.slice(0, 12)).length ? (
              (selectedDay ? selectedTasks : tasks.slice(0, 12)).map((task) => (
                <Link
                  key={task.id}
                  href={`/projects/${task.projectId}?task=${task.id}`}
                  className="group block rounded-xl border border-slate-100 p-3 transition hover:border-indigo-200 hover:bg-slate-50/60 dark:border-slate-800 dark:hover:border-indigo-500/30 dark:hover:bg-slate-800/40"
                >
                  <div className="flex items-start gap-2">
                    <span className={`mt-1 size-2 shrink-0 rounded-full ${STATUS_DOTS[task.status]}`} />
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-xs font-semibold leading-snug group-hover:text-indigo-600 dark:group-hover:text-indigo-300">
                        {task.title}
                      </p>
                      <p className="mt-1 truncate text-[10px] text-slate-400">
                        {task.projectName}
                      </p>
                      <div className="mt-1.5 flex items-center gap-1.5">
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[9px] font-semibold ${PRIORITY_COLORS[task.priority]}`}
                        >
                          {PRIORITY_LABELS[task.priority]}
                        </span>
                        <span className="text-[9px] text-slate-400">
                          {STATUS_LABELS[task.status]}
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              ))
            ) : (
              <EmptyState
                icon={<Clock3 className="size-5" />}
                title={selectedDay ? "Ngày này trống" : "Chưa có deadline"}
                description={
                  selectedDay
                    ? "Không có công việc nào đến hạn trong ngày này."
                    : "Các công việc có deadline trong tháng sẽ xuất hiện ở đây."
                }
                className="border-0 px-2 py-10"
              />
            )}
          </div>

          {!selectedDay && tasks.length > 12 ? (
            <p className="mt-3 text-center text-[10px] text-slate-400">
              Hiển thị 12/{tasks.length} công việc
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
