"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { io, type Socket } from "socket.io-client";
import { Bell, X } from "lucide-react";
import type { NotificationDTO } from "@/lib/types";
import { cn } from "@/lib/utils";

type RealtimeValue = { socket: Socket | null };

const RealtimeContext = createContext<RealtimeValue>({ socket: null });

export function useRealtime() {
  return useContext(RealtimeContext);
}

type Toast = { id: string; title: string; body: string | null; link: string | null };

export function RealtimeProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    const client = io({ transports: ["websocket", "polling"] });
    setSocket(client);

    client.on("notification", (notification: NotificationDTO) => {
      setToasts((current) => [
        ...current.filter((toast) => toast.id !== notification.id),
        {
          id: notification.id,
          title: notification.title,
          body: notification.body,
          link: notification.link,
        },
      ]);
      router.refresh();
      window.setTimeout(() => {
        setToasts((current) => current.filter((toast) => toast.id !== notification.id));
      }, 6000);
    });

    return () => {
      client.disconnect();
    };
  }, [router]);

  return (
    <RealtimeContext.Provider value={{ socket }}>
      {children}
      <div className="pointer-events-none fixed inset-x-4 bottom-4 z-[60] flex flex-col items-end gap-2 sm:left-auto sm:w-96">
        {toasts.map((toast) => (
          <button
            key={toast.id}
            onClick={() => {
              setToasts((current) => current.filter((item) => item.id !== toast.id));
              if (toast.link) router.push(toast.link);
            }}
            className={cn(
              "pointer-events-auto flex w-full items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-xl animate-slide-up dark:border-slate-700 dark:bg-slate-900",
            )}
          >
            <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300">
              <Bell className="size-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-slate-900 dark:text-white">
                {toast.title}
              </span>
              {toast.body ? (
                <span className="mt-0.5 line-clamp-2 block text-xs text-slate-500 dark:text-slate-400">
                  {toast.body}
                </span>
              ) : null}
            </span>
            <X
              className="size-4 shrink-0 text-slate-400"
              onClick={(event) => {
                event.stopPropagation();
                setToasts((current) => current.filter((item) => item.id !== toast.id));
              }}
            />
          </button>
        ))}
      </div>
    </RealtimeContext.Provider>
  );
}
