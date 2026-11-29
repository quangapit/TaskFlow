import { getDb, schema } from "@/db";
import { ok, parseBody, requireUser, route } from "@/lib/api";
import { logActivity } from "@/lib/activity";
import { getProjectsForUser } from "@/lib/data";
import { projectSchema } from "@/lib/validation";

export const GET = route(async (req: Request) => {
  const user = await requireUser();
  const search = new URL(req.url).searchParams.get("search") ?? undefined;
  return ok(await getProjectsForUser(user, search));
});

export const POST = route(async (req: Request) => {
  const user = await requireUser();
  const input = await parseBody(req, projectSchema);
  const db = await getDb();

  const [project] = await db
    .insert(schema.projects)
    .values({
      name: input.name,
      description: input.description?.trim() || null,
      color: input.color ?? "#6366f1",
      deadline: input.deadline || null,
      ownerId: user.id,
    })
    .returning();

  await db.insert(schema.projectMembers).values({
    projectId: project.id,
    userId: user.id,
    role: "owner",
  });
  await logActivity(project.id, user.id, "project_created", "đã tạo dự án");

  return ok({ id: project.id, name: project.name }, 201);
});
