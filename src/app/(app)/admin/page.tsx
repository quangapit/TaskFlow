import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getAdminOverview } from "@/lib/data";
import { AdminView } from "@/components/admin-view";

export const metadata = { title: "Quản trị" };

export default async function AdminPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "admin") redirect("/dashboard");

  const overview = await getAdminOverview();
  return <AdminView user={user} overview={overview} />;
}
