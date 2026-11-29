"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Bell,
  CalendarDays,
  CheckCheck,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Shield,
  Sun,
  User,
  X,
} from "lucide-react";
import type { SafeUser } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui";

const NAV = [
  { href: "/dashboard", label: "Tổng quan", icon: LayoutDashboard },
  { href: "/projects", label: "Dự án", icon: FolderKanban },
  { href: "/reports", label: "Báo cáo", icon: BarChart3 },
  { href: "/calendar", label: "Lịch", icon: CalendarDays },
  { href: "/notifications", label: "Thông báo", icon: Bell },
  { href: "/profile", label: "Hồ sơ", icon: User },
];

function pageTitle(pathname: string) {
  if (pathname.startsWith("/projects/")) return "Chi tiết dự án";
  const match = NAV.find((item) => pathname.startsWith(item.href));
  if (match) return match.label;
  if (pathname.startsWith("/admin")) return "Quản trị";
  return "TaskFlow";
}

export function AppShell({
  user,
  unread,
  children,
}: {
  user: SafeUser;
  unread: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dark, setDark] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("taskflow-theme", next ? "dark" : "light");
  }

  async function logout() {
    setLoggingOut(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const nav = (
    <div className="flex h-full flex-col">
      <Link href="/dashboard" className="flex items-center gap-2.5 px-5 py-6">
        <span className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-600/25">
          <CheckCheck className="size-5" />
        </span>
        <span>
          <span className="block text-base font-bold tracking-tight text-slate-900 dark:text-white">
            TaskFlow
          </span>
          <span className="block text-[11px] font-medium text-slate-400">Workspace</span>
        </span>
      </Link>

      <nav className="flex-1 space-y-1 px-3">
        {NAV.map((item) => {
          const active =
            item.href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn("nav-item", active && "nav-item-active")}
            >
              <item.icon className="size-[18px]" />
              <span className="flex-1">{item.label}</span>
              {item.href === "/notifications" && unread > 0 ? (
                <span className="flex min-w-5 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white">
                  {unread > 9 ? "9+" : unread}
                </span>
              ) : null}
            </Link>
          );
        })}

        {user.role === "admin" ? (
          <Link
            href="/admin"
            className={cn("nav-item", pathname.startsWith("/admin") && "nav-item-active")}
          >
            <Shield className="size-[18px]" />
            <span className="flex-1">Quản trị</span>
          </Link>
        ) : null}
      </nav>

      <div className="m-3 rounded-2xl border border-slate-200 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-950/50">
        <div className="flex items-center gap-2.5">
          <Avatar name={user.name} src={user.avatarUrl} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
              {user.name}
            </p>
            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
              {user.email}
            </p>
          </div>
          <button
            onClick={logout}
            disabled={loggingOut}
            className="icon-btn size-8 shrink-0"
            title="Đăng xuất"
            aria-label="Đăng xuất"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[260px] border-r border-slate-200/80 bg-white lg:block dark:border-slate-800/80 dark:bg-[#0b1120]">
        {nav}
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 animate-fade-in bg-slate-950/50 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 w-[280px] animate-slide-in border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0b1120]">
            <button
              onClick={() => setMobileOpen(false)}
              className="icon-btn absolute right-3 top-4"
              aria-label="Đóng menu"
            >
              <X className="size-5" />
            </button>
            {nav}
          </aside>
        </div>
      ) : null}

      <div className="lg:pl-[260px]">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200/70 bg-slate-50/80 px-4 backdrop-blur-xl sm:px-6 lg:px-8 dark:border-slate-800/70 dark:bg-[#070b15]/80">
          <button
            onClick={() => setMobileOpen(true)}
            className="icon-btn lg:hidden"
            aria-label="Mở menu"
          >
            <Menu className="size-5" />
          </button>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
              {pageTitle(pathname)}
            </p>
            <p className="hidden text-[11px] text-slate-400 sm:block">
              Quản lý công việc, dự án và tiến độ của bạn
            </p>
          </div>

          <button onClick={toggleTheme} className="icon-btn" aria-label="Đổi giao diện">
            {dark ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
          </button>

          <Link href="/notifications" className="icon-btn relative" aria-label="Thông báo">
            <Bell className="size-[18px]" />
            {unread > 0 ? (
              <span className="absolute right-2 top-2 size-2 rounded-full bg-rose-500 ring-2 ring-slate-50 dark:ring-[#070b15]" />
            ) : null}
          </Link>

          <Link href="/profile" className="ml-1">
            <Avatar name={user.name} src={user.avatarUrl} size="sm" />
          </Link>
        </header>

        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
