"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Eye, EyeOff, Sparkles } from "lucide-react";
import { Button, Input } from "@/components/ui";
import { apiFetch } from "@/lib/client";
import { cn } from "@/lib/utils";

function Alert({ tone, children }: { tone: "error" | "success"; children: React.ReactNode }) {
  const Icon = tone === "error" ? AlertCircle : CheckCircle2;
  return (
    <div
      className={cn(
        "flex items-start gap-2 rounded-xl border px-3.5 py-3 text-sm",
        tone === "error"
          ? "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300"
          : "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300",
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function PasswordInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input {...props} type={show ? "text" : "password"} className="pr-11" />
      <button
        type="button"
        onClick={() => setShow((value) => !value)}
        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition hover:text-slate-700 dark:hover:text-slate-200"
        aria-label={show ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
      >
        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

export function LoginForm({ showDemo }: { showDemo: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await apiFetch("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Đăng nhập thất bại");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {error ? <Alert tone="error">{error}</Alert> : null}

      <div>
        <label className="label" htmlFor="email">
          Email
        </label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          placeholder="ban@congty.vn"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
      </div>

      <div>
        <div className="flex items-center justify-between">
          <label className="label" htmlFor="password">
            Mật khẩu
          </label>
          <Link
            href="/forgot-password"
            className="mb-1.5 text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
          >
            Quên mật khẩu?
          </Link>
        </div>
        <PasswordInput
          id="password"
          autoComplete="current-password"
          placeholder="••••••••"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
      </div>

      <Button type="submit" loading={loading} className="w-full">
        Đăng nhập
      </Button>

      {showDemo ? (
        <button
          type="button"
          onClick={() => {
            setEmail("demo@taskflow.app");
            setPassword("Demo@12345");
          }}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 px-3 py-2.5 text-xs font-medium text-slate-500 transition hover:border-indigo-400 hover:text-indigo-600 dark:border-slate-700 dark:text-slate-400"
        >
          <Sparkles className="size-3.5" />
          Dùng tài khoản demo (demo@taskflow.app)
        </button>
      ) : null}
    </form>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function update(key: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    if (form.password !== form.confirm) {
      setError("Mật khẩu xác nhận không khớp");
      return;
    }
    setLoading(true);
    try {
      await apiFetch("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          password: form.password,
        }),
      });
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Đăng ký thất bại");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {error ? <Alert tone="error">{error}</Alert> : null}

      <div>
        <label className="label" htmlFor="name">
          Họ và tên
        </label>
        <Input
          id="name"
          placeholder="Nguyễn Minh Anh"
          autoComplete="name"
          value={form.name}
          onChange={(event) => update("name", event.target.value)}
          required
          minLength={2}
        />
      </div>

      <div>
        <label className="label" htmlFor="email">
          Email
        </label>
        <Input
          id="email"
          type="email"
          placeholder="ban@congty.vn"
          autoComplete="email"
          value={form.email}
          onChange={(event) => update("email", event.target.value)}
          required
        />
      </div>

      <div>
        <label className="label" htmlFor="password">
          Mật khẩu
        </label>
        <PasswordInput
          id="password"
          autoComplete="new-password"
          placeholder="Ít nhất 8 ký tự"
          value={form.password}
          onChange={(event) => update("password", event.target.value)}
          required
          minLength={8}
        />
      </div>

      <div>
        <label className="label" htmlFor="confirm">
          Xác nhận mật khẩu
        </label>
        <PasswordInput
          id="confirm"
          autoComplete="new-password"
          placeholder="Nhập lại mật khẩu"
          value={form.confirm}
          onChange={(event) => update("confirm", event.target.value)}
          required
          minLength={8}
        />
      </div>

      <Button type="submit" loading={loading} className="w-full">
        Tạo tài khoản
      </Button>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [resetUrl, setResetUrl] = useState("");
  const [emailSent, setEmailSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setMessage("");
    setResetUrl("");
    setEmailSent(false);
    setLoading(true);
    try {
      const data = await apiFetch<{ message: string; resetUrl?: string; emailSent?: boolean }>(
        "/api/auth/forgot-password",
        { method: "POST", body: JSON.stringify({ email }) },
      );
      setMessage(
        data.emailSent
          ? "Đã gửi liên kết đặt lại mật khẩu tới email của bạn. Vui lòng kiểm tra hộp thư."
          : data.message,
      );
      setEmailSent(Boolean(data.emailSent));
      if (data.resetUrl) setResetUrl(data.resetUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể gửi yêu cầu");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {error ? <Alert tone="error">{error}</Alert> : null}
      {message ? <Alert tone="success">{message}</Alert> : null}

      <div>
        <label className="label" htmlFor="email">
          Email tài khoản
        </label>
        <Input
          id="email"
          type="email"
          placeholder="ban@congty.vn"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
      </div>

      <Button type="submit" loading={loading} className="w-full">
        Gửi liên kết đặt lại
      </Button>

      {resetUrl ? (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-3.5 text-xs leading-relaxed text-indigo-700 dark:border-indigo-500/20 dark:bg-indigo-500/10 dark:text-indigo-300">
          <p className="font-semibold">
            {emailSent ? "Liên kết đặt lại (chế độ phát triển)" : "Chưa cấu hình dịch vụ email"}
          </p>
          <p className="mt-1">
            Dùng liên kết bên dưới để đặt lại mật khẩu (liên kết hết hạn sau 30 phút):
          </p>
          <Link href={resetUrl.replace(/^https?:\/\/[^/]+/, "")} className="mt-2 block break-all font-medium underline">
            {resetUrl}
          </Link>
        </div>
      ) : null}
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    if (password !== confirm) {
      setError("Mật khẩu xác nhận không khớp");
      return;
    }
    setLoading(true);
    try {
      await apiFetch("/api/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ token, password }),
      });
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể đặt lại mật khẩu");
    } finally {
      setLoading(false);
    }
  }

  if (!token) {
    return <Alert tone="error">Liên kết không hợp lệ. Vui lòng yêu cầu liên kết mới.</Alert>;
  }

  if (done) {
    return (
      <div className="space-y-4">
        <Alert tone="success">Mật khẩu đã được cập nhật thành công.</Alert>
        <Button className="w-full" onClick={() => router.push("/login")}>
          Đăng nhập ngay
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {error ? <Alert tone="error">{error}</Alert> : null}

      <div>
        <label className="label" htmlFor="password">
          Mật khẩu mới
        </label>
        <PasswordInput
          id="password"
          autoComplete="new-password"
          placeholder="Ít nhất 8 ký tự"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
          minLength={8}
        />
      </div>

      <div>
        <label className="label" htmlFor="confirm">
          Xác nhận mật khẩu mới
        </label>
        <PasswordInput
          id="confirm"
          autoComplete="new-password"
          placeholder="Nhập lại mật khẩu"
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
          required
          minLength={8}
        />
      </div>

      <Button type="submit" loading={loading} className="w-full">
        Đặt lại mật khẩu
      </Button>
    </form>
  );
}
