import { notFound, redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getProjectDetail } from "@/lib/data";
import { ProjectView } from "@/components/project-view";

export default async function ProjectDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ task?: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const { id } = await params;
  const { task } = await searchParams;
  const detail = await getProjectDetail(id, user);
  if (!detail) notFound();

  return <ProjectView user={user} detail={detail} initialTaskId={task} />;
}
