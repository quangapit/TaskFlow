"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Mail,
  ShieldCheck,
  Upload,
  UserRound,
} from "lucide-react";
import type { DashboardDTO, SafeUser } from "@/lib/types";
import { apiFetch } from "@/lib/client";
import { Avatar, Badge, Button, Input } from "@/components/ui";
import { formatDate, isoDay } from "@/lib/utils";

function Alert({ tone, children }: { tone: "error" | "success"; children: React.ReactNode }) {
  const Icon = tone === "error" ? AlertCircle : CheckCircle2;
  return (
    <div
      className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-sm ${
        tone === "error"
          ? "border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300"
          : "border-emerald-200 bg-emerald-50 text-emerald-600 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300"
      }`}
    >
      <Icon className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </div>
  );
}

export function ProfileView({ user, stats }: { user: SafeUser; stats: DashboardDTO["stats"] }) {
  const router = useRouter();
  const [name, setName] = useState(user.name);
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl ?? "");
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState("");
  const [profileError, setProfileError] = useState("");

  const [passwords, setPasswords] = useState({ current: "", next: "", confirm: "" });
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");

  async function uploadAvatar(file: File) {
    setUploadingAvatar(true);
    setAvatarError("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      const data = await apiFetch<{ avatarUrl: string }>("/api/profile/avatar", {
        method: "POST",
        body: formData,
      });
      setAvatarUrl(data.avatarUrl);
      router.refresh();
    } catch (err) {
      setAvatarError(err instanceof Error ? err.message : "Không thể tải ảnh lên");
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function saveProfile(event: React.FormEvent) {
    event.preventDefault();
    setSavingProfile(true);
    setProfileError("");
    setProfileMessage("");
    try {
      await apiFetch("/api/profile", {
        method: "PATCH",
        body: JSON.stringify({ name, avatarUrl: avatarUrl || null }),
      });
      setProfileMessage("Thông tin cá nhân đã được cập nhật.");
      router.refresh();
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : "Không thể cập nhật hồ sơ");
    } finally {
      setSavingProfile(false);
    }
  }

  async function changePassword(event: React.FormEvent) {
    event.preventDefault();
    setPasswordError("");
    setPasswordMessage("");
    if (passwords.next !== passwords.confirm) {
      setPasswordError("Mật khẩu xác nhận không khớp");
      return;
    }
    setSavingPassword(true);
    try {
      await apiFetch("/api/profile/password", {
        method: "POST",
        body: JSON.stringify({
          currentPassword: passwords.current,
          newPassword: passwords.next,
        }),
      });
      setPasswords({ current: "", next: "", confirm: "" });
      setPasswordMessage("Mật khẩu đã được đổi thành công.");
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : "Không thể đổi mật khẩu");
    } finally {
      setSavingPassword(false);
    }
  }

  const statItems = [
    { label: "Dự án", value: stats.projects },
    { label: "Công việc", value: stats.tasks },
    { label: "Hoàn thành", value: stats.done },
    { label: "Quá hạn", value: stats.overdue },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Hồ sơ cá nhân</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Quản lý thông tin tài khoản và bảo mật của bạn.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
        <div className="space-y-4">
          <div className="card p-6 text-center">
            <Avatar name={name || user.name} src={avatarUrl || null} size="xl" className="mx-auto" />
            <h2 className="mt-4 text-lg font-bold">{name || user.name}</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">{user.email}</p>
            <div className="mt-3 flex justify-center">
              <Badge tone={user.role === "admin" ? "violet" : "indigo"}>
                <ShieldCheck className="size-3" />
                {user.role === "admin" ? "Quản trị viên" : "Thành viên"}
              </Badge>
            </div>

            <label className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">
              <Upload className="size-3.5" />
              {uploadingAvatar ? "Đang tải..." : "Đổi ảnh đại diện"}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void uploadAvatar(file);
                  event.target.value = "";
                }}
              />
            </label>
            {avatarError ? (
              <p className="mt-2 text-[11px] text-rose-500">{avatarError}</p>
            ) : null}

            <p className="mt-3 text-[11px] text-slate-400">
              Tham gia từ {formatDate(isoDay(user.createdAt))}
            </p>

            <div className="mt-5 grid grid-cols-2 gap-2">
              {statItems.map((item) => (
                <div key={item.label} className="rounded-xl bg-slate-50 p-3 dark:bg-slate-950/40">
                  <p className="text-lg font-bold">{item.value}</p>
                  <p className="text-[10px] font-medium text-slate-400">{item.label}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="card p-5">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <ShieldCheck className="size-4 text-emerald-500" />
              Bảo mật tài khoản
            </h3>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              <li>• Mật khẩu được mã hoá bằng bcrypt.</li>
              <li>• Phiên đăng nhập dùng JWT trong cookie httpOnly.</li>
              <li>• Đổi mật khẩu định kỳ để bảo vệ tài khoản.</li>
            </ul>
          </div>
        </div>

        <div className="space-y-5">
          <form onSubmit={saveProfile} className="card p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <UserRound className="size-4 text-indigo-500" />
              <h2 className="text-sm font-semibold">Thông tin cá nhân</h2>
            </div>

            <div className="mt-4 space-y-4">
              {profileError ? <Alert tone="error">{profileError}</Alert> : null}
              {profileMessage ? <Alert tone="success">{profileMessage}</Alert> : null}

              <div>
                <label className="label" htmlFor="profile-name">
                  Họ và tên
                </label>
                <Input
                  id="profile-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                  minLength={2}
                  maxLength={60}
                />
              </div>

              <div>
                <label className="label" htmlFor="profile-email">
                  Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="profile-email"
                    value={user.email}
                    disabled
                    className="pl-10 opacity-70"
                  />
                </div>
                <p className="mt-1 text-[11px] text-slate-400">
                  Email không thể thay đổi. Liên hệ quản trị viên nếu cần.
                </p>
              </div>

              <div>
                <label className="label" htmlFor="profile-avatar">
                  URL ảnh đại diện
                </label>
                <Input
                  id="profile-avatar"
                  type="url"
                  placeholder="https://..."
                  value={avatarUrl}
                  onChange={(event) => setAvatarUrl(event.target.value)}
                />
                <p className="mt-1 text-[11px] text-slate-400">
                  Để trống để dùng ảnh chữ cái viết tắt.
                </p>
              </div>

              <div className="flex justify-end">
                <Button type="submit" loading={savingProfile}>
                  Lưu thay đổi
                </Button>
              </div>
            </div>
          </form>

          <form onSubmit={changePassword} className="card p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <KeyRound className="size-4 text-indigo-500" />
              <h2 className="text-sm font-semibold">Đổi mật khẩu</h2>
            </div>

            <div className="mt-4 space-y-4">
              {passwordError ? <Alert tone="error">{passwordError}</Alert> : null}
              {passwordMessage ? <Alert tone="success">{passwordMessage}</Alert> : null}

              <div>
                <label className="label" htmlFor="current-password">
                  Mật khẩu hiện tại
                </label>
                <Input
                  id="current-password"
                  type="password"
                  autoComplete="current-password"
                  value={passwords.current}
                  onChange={(event) => setPasswords({ ...passwords, current: event.target.value })}
                  required
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="new-password">
                    Mật khẩu mới
                  </label>
                  <Input
                    id="new-password"
                    type="password"
                    autoComplete="new-password"
                    value={passwords.next}
                    onChange={(event) => setPasswords({ ...passwords, next: event.target.value })}
                    required
                    minLength={8}
                  />
                </div>
                <div>
                  <label className="label" htmlFor="confirm-password">
                    Xác nhận mật khẩu
                  </label>
                  <Input
                    id="confirm-password"
                    type="password"
                    autoComplete="new-password"
                    value={passwords.confirm}
                    onChange={(event) =>
                      setPasswords({ ...passwords, confirm: event.target.value })
                    }
                    required
                    minLength={8}
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <Button type="submit" variant="secondary" loading={savingPassword}>
                  Đổi mật khẩu
                </Button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
