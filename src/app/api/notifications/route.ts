import { ok, requireUser, route } from "@/lib/api";
import { getNotifications } from "@/lib/data";
import { unreadCount } from "@/lib/notifications";

export const GET = route(async () => {
  const user = await requireUser();
  const notifications = await getNotifications(user.id);
  return ok({ notifications, unread: await unreadCount(user.id) });
});
