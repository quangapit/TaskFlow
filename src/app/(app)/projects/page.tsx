import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getProjectsForUser } from "@/lib/data";
import { ProjectsView } from "@/components/projects-view";

export const metadata = { title: "Dự án" };

export default async function ProjectsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const projects = await getProjectsForUser(user);
  return <ProjectsView user={user} projects={projects} />;
}
