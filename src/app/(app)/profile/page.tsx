import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getDashboard } from "@/lib/data";
import { ProfileView } from "@/components/profile-view";

export const metadata = { title: "Hồ sơ" };

export default async function ProfilePage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const dashboard = await getDashboard(user);
  return <ProfileView user={user} stats={dashboard.stats} />;
}
