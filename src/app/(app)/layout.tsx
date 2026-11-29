import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { ensureDeadlineNotifications, unreadCount } from "@/lib/notifications";
import { AppShell } from "@/components/shell";
import { RealtimeProvider } from "@/components/realtime";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  await ensureDeadlineNotifications(user.id);
  const unread = await unreadCount(user.id);

  return (
    <RealtimeProvider>
      <AppShell user={user} unread={unread}>
        {children}
      </AppShell>
    </RealtimeProvider>
  );
}
