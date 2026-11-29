import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getDashboard } from "@/lib/data";
import { DashboardView } from "@/components/dashboard-view";

export const metadata = { title: "Tổng quan" };

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const data = await getDashboard(user);
  return <DashboardView user={user} data={data} />;
}
