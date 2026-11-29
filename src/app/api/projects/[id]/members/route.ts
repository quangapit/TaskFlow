import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { HttpError, ok, parseBody, requireUser, route } from "@/lib/api";
import { logActivity } from "@/lib/activity";
import { getProjectAccess } from "@/lib/data";
import { inviteEmail, sendEmail } from "@/lib/email";
import { createNotification } from "@/lib/notifications";
import { addMemberSchema } from "@/lib/validation";

type Ctx = { params: Promise<{ id: string }> };

export const POST = route(async (req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const access = await getProjectAccess(id, user);
  if (!access) throw new HttpError(404, "Không tìm thấy dự án");
  if (!access.canManage) throw new HttpError(403, "Bạn không có quyền thêm thành viên");

  const { email } = await parseBody(req, addMemberSchema);
  const db = await getDb();

  const [invitee] = await db
    .select({
      id: schema.users.id,
      name: schema.users.name,
      email: schema.users.email,
      avatarUrl: schema.users.avatarUrl,
    })
    .from(schema.users)
    .where(eq(schema.users.email, email))
    .limit(1);

  if (!invitee) throw new HttpError(404, "Không tìm thấy người dùng với email này");

  const [existing] = await db
    .select({ userId: schema.projectMembers.userId })
    .from(schema.projectMembers)
    .where(
      and(
        eq(schema.projectMembers.projectId, id),
        eq(schema.projectMembers.userId, invitee.id),
      ),
    )
    .limit(1);
  if (existing) throw new HttpError(409, "Người dùng này đã là thành viên của dự án");

  await db.insert(schema.projectMembers).values({
    projectId: id,
    userId: invitee.id,
    role: "member",
  });

  await createNotification({
    userId: invitee.id,
    type: "project",
    title: "Bạn được thêm vào một dự án",
    body: `${user.name} đã thêm bạn vào dự án "${access.project.name}".`,
    link: `/projects/${id}`,
  });

  const projectUrl = `${process.env.APP_URL ?? "http://localhost:3000"}/projects/${id}`;
  const mail = inviteEmail(invitee.name, user.name, access.project.name, projectUrl);
  await sendEmail({ to: invitee.email, ...mail });
  await logActivity(id, user.id, "member_added", `đã thêm ${invitee.name} vào dự án`);

  return ok({ ...invitee, role: "member" }, 201);
});
