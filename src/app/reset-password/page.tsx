import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { ResetPasswordForm } from "@/components/auth-forms";

export const metadata = { title: "Đặt lại mật khẩu" };

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;

  return (
    <AuthShell
      title="Đặt lại mật khẩu"
      subtitle="Chọn mật khẩu mới cho tài khoản của bạn."
      footer={
        <Link href="/login" className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
          Quay lại đăng nhập
        </Link>
      }
    >
      <ResetPasswordForm token={token ?? ""} />
    </AuthShell>
  );
}
