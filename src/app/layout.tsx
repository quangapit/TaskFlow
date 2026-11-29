import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin", "vietnamese"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "TaskFlow – Quản lý công việc thông minh",
    template: "%s · TaskFlow",
  },
  description:
    "TaskFlow giúp cá nhân và đội ngũ quản lý dự án, công việc, deadline và tiến độ trong một không gian làm việc hiện đại.",
  icons: { icon: "/favicon.svg" },
};

const themeScript = `
try {
  const stored = localStorage.getItem("taskflow-theme");
  const dark = stored ? stored === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.classList.toggle("dark", dark);
} catch (e) {}
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className={`${inter.variable} font-sans`}>{children}</body>
    </html>
  );
}
