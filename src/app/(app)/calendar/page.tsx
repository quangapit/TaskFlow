import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getCalendarTasks } from "@/lib/data";
import { CalendarView } from "@/components/calendar-view";
import { monthRange, todayISO } from "@/lib/utils";

export const metadata = { title: "Lịch" };

export default async function CalendarPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const today = todayISO();
  const year = Number(today.slice(0, 4));
  const month = Number(today.slice(5, 7)) - 1;
  const range = monthRange(year, month);
  const tasks = await getCalendarTasks(user, range.from, range.to);

  return <CalendarView initialTasks={tasks} initialYear={year} initialMonth={month} />;
}
