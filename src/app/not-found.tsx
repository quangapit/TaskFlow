import Link from "next/link";
import { ArrowLeft, SearchX } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
      <span className="flex size-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300">
        <SearchX className="size-8" />
      </span>
      <h1 className="mt-6 text-3xl font-bold tracking-tight">Không tìm thấy trang</h1>
      <p className="mt-2 max-w-sm text-sm text-slate-500 dark:text-slate-400">
        Trang bạn tìm có thể đã bị xoá, đổi tên hoặc bạn không có quyền truy cập.
      </p>
      <div className="mt-6 flex gap-3">
        <Link href="/dashboard" className="btn-primary">
          <ArrowLeft className="size-4" />
          Về tổng quan
        </Link>
        <Link href="/" className="btn-secondary">
          Trang chủ
        </Link>
      </div>
    </div>
  );
}
