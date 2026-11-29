import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BellRing,
  CalendarDays,
  Check,
  CheckCheck,
  Columns3,
  Filter,
  FolderKanban,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";

const features = [
  {
    icon: FolderKanban,
    title: "Dự án có cấu trúc",
    text: "Tạo dự án, thêm thành viên, đặt deadline và theo dõi tiến độ hoàn thành theo thời gian thực.",
  },
  {
    icon: Columns3,
    title: "Kanban kéo thả",
    text: "Di chuyển công việc giữa Cần làm, Đang làm, Chờ duyệt và Hoàn thành chỉ với một cú kéo.",
  },
  {
    icon: BarChart3,
    title: "Dashboard trực quan",
    text: "Biểu đồ hiệu suất, phân bố trạng thái và mức ưu tiên giúp bạn nắm bắt mọi thứ trong vài giây.",
  },
  {
    icon: BellRing,
    title: "Thông báo realtime",
    text: "Nhận thông báo tức thì khi được giao việc, có bình luận mới hoặc deadline đang đến gần.",
  },
  {
    icon: Filter,
    title: "Tìm kiếm & lọc",
    text: "Lọc công việc theo trạng thái, mức ưu tiên, người phụ trách và khoảng thời gian.",
  },
  {
    icon: ShieldCheck,
    title: "Phân quyền an toàn",
    text: "JWT, mật khẩu mã hoá bcrypt và vai trò Admin/User rõ ràng cho từng thành viên.",
  },
];

const steps = [
  {
    title: "Tạo dự án",
    text: "Đặt tên, chọn màu nhận diện và mời những người cùng làm việc.",
  },
  {
    title: "Chia nhỏ công việc",
    text: "Thêm nhiệm vụ, giao người phụ trách, gắn mức ưu tiên và deadline.",
  },
  {
    title: "Theo dõi & hoàn thành",
    text: "Kéo thả trên Kanban, xem báo cáo và ăn mừng khi mọi thứ về đích.",
  },
];

