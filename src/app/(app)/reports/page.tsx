import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getProjectsForUser } from "@/lib/data";
import { getReports } from "@/lib/reports";
import { ReportsView } from "@/components/reports-view";

export const metadata = { title: "Báo cáo" };

export default async function ReportsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const [projects, report] = await Promise.all([
    getProjectsForUser(user),
    getReports(user, {}),
  ]);

  return (
    <ReportsView
      projects={projects.map((project) => ({
        id: project.id,
        name: project.name,
        color: project.color,
      }))}
      initial={report}
    />
  );
}
