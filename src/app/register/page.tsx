import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { AuthShell } from "@/components/auth-shell";
import { RegisterForm } from "@/components/auth-forms";

export const metadata = { title: "Đăng ký" };

export default async function RegisterPage() {
  if (await getSessionUser()) redirect("/dashboard");

  return (
    <AuthShell
      title="Tạo tài khoản mới"
      subtitle="Bắt đầu quản lý công việc của bạn trong vài phút."
      footer={
        <span className="text-slate-500 dark:text-slate-400">
          Đã có tài khoản?{" "}
          <Link href="/login" className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
            Đăng nhập
          </Link>
        </span>
      }
    >
      <RegisterForm />
    </AuthShell>
  );
}
