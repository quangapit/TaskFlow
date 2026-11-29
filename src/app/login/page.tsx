import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { AuthShell } from "@/components/auth-shell";
import { LoginForm } from "@/components/auth-forms";

export const metadata = { title: "Đăng nhập" };

export default async function LoginPage() {
  if (await getSessionUser()) redirect("/dashboard");

  return (
    <AuthShell
      title="Chào mừng trở lại"
      subtitle="Đăng nhập để tiếp tục quản lý công việc và dự án của bạn."
      footer={
        <span className="text-slate-500 dark:text-slate-400">
          Chưa có tài khoản?{" "}
          <Link href="/register" className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
            Đăng ký miễn phí
          </Link>
        </span>
      }
    >
      <LoginForm showDemo={process.env.NODE_ENV !== "production"} />
    </AuthShell>
  );
}
