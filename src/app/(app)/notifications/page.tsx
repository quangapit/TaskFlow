import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getNotifications } from "@/lib/data";
import { NotificationsView } from "@/components/notifications-view";

export const metadata = { title: "Thông báo" };

export default async function NotificationsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const notifications = await getNotifications(user.id);
  return <NotificationsView initial={notifications} />;
}
