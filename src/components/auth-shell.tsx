import Link from "next/link";
import { CheckCheck, ShieldCheck, Sparkles, Users } from "lucide-react";

const points = [
  { icon: Sparkles, text: "Kanban kéo thả, cập nhật trạng thái tức thì" },
  { icon: Users, text: "Cộng tác nhóm với phân quyền rõ ràng" },
  { icon: ShieldCheck, text: "Bảo mật JWT, dữ liệu lưu trên PostgreSQL" },
];

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-[#0b1020] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="grid-bg absolute inset-0 opacity-60" />
        <div className="absolute -left-32 -top-32 size-96 rounded-full bg-indigo-600/30 blur-3xl" />
        <div className="absolute -bottom-40 right-0 size-[28rem] rounded-full bg-violet-600/20 blur-3xl" />

        <Link href="/" className="relative flex items-center gap-2.5">
          <span className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-500/30">
            <CheckCheck className="size-5" />
          </span>
          <span className="text-lg font-bold tracking-tight">TaskFlow</span>
        </Link>

        <div className="relative max-w-md">
          <h1 className="text-4xl font-bold leading-tight tracking-tight">
            Biến kế hoạch thành <span className="text-gradient">tiến độ</span>.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-slate-400">
            Một không gian làm việc duy nhất cho dự án, công việc, deadline và báo cáo hiệu suất
            của đội ngũ bạn.
          </p>
          <ul className="mt-8 space-y-4">
            {points.map((point) => (
              <li key={point.text} className="flex items-center gap-3 text-sm text-slate-300">
                <span className="flex size-8 items-center justify-center rounded-lg bg-white/10">
                  <point.icon className="size-4 text-indigo-300" />
                </span>
                {point.text}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur">
          <p className="text-sm leading-relaxed text-slate-300">
            “TaskFlow giúp cả team nhìn thấy cùng một bức tranh. Họp ngắn hơn, ship nhanh hơn.”
          </p>
          <p className="mt-3 text-xs font-medium text-slate-400">
            Minh Anh · Product Lead
          </p>
        </div>
      </div>

      <div className="flex flex-col justify-center bg-slate-50 px-5 py-10 dark:bg-[#070b15] sm:px-10">
        <div className="mx-auto w-full max-w-md">
          <Link href="/" className="mb-8 flex items-center gap-2.5 lg:hidden">
            <span className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white">
              <CheckCheck className="size-5" />
            </span>
            <span className="text-base font-bold tracking-tight text-slate-900 dark:text-white">
              TaskFlow
            </span>
          </Link>

          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {title}
          </h2>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>

          <div className="mt-8">{children}</div>
          {footer ? <div className="mt-6 text-center text-sm">{footer}</div> : null}
        </div>
      </div>
    </div>
  );
}