function HeroPreview() {
  const bars = [42, 65, 48, 80, 58, 92, 74];
  return (
    <div className="relative mx-auto w-full max-w-xl">
      <div className="absolute -inset-8 rounded-[2.5rem] bg-gradient-to-tr from-indigo-500/25 via-violet-500/10 to-transparent blur-3xl" />

      <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl shadow-indigo-950/10 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3 dark:border-slate-800">
          <span className="size-2.5 rounded-full bg-rose-400" />
          <span className="size-2.5 rounded-full bg-amber-400" />
          <span className="size-2.5 rounded-full bg-emerald-400" />
          <span className="ml-3 flex-1 rounded-md bg-slate-100 px-3 py-1 text-[10px] text-slate-400 dark:bg-slate-800">
            taskflow.app/dashboard
          </span>
        </div>

        <div className="flex">
          <div className="hidden w-28 shrink-0 border-r border-slate-100 p-3 sm:block dark:border-slate-800">
            <div className="flex items-center gap-1.5">
              <span className="flex size-5 items-center justify-center rounded-md bg-indigo-600 text-white">
                <CheckCheck className="size-3" />
              </span>
              <span className="text-[10px] font-bold text-slate-900 dark:text-white">TaskFlow</span>
            </div>
            <div className="mt-4 space-y-1">
              {["Tổng quan", "Dự án", "Lịch", "Thông báo"].map((item, index) => (
                <div
                  key={item}
                  className={`rounded-md px-2 py-1.5 text-[9px] font-medium ${
                    index === 0
                      ? "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300"
                      : "text-slate-400"
                  }`}
                >
                  {item}
                </div>
              ))}
            </div>
          </div>

          <div className="min-w-0 flex-1 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-semibold text-slate-900 dark:text-white">
                  Chào buổi sáng, Minh Anh
                </p>
                <p className="text-[8px] text-slate-400">Đây là tiến độ hôm nay của bạn</p>
              </div>
              <span className="rounded-md bg-gradient-to-r from-indigo-600 to-violet-600 px-2 py-1 text-[8px] font-semibold text-white">
                + Công việc
              </span>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2">
              {[
                ["12", "Dự án"],
                ["48", "Công việc"],
                ["76%", "Hoàn thành"],
              ].map(([value, label]) => (
                <div
                  key={label}
                  className="rounded-lg border border-slate-100 bg-slate-50/70 p-2 dark:border-slate-800 dark:bg-slate-950/40"
                >
                  <p className="text-[13px] font-bold text-slate-900 dark:text-white">{value}</p>
                  <p className="text-[8px] text-slate-400">{label}</p>
                </div>
              ))}
            </div>

            <div className="mt-2.5 rounded-lg border border-slate-100 p-2.5 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <p className="text-[8px] font-semibold text-slate-500 dark:text-slate-400">
                  Hiệu suất 7 ngày
                </p>
                <span className="text-[8px] font-semibold text-emerald-500">+18%</span>
              </div>
              <div className="mt-2 flex h-16 items-end gap-1.5">
                {bars.map((height, index) => (
                  <div key={index} className="flex-1 rounded-t bg-gradient-to-t from-indigo-500 to-violet-400" style={{ height: `${height}%` }} />
                ))}
              </div>
            </div>

            <div className="mt-2.5 grid grid-cols-3 gap-2">
              {[
                ["Cần làm", "bg-slate-400", 2],
                ["Đang làm", "bg-sky-500", 2],
                ["Hoàn thành", "bg-emerald-500", 1],
              ].map(([label, dot, count]) => (
                <div
                  key={label as string}
                  className="rounded-lg bg-slate-50 p-2 dark:bg-slate-950/40"
                >
                  <div className="flex items-center gap-1">
                    <span className={`size-1.5 rounded-full ${dot}`} />
                    <span className="text-[7px] font-semibold text-slate-500">{label}</span>
                  </div>
                  <div className="mt-1.5 space-y-1">
                    {Array.from({ length: Number(count) }).map((_, index) => (
                      <div
                        key={index}
                        className="rounded border border-slate-200/60 bg-white p-1 dark:border-slate-800 dark:bg-slate-900"
                      >
                        <div className="h-1 w-3/4 rounded bg-slate-200 dark:bg-slate-700" />
                        <div className="mt-1 h-1 w-1/2 rounded bg-slate-100 dark:bg-slate-800" />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="absolute -bottom-5 -left-4 hidden items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-3 shadow-xl sm:flex dark:border-slate-700 dark:bg-slate-900">
        <span className="flex size-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
          <Check className="size-4" />
        </span>
        <div>
          <p className="text-[10px] font-semibold text-slate-900 dark:text-white">Landing page đã xong</p>
          <p className="text-[8px] text-slate-400">Vừa cập nhật · 2 phút trước</p>
        </div>
      </div>

      <div className="absolute -right-3 -top-5 hidden items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-xl sm:flex dark:border-slate-700 dark:bg-slate-900">
        <BellRing className="size-3.5 text-indigo-500" />
        <span className="text-[9px] font-semibold text-slate-700 dark:text-slate-200">
          3 thông báo mới
        </span>
      </div>
    </div>
  );
}

export default function LandingPage() {
  return (
    <div className="min-h-screen overflow-x-hidden bg-slate-50 text-slate-900 dark:bg-[#070b15] dark:text-white">
      <header className="sticky top-0 z-40 border-b border-slate-200/60 bg-slate-50/80 backdrop-blur-xl dark:border-slate-800/60 dark:bg-[#070b15]/80">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-600/25">
              <CheckCheck className="size-5" />
            </span>
            <span className="text-base font-bold tracking-tight">TaskFlow</span>
          </Link>

          <nav className="ml-4 hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex dark:text-slate-400">
            <a href="#features" className="transition hover:text-slate-900 dark:hover:text-white">
              Tính năng
            </a>
            <a href="#workflow" className="transition hover:text-slate-900 dark:hover:text-white">
              Quy trình
            </a>
            <a href="#security" className="transition hover:text-slate-900 dark:hover:text-white">
              Bảo mật
            </a>
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <Link href="/login" className="btn-ghost hidden sm:inline-flex">
              Đăng nhập
            </Link>
            <Link href="/register" className="btn-primary px-3.5 py-2">
              Bắt đầu miễn phí
              <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden">
          <div className="grid-bg absolute inset-0" />
          <div className="absolute left-1/2 top-0 -z-10 size-[36rem] -translate-x-1/2 rounded-full bg-indigo-500/10 blur-3xl dark:bg-indigo-500/15" />

          <div className="mx-auto grid max-w-6xl items-center gap-14 px-4 pb-20 pt-16 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:pb-28 lg:pt-24">
            <div className="animate-slide-up">
              <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:border-indigo-500/20 dark:bg-indigo-500/10 dark:text-indigo-300">
                <Sparkles className="size-3.5" />
                Không gian làm việc thông minh cho đội ngũ
              </span>

              <h1 className="mt-5 text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
                Công việc rõ ràng.
                <br />
                Tiến độ <span className="text-gradient">trong tầm tay</span>.
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-400">
                TaskFlow gom dự án, nhiệm vụ, deadline và báo cáo hiệu suất vào một nơi. Ít họp
                hơn, ít quên việc hơn, ship nhanh hơn.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link href="/register" className="btn-primary px-5 py-3 text-[15px]">
                  Tạo không gian làm việc
                  <ArrowRight className="size-4" />
                </Link>
                <Link href="/login" className="btn-secondary px-5 py-3 text-[15px]">
                  Đăng nhập
                </Link>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
                {["Thiết lập trong 2 phút", "Không cần thẻ tín dụng", "Dữ liệu thuộc về bạn"].map(
                  (item) => (
                    <span key={item} className="flex items-center gap-1.5">
                      <Check className="size-3.5 text-emerald-500" />
                      {item}
                    </span>
                  ),
                )}
              </div>
            </div>

            <div className="animate-fade-in lg:pl-4">
              <HeroPreview />
            </div>
          </div>
        </section>

        <section className="border-y border-slate-200/70 bg-white/60 dark:border-slate-800/70 dark:bg-slate-900/20">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-10 gap-y-4 px-4 py-6 text-xs font-medium text-slate-500 sm:px-6 dark:text-slate-400">
            <span className="flex items-center gap-2"><Columns3 className="size-4 text-indigo-500" /> Kanban kéo thả</span>
            <span className="flex items-center gap-2"><BellRing className="size-4 text-indigo-500" /> Realtime Socket.io</span>
            <span className="flex items-center gap-2"><ShieldCheck className="size-4 text-indigo-500" /> JWT & bcrypt</span>
            <span className="flex items-center gap-2"><CalendarDays className="size-4 text-indigo-500" /> Lịch deadline</span>
            <span className="flex items-center gap-2"><BarChart3 className="size-4 text-indigo-500" /> Recharts</span>
          </div>
        </section>

        <section id="features" className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-600 dark:text-indigo-400">
              Tính năng
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              Mọi thứ đội ngũ cần, gọn trong một nơi
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Từ lên kế hoạch đến báo cáo, TaskFlow giữ cho công việc luôn minh bạch và dễ theo dõi.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <div
                key={feature.title}
                className="group card p-6 transition duration-300 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-lg hover:shadow-indigo-500/5 dark:hover:border-indigo-500/30"
              >
                <span className="flex size-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 transition group-hover:bg-indigo-600 group-hover:text-white dark:bg-indigo-500/10 dark:text-indigo-300">
                  <feature.icon className="size-5" />
                </span>
                <h3 className="mt-4 text-base font-semibold">{feature.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {feature.text}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section id="workflow" className="bg-white/60 py-20 dark:bg-slate-900/20 lg:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid items-center gap-12 lg:grid-cols-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-600 dark:text-indigo-400">
                  Quy trình
                </p>
                <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
                  Từ ý tưởng đến hoàn thành, chỉ ba bước
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  Không cần họp hành phức tạp. Tạo dự án, chia việc và để TaskFlow lo phần còn lại.
                </p>

                <div className="mt-9 space-y-6">
                  {steps.map((step, index) => (
                    <div key={step.title} className="flex gap-4">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-600 to-violet-600 text-sm font-bold text-white shadow-md shadow-indigo-600/20">
                        {index + 1}
                      </span>
                      <div>
                        <h3 className="text-sm font-semibold">{step.title}</h3>
                        <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                          {step.text}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {[
                  { icon: Users, value: "Nhóm", label: "Mời thành viên bằng email" },
                  { icon: ShieldCheck, value: "Admin", label: "Quản lý người dùng tập trung" },
                  { icon: BellRing, value: "Realtime", label: "Thông báo tức thời" },
                  { icon: CalendarDays, value: "Lịch", label: "Nhìn deadline theo tháng" },
                ].map((item, index) => (
                  <div
                    key={item.value}
                    className={`card p-5 ${index % 2 === 1 ? "sm:translate-y-6" : ""}`}
                  >
                    <item.icon className="size-5 text-indigo-500" />
                    <p className="mt-3 text-lg font-bold">{item.value}</p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{item.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="security" className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
          <div className="relative overflow-hidden rounded-3xl bg-[#0b1020] px-6 py-14 text-center sm:px-12">
            <div className="grid-bg absolute inset-0 opacity-50" />
            <div className="absolute -left-20 -top-20 size-72 rounded-full bg-indigo-600/30 blur-3xl" />
            <div className="absolute -bottom-24 right-0 size-72 rounded-full bg-violet-600/20 blur-3xl" />
            <div className="relative mx-auto max-w-2xl">
              <ShieldCheck className="mx-auto size-10 text-indigo-400" />
              <h2 className="mt-5 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Sẵn sàng đưa công việc vào guồng?
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-slate-400">
                Tạo tài khoản miễn phí, mời đội ngũ và bắt đầu theo dõi tiến độ ngay hôm nay.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Link href="/register" className="btn-primary px-5 py-3">
                  Bắt đầu miễn phí
                  <ArrowRight className="size-4" />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
                >
                  Đăng nhập
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200/70 py-8 dark:border-slate-800/70">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-white">
              <CheckCheck className="size-4" />
            </span>
            <span className="font-semibold text-slate-700 dark:text-slate-300">TaskFlow</span>
          </div>
          <p>© {new Date().getFullYear()} TaskFlow. Được xây dựng cho những đội ngũ thích rõ ràng.</p>
        </div>
      </footer>
    </div>
  );
}
