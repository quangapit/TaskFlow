"use client";

import { useEffect } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
      <span className="flex size-16 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300">
        <AlertTriangle className="size-8" />
      </span>
      <h1 className="mt-6 text-3xl font-bold tracking-tight">Đã có lỗi xảy ra</h1>
      <p className="mt-2 max-w-sm text-sm text-slate-500 dark:text-slate-400">
        Hệ thống gặp sự cố ngoài ý muốn. Vui lòng thử lại.
      </p>
      <button onClick={reset} className="btn-primary mt-6">
        <RotateCcw className="size-4" />
        Thử lại
      </button>
    </div>
  );
}
